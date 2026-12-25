/**
 * Owns: InteractionKit aim, pinch-drag reorder, status-button vs drag discrimination. Bind IK in OnStartEvent.
 * @inputs: card01..card07 (SceneObject), dragSwapThresholdCm (number, default 12).
 * Must not: Use UIKit APIs. Must not create an Interactable on card roots (UIKit Frame owns that). Must not bind card drag to the nested status-button Interactable. Must not import any *UI.ts or UIKit.lspkg.
 *
 * Size reason: one controller binds seven card Frame Interactables plus seven nested StatusButtonHost hover/trigger holds so aimed-only buttons stay enabled through a 1.75s linger after hover exit.
 */

import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {CARD_WIDTH_CM, CARD_HEIGHT_CM, CARD_DEPTH_CM} from "./TakeBoardAssetManifest"

type DragInteractorEvent = {
    dragVector: vec3
    planecastDragVector: vec3 | null
}

const BIND_RETRY_TIMEOUT_S = 5
const STATUS_BUTTON_HOST_NAME = "StatusButtonHost"
const AIM_LINGER_S = 1.75
const STATUS_CYCLE_DEBOUNCE_S = 0.4
const STATUS_BUTTON_TARGETING_MODE = 7

@component
export class TakeBoardInteractionController extends BaseScriptComponent {
    @input
    card01: SceneObject

    @input
    card02: SceneObject

    @input
    card03: SceneObject

    @input
    card04: SceneObject

    @input
    card05: SceneObject

    @input
    card06: SceneObject

    @input
    card07: SceneObject

    @input
    dragSwapThresholdCm: number = 12

    private cards: SceneObject[] = []
    private aimedSlot: number = -1
    private dragging: boolean = false
    private dragSlot: number = -1
    private pinchActive: boolean = false
    private dragStartedEmitted: boolean = false
    private dragEndedEmitted: boolean = false
    private accumulated: vec3 = new vec3(0, 0, 0)
    private maxAbsX: number = 0
    private maxDistance: number = 0

    private aimedChangedCbs: ((slotIndex: number) => void)[] = []
    private dragStartedCbs: ((slotIndex: number) => void)[] = []
    private dragMovedCbs: ((slotIndex: number, worldDelta: vec3) => void)[] = []
    private dragEndedCbs: ((slotIndex: number, dragged: boolean) => void)[] = []

    private boundSlots: boolean[] = []
    private boundCount: number = 0
    private statusBoundSlots: boolean[] = []
    private statusBoundCount: number = 0
    private bindRetryEvent: UpdateEvent | null = null
    private bindRetryStartedAt: number = 0
    private bindRetryTimedOut: boolean = false
    private loggedCardBind: boolean = false
    private loggedStatusBind: boolean = false

    private cardHovered: boolean[] = []
    private statusButtonHovered: boolean[] = []
    private statusButtonPinching: boolean[] = []
    private statusPinchToken: boolean[] = []
    private lastAcceptedStatusCycleAt: number[] = []
    private pendingUnaimSlot: number = -1
    private pendingUnaimAt: number = 0
    private unaimEvent: UpdateEvent | null = null

    onAwake(): void {
        const card01 = this.card01
        const card02 = this.card02
        const card03 = this.card03
        const card04 = this.card04
        const card05 = this.card05
        const card06 = this.card06
        const card07 = this.card07
        const threshold = this.dragSwapThresholdCm

        this.cards = [card01, card02, card03, card04, card05, card06, card07]
        this.boundSlots = [false, false, false, false, false, false, false]
        this.boundCount = 0
        this.statusBoundSlots = [false, false, false, false, false, false, false]
        this.statusBoundCount = 0
        this.cardHovered = [false, false, false, false, false, false, false]
        this.statusButtonHovered = [false, false, false, false, false, false, false]
        this.statusButtonPinching = [false, false, false, false, false, false, false]
        this.statusPinchToken = [false, false, false, false, false, false, false]
        this.lastAcceptedStatusCycleAt = [-1, -1, -1, -1, -1, -1, -1]

        if (isNull(card01) || isNull(card02) || isNull(card03) || isNull(card04) ||
            isNull(card05) || isNull(card06) || isNull(card07)) {
            print("TakeBoardInteractionController: required card @input not wired.")
            this.createEvent("OnStartEvent").bind(() => this.onStart())
            return
        }

        if (threshold <= 0) {
            this.dragSwapThresholdCm = 12
        }

        for (let i = 0; i < this.cards.length; i++) {
            const card = this.cards[i]
            if (isNull(card)) {
                continue
            }
            this.ensureCardCollider(card)
        }

        this.createEvent("OnStartEvent").bind(() => this.onStart())
    }

    addOnAimedChanged(cb: (slotIndex: number) => void): void {
        this.aimedChangedCbs.push(cb)
    }

    addOnDragStarted(cb: (slotIndex: number) => void): void {
        this.dragStartedCbs.push(cb)
    }

    addOnDragMoved(cb: (slotIndex: number, worldDelta: vec3) => void): void {
        this.dragMovedCbs.push(cb)
    }

    addOnDragEnded(cb: (slotIndex: number, dragged: boolean) => void): void {
        this.dragEndedCbs.push(cb)
    }

    isDragging(): boolean {
        return this.dragging
    }

    getAimedSlot(): number {
        return this.aimedSlot
    }

    acceptStatusCycle(slotIndex: number): boolean {
        if (slotIndex < 0 || slotIndex >= this.cards.length) {
            return false
        }
        if (!this.statusPinchToken[slotIndex]) {
            return false
        }
        this.statusPinchToken[slotIndex] = false
        const now = getTime()
        const lastAccepted = this.lastAcceptedStatusCycleAt[slotIndex]
        if (lastAccepted >= 0 && now - lastAccepted < STATUS_CYCLE_DEBOUNCE_S) {
            return false
        }
        this.lastAcceptedStatusCycleAt[slotIndex] = now
        return true
    }

    private onStart(): void {
        this.tryBindAllCards()
        this.tryBindAllStatusButtons()
        this.logBindProgress()
        this.unaimEvent = this.createEvent("UpdateEvent")
        this.unaimEvent.bind(() => this.onUnaimTick())
        if (this.allBound()) {
            return
        }
        this.bindRetryStartedAt = getTime()
        this.bindRetryEvent = this.createEvent("UpdateEvent")
        this.bindRetryEvent.bind(() => this.onBindRetry())
    }

    private onBindRetry(): void {
        if (this.bindRetryTimedOut) {
            return
        }
        this.tryBindAllCards()
        this.tryBindAllStatusButtons()
        this.logBindProgress()
        if (this.allBound()) {
            this.stopBindRetry()
            return
        }
        if (getTime() - this.bindRetryStartedAt < BIND_RETRY_TIMEOUT_S) {
            return
        }
        this.bindRetryTimedOut = true
        this.stopBindRetry()
        for (let i = 0; i < this.cards.length; i++) {
            if (!this.boundSlots[i]) {
                print("TakeBoardInteractionController: Interactable never appeared on card " + (i + 1))
            }
            if (!this.statusBoundSlots[i]) {
                print("TakeBoardInteractionController: StatusButtonHost never appeared on card " + (i + 1))
            }
        }
    }

    private stopBindRetry(): void {
        if (this.bindRetryEvent === null) {
            return
        }
        this.bindRetryEvent.enabled = false
        this.bindRetryEvent = null
    }

    private allBound(): boolean {
        return this.boundCount >= this.cards.length && this.statusBoundCount >= this.cards.length
    }

    private logBindProgress(): void {
        if (!this.loggedCardBind && this.boundCount >= this.cards.length) {
            this.loggedCardBind = true
            print("TakeBoardInteractionController: bound Frame Interactable on 7 cards")
        }
        if (!this.loggedStatusBind && this.statusBoundCount >= this.cards.length) {
            this.loggedStatusBind = true
            print("TakeBoardInteractionController: bound StatusButtonHost Interactable on 7 cards")
        }
    }

    private tryBindAllCards(): void {
        for (let i = 0; i < this.cards.length; i++) {
            if (this.boundSlots[i]) {
                continue
            }
            const card = this.cards[i]
            if (isNull(card)) {
                continue
            }
            const interactable = this.findCardRootInteractable(card)
            if (isNull(interactable)) {
                continue
            }
            this.configureCardInteractable(interactable)
            this.bindCardEvents(interactable, i)
            this.boundSlots[i] = true
            this.boundCount++
        }
    }

    private tryBindAllStatusButtons(): void {
        for (let i = 0; i < this.cards.length; i++) {
            if (this.statusBoundSlots[i]) {
                continue
            }
            const card = this.cards[i]
            if (isNull(card)) {
                continue
            }
            const host = this.findNamedDescendant(card, STATUS_BUTTON_HOST_NAME)
            if (isNull(host)) {
                continue
            }
            const interactable = this.findInteractableOnHost(host)
            if (isNull(interactable)) {
                continue
            }
            this.configureStatusButtonInteractable(interactable)
            this.bindStatusButtonEvents(interactable, i)
            this.statusBoundSlots[i] = true
            this.statusBoundCount++
        }
    }

    private findCardRootInteractable(card: SceneObject): Interactable | null {
        const interactable = card.getComponent(Interactable.getTypeName()) as Interactable | null
        if (isNull(interactable)) {
            return null
        }
        return interactable
    }

    private findNamedDescendant(root: SceneObject, name: string): SceneObject | null {
        const childCount = root.getChildrenCount()
        for (let i = 0; i < childCount; i++) {
            const child = root.getChild(i)
            if (isNull(child)) {
                continue
            }
            if (child.name === name) {
                return child
            }
            const nested = this.findNamedDescendant(child, name)
            if (!isNull(nested)) {
                return nested
            }
        }
        return null
    }

    private findInteractableOnHost(host: SceneObject): Interactable | null {
        const interactable = host.getComponent(Interactable.getTypeName()) as Interactable | null
        if (!isNull(interactable)) {
            return interactable
        }
        const childCount = host.getChildrenCount()
        for (let i = 0; i < childCount; i++) {
            const child = host.getChild(i)
            if (isNull(child)) {
                continue
            }
            const nested = this.findInteractableOnHost(child)
            if (!isNull(nested)) {
                return nested
            }
        }
        return null
    }

    private configureCardInteractable(interactable: Interactable): void {
        if (typeof interactable.targetingMode !== "undefined") {
            interactable.targetingMode = 3
        }
        if (typeof interactable.enableInstantDrag !== "undefined") {
            interactable.enableInstantDrag = true
        }
    }

    private configureStatusButtonInteractable(interactable: Interactable): void {
        if (typeof interactable.targetingMode !== "undefined") {
            interactable.targetingMode = STATUS_BUTTON_TARGETING_MODE
        }
    }

    private ensureCardCollider(card: SceneObject): void {
        let collider = card.getComponent("Physics.ColliderComponent") as ColliderComponent
        if (isNull(collider)) {
            collider = card.createComponent("Physics.ColliderComponent") as ColliderComponent
        }
        const box = Shape.createBoxShape()
        box.size = new vec3(CARD_WIDTH_CM, CARD_HEIGHT_CM, CARD_DEPTH_CM)
        collider.shape = box
    }

    private bindCardEvents(interactable: Interactable, slotIndex: number): void {
        interactable.onHoverEnter.add(() => this.onHoverEnter(slotIndex))
        interactable.onHoverExit.add(() => this.onHoverExit(slotIndex))
        interactable.onTriggerStart.add(() => this.onTriggerStart(slotIndex))
        interactable.onTriggerEnd.add(() => this.onTriggerEnd(slotIndex))
        interactable.onTriggerEndOutside.add(() => this.onTriggerEnd(slotIndex))
        interactable.onTriggerCanceled.add(() => this.onTriggerEnd(slotIndex))
        interactable.onDragStart.add(() => this.onDragStart(slotIndex))
        interactable.onDragUpdate.add((event: DragInteractorEvent) => this.onDragUpdate(slotIndex, event))
        interactable.onDragEnd.add(() => this.onDragEnd(slotIndex))
    }

    private bindStatusButtonEvents(interactable: Interactable, slotIndex: number): void {
        interactable.onHoverEnter.add(() => this.onStatusHoverEnter(slotIndex))
        interactable.onHoverExit.add(() => this.onStatusHoverExit(slotIndex))
        interactable.onTriggerStart.add(() => this.onStatusTriggerStart(slotIndex))
        interactable.onTriggerEnd.add(() => this.onStatusTriggerEnd(slotIndex))
        interactable.onTriggerEndOutside.add(() => this.onStatusTriggerEnd(slotIndex))
        interactable.onTriggerCanceled.add(() => this.onStatusTriggerEnd(slotIndex))
    }

    private onHoverEnter(slotIndex: number): void {
        this.cardHovered[slotIndex] = true
        this.cancelPendingUnaim()
        this.setAimedSlot(slotIndex)
    }

    private onHoverExit(slotIndex: number): void {
        this.cardHovered[slotIndex] = false
        if (this.dragging && this.dragSlot === slotIndex) {
            return
        }
        if (this.statusHoldsAim(slotIndex)) {
            return
        }
        if (this.aimedSlot === slotIndex) {
            this.scheduleUnaim(slotIndex)
        }
    }

    private onStatusHoverEnter(slotIndex: number): void {
        this.statusButtonHovered[slotIndex] = true
        this.cancelPendingUnaim()
        this.cancelCardDragForStatusButton(slotIndex)
        this.setAimedSlot(slotIndex)
    }

    private onStatusHoverExit(slotIndex: number): void {
        this.statusButtonHovered[slotIndex] = false
        if (this.statusButtonPinching[slotIndex]) {
            return
        }
        if (this.cardHovered[slotIndex]) {
            return
        }
        if (this.dragging && this.dragSlot === slotIndex) {
            return
        }
        if (this.aimedSlot === slotIndex) {
            this.scheduleUnaim(slotIndex)
        }
    }

    private onStatusTriggerStart(slotIndex: number): void {
        this.statusButtonPinching[slotIndex] = true
        this.statusPinchToken[slotIndex] = true
        this.cancelPendingUnaim()
        this.cancelCardDragForStatusButton(slotIndex)
        this.setAimedSlot(slotIndex)
    }

    private onStatusTriggerEnd(slotIndex: number): void {
        this.statusButtonPinching[slotIndex] = false
        if (this.statusButtonHovered[slotIndex] || this.cardHovered[slotIndex]) {
            this.setAimedSlot(slotIndex)
            return
        }
        if (this.aimedSlot === slotIndex) {
            this.scheduleUnaim(slotIndex)
        }
    }

    private onTriggerStart(slotIndex: number): void {
        if (this.statusHoldsAim(slotIndex)) {
            this.setAimedSlot(slotIndex)
            return
        }
        this.beginPinch(slotIndex)
    }

    private onDragStart(slotIndex: number): void {
        if (this.statusHoldsAim(slotIndex)) {
            this.setAimedSlot(slotIndex)
            return
        }
        this.beginPinch(slotIndex)
        this.emitDragStarted(slotIndex)
    }

    private onDragUpdate(slotIndex: number, event: DragInteractorEvent): void {
        if (this.statusHoldsAim(slotIndex)) {
            this.cancelCardDragForStatusButton(slotIndex)
            this.setAimedSlot(slotIndex)
            return
        }
        if (!this.pinchActive || this.dragSlot !== slotIndex) {
            this.beginPinch(slotIndex)
        }
        this.dragging = true
        this.setAimedSlot(slotIndex)

        let delta: vec3 | null = event.planecastDragVector
        if (delta === null) {
            delta = event.dragVector
        }
        if (delta === null) {
            return
        }

        this.accumulated = new vec3(
            this.accumulated.x + delta.x,
            this.accumulated.y + delta.y,
            this.accumulated.z + delta.z
        )
        const absX = Math.abs(this.accumulated.x)
        const distance = this.accumulated.length
        if (absX > this.maxAbsX) {
            this.maxAbsX = absX
        }
        if (distance > this.maxDistance) {
            this.maxDistance = distance
        }

        this.emitDragStarted(slotIndex)
        for (let i = 0; i < this.dragMovedCbs.length; i++) {
            this.dragMovedCbs[i](slotIndex, delta)
        }
    }

    private onDragEnd(slotIndex: number): void {
        this.finishPinch(slotIndex)
    }

    private onTriggerEnd(slotIndex: number): void {
        this.finishPinch(slotIndex)
    }

    private beginPinch(slotIndex: number): void {
        if (this.statusHoldsAim(slotIndex)) {
            this.setAimedSlot(slotIndex)
            return
        }
        this.cancelPendingUnaim()
        if (this.pinchActive && this.dragSlot === slotIndex) {
            this.dragging = true
            this.setAimedSlot(slotIndex)
            return
        }
        this.pinchActive = true
        this.dragging = true
        this.dragSlot = slotIndex
        this.dragStartedEmitted = false
        this.dragEndedEmitted = false
        this.accumulated = new vec3(0, 0, 0)
        this.maxAbsX = 0
        this.maxDistance = 0
        this.setAimedSlot(slotIndex)
    }

    private finishPinch(slotIndex: number): void {
        if (!this.pinchActive || this.dragSlot !== slotIndex || this.dragEndedEmitted) {
            return
        }
        this.dragEndedEmitted = true
        this.emitDragStarted(slotIndex)

        const threshold = this.dragSwapThresholdCm
        const dragged = this.maxAbsX >= threshold || this.maxDistance >= threshold

        this.pinchActive = false
        this.dragging = false
        this.dragSlot = -1
        this.accumulated = new vec3(0, 0, 0)
        this.maxAbsX = 0
        this.maxDistance = 0

        for (let i = 0; i < this.dragEndedCbs.length; i++) {
            this.dragEndedCbs[i](slotIndex, dragged)
        }
    }

    private emitDragStarted(slotIndex: number): void {
        if (this.dragStartedEmitted) {
            return
        }
        this.dragStartedEmitted = true
        for (let i = 0; i < this.dragStartedCbs.length; i++) {
            this.dragStartedCbs[i](slotIndex)
        }
    }

    private cancelCardDragForStatusButton(slotIndex: number): void {
        if (!this.pinchActive || this.dragSlot !== slotIndex) {
            return
        }
        const started = this.dragStartedEmitted
        this.pinchActive = false
        this.dragging = false
        this.dragSlot = -1
        this.dragStartedEmitted = false
        this.dragEndedEmitted = true
        this.accumulated = new vec3(0, 0, 0)
        this.maxAbsX = 0
        this.maxDistance = 0
        if (!started) {
            return
        }
        for (let i = 0; i < this.dragEndedCbs.length; i++) {
            this.dragEndedCbs[i](slotIndex, false)
        }
    }

    private statusHoldsAim(slotIndex: number): boolean {
        return this.statusButtonHovered[slotIndex] || this.statusButtonPinching[slotIndex]
    }

    private scheduleUnaim(slotIndex: number): void {
        this.pendingUnaimSlot = slotIndex
        this.pendingUnaimAt = getTime() + AIM_LINGER_S
    }

    private cancelPendingUnaim(): void {
        this.pendingUnaimSlot = -1
        this.pendingUnaimAt = 0
    }

    private onUnaimTick(): void {
        if (this.pendingUnaimSlot < 0) {
            return
        }
        const slotIndex = this.pendingUnaimSlot
        if (this.aimedSlot !== slotIndex) {
            this.cancelPendingUnaim()
            return
        }
        if (this.dragging) {
            this.cancelPendingUnaim()
            return
        }
        if (this.cardHovered[slotIndex] || this.statusHoldsAim(slotIndex)) {
            this.cancelPendingUnaim()
            return
        }
        if (getTime() < this.pendingUnaimAt) {
            return
        }
        this.cancelPendingUnaim()
        this.setAimedSlot(-1)
    }

    private setAimedSlot(slotIndex: number): void {
        if (this.aimedSlot === slotIndex) {
            return
        }
        if (this.pendingUnaimSlot >= 0 && this.pendingUnaimSlot !== slotIndex) {
            this.cancelPendingUnaim()
        }
        this.aimedSlot = slotIndex
        for (let i = 0; i < this.aimedChangedCbs.length; i++) {
            this.aimedChangedCbs[i](slotIndex)
        }
    }
}
