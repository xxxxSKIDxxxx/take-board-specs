/**
 * TakeBoardBoardController
 *
 * Owns: Arc poses, reorder snap, playing-card step-forward, Place here 160 cm
 * ahead of the current view.
 *
 * @inputs:
 * - boardRoot: SceneObject — TakeBoardRoot, world-fixed board
 * - cameraObject: SceneObject — scene camera object
 * - card01..card07: SceneObject — the seven playing cards
 * - arcRadiusCm: number = 160
 * - cardGapCm: number = 2
 * - playStepForwardCm: number = 10
 *
 * Must not: Move card positions with the person. Must not import UIKit. Must not
 * own cut order domain state. Cards yaw inward toward the placement viewpoint
 * while staying on the arc.
 */

import {
    CARD_COUNT,
    CARD_HEIGHT_CM,
    CARD_WIDTH_CM,
    SLOT_POS_CM,
    SLOT_YAW_DEG,
} from "./TakeBoardAssetManifest";

@component
export class TakeBoardBoardController extends BaseScriptComponent {
    @input
    boardRoot: SceneObject;

    @input
    cameraObject: SceneObject;

    @input
    card01: SceneObject;

    @input
    card02: SceneObject;

    @input
    card03: SceneObject;

    @input
    card04: SceneObject;

    @input
    card05: SceneObject;

    @input
    card06: SceneObject;

    @input
    card07: SceneObject;

    @input
    arcRadiusCm: number = 160;

    @input
    cardGapCm: number = 2;

    @input
    playStepForwardCm: number = 10;

    private cards: SceneObject[] = [];
    private playingSlot: number = -1;
    private draggingSlot: number = -1;
    private storedArcRadiusCm: number = 160;
    private storedCardGapCm: number = 2;
    private storedPlayStepForwardCm: number = 10;
    private slotPitchRad: number = 0;
    private storedCardHeightCm: number = 0;
    private facingAnchor: vec3 = vec3.zero();
    private hasFacingAnchor: boolean = false;
    private playBar: SceneObject | null = null;
    private followYawRad: number = Math.PI;
    private followReady: boolean = false;

    onAwake(): void {
        this.cards = [
            this.card01,
            this.card02,
            this.card03,
            this.card04,
            this.card05,
            this.card06,
            this.card07,
        ];
        this.storedArcRadiusCm = this.arcRadiusCm;
        this.storedCardGapCm = this.cardGapCm;
        this.storedPlayStepForwardCm = this.playStepForwardCm;
        this.refreshLayoutMetrics();

        this.createEvent("OnStartEvent").bind(() => {
            this.applyArcLayout();
        });
        this.createEvent("LateUpdateEvent").bind(() => {
            this.faceCardsTowardPerson();
            this.updatePlayBarFollow(false);
        });
    }

    applyArcLayout(): void {
        this.refreshLayoutMetrics();
        if (isNull(this.boardRoot)) {
            return;
        }
        for (let i = 0; i < CARD_COUNT; i++) {
            this.snapCardToSlot(i);
        }
        if (this.playingSlot >= 0) {
            this.applyPlayingStep();
        }
    }

    setPlayingSlot(slotIndex: number): void {
        const previous = this.playingSlot;
        if (previous >= 0 && previous < CARD_COUNT && previous !== slotIndex) {
            this.snapCardToSlot(previous);
        }
        if (slotIndex < 0) {
            this.playingSlot = -1;
            if (previous >= 0 && previous < CARD_COUNT) {
                this.snapCardToSlot(previous);
            }
            return;
        }
        if (slotIndex >= CARD_COUNT) {
            return;
        }
        this.playingSlot = slotIndex;
        this.applyPlayingStep();
    }

    placeHere(distanceCm: number): void {
        if (isNull(this.boardRoot) || isNull(this.cameraObject)) {
            return;
        }
        this.storedArcRadiusCm = this.arcRadiusCm;

        const camTransform = this.cameraObject.getTransform();
        const camPos = camTransform.getWorldPosition();
        const rawLook = camTransform.back;
        let look = new vec3(rawLook.x, 0, rawLook.z);
        const lookLen = look.length;
        if (lookLen < 0.0001) {
            look = new vec3(0, 0, -1);
        } else {
            look = look.uniformScale(1 / lookLen);
        }

        const yawRad = Math.atan2(-look.x, -look.z);
        const boardRot = quat.fromEulerAngles(0, yawRad, 0);
        const localArcCenter = new vec3(0, 0, -this.arcRadiusCm);
        const rotatedCenter = boardRot.multiplyVec3(localArcCenter);
        const boardPos = camPos.add(look.uniformScale(distanceCm)).sub(rotatedCenter);

        const boardTransform = this.boardRoot.getTransform();
        boardTransform.setWorldRotation(boardRot);
        boardTransform.setWorldPosition(new vec3(boardPos.x, camPos.y, boardPos.z));
        this.facingAnchor = new vec3(camPos.x, camPos.y, camPos.z);
        this.hasFacingAnchor = true;
        this.faceCardsTowardPerson();
        this.updatePlayBarFollow(true);
    }

    getCardObject(slotIndex: number): SceneObject | null {
        if (slotIndex < 0 || slotIndex >= CARD_COUNT) {
            return null;
        }
        const card = this.cards[slotIndex];
        if (isNull(card)) {
            return null;
        }
        return card;
    }

    getCardWorldPosition(slotIndex: number): vec3 {
        const card = this.getCardObject(slotIndex);
        if (isNull(card)) {
            return vec3.zero();
        }
        return card.getTransform().getWorldPosition();
    }

    beginDrag(slotIndex: number): void {
        if (slotIndex < 0 || slotIndex >= CARD_COUNT) {
            return;
        }
        this.draggingSlot = slotIndex;
    }

    moveDraggedCard(slotIndex: number, worldDelta: vec3): void {
        const card = this.getCardObject(slotIndex);
        if (isNull(card)) {
            return;
        }
        this.draggingSlot = slotIndex;
        const transform = card.getTransform();
        const worldPos = transform.getWorldPosition();
        transform.setWorldPosition(worldPos.add(worldDelta));
    }

    getNearestSlotForCard(slotIndex: number): number {
        const localX = this.getCardLocalX(slotIndex);
        let nearest = 0;
        let bestDist = Math.abs(localX - SLOT_POS_CM[0].x);
        for (let i = 1; i < CARD_COUNT; i++) {
            const dist = Math.abs(localX - SLOT_POS_CM[i].x);
            if (dist < bestDist) {
                bestDist = dist;
                nearest = i;
            }
        }
        return nearest;
    }

    getCardLocalX(slotIndex: number): number {
        const card = this.getCardObject(slotIndex);
        if (isNull(card) || isNull(this.boardRoot)) {
            return 0;
        }
        const worldPos = card.getTransform().getWorldPosition();
        const localPos = this.boardRoot.getTransform().getInvertedWorldTransform().multiplyPoint(worldPos);
        return localPos.x;
    }

    private refreshLayoutMetrics(): void {
        this.storedArcRadiusCm = this.arcRadiusCm;
        this.storedCardGapCm = this.cardGapCm;
        this.storedPlayStepForwardCm = this.playStepForwardCm;
        this.storedCardHeightCm = CARD_HEIGHT_CM;
        const radiusCm = this.storedArcRadiusCm !== 0 ? this.storedArcRadiusCm : 160;
        const pitchCm = CARD_WIDTH_CM + this.storedCardGapCm;
        this.slotPitchRad = pitchCm / radiusCm;
        if (this.storedCardHeightCm <= 0 || this.slotPitchRad <= 0) {
            this.slotPitchRad = pitchCm / 160;
        }
    }

    private snapCardToSlot(slotIndex: number): void {
        const card = this.getCardObject(slotIndex);
        if (isNull(card) || isNull(this.boardRoot)) {
            return;
        }
        const parent = card.getParent();
        if (isNull(parent) || parent !== this.boardRoot) {
            card.setParent(this.boardRoot);
        }
        const slot = SLOT_POS_CM[slotIndex];
        const transform = card.getTransform();
        transform.setLocalPosition(new vec3(slot.x, slot.y, slot.z));
        this.faceCardTowardPerson(card, slotIndex);
    }

    private applyPlayingStep(): void {
        if (this.playingSlot < 0 || this.playingSlot >= CARD_COUNT) {
            return;
        }
        const card = this.getCardObject(this.playingSlot);
        if (isNull(card)) {
            return;
        }
        const slot = SLOT_POS_CM[this.playingSlot];
        const transform = card.getTransform();
        transform.setLocalPosition(
            new vec3(slot.x, slot.y, slot.z + this.playStepForwardCm)
        );
        this.faceCardTowardPerson(card, this.playingSlot);
    }

    private faceCardsTowardPerson(): void {
        for (let i = 0; i < CARD_COUNT; i++) {
            const card = this.getCardObject(i);
            if (isNull(card)) {
                continue;
            }
            this.faceCardTowardPerson(card, i);
        }
    }

    private resolvePlayBar(): SceneObject | null {
        if (!isNull(this.playBar)) {
            return this.playBar;
        }
        if (isNull(this.boardRoot)) {
            return null;
        }
        for (let i = 0; i < this.boardRoot.getChildrenCount(); i++) {
            const child = this.boardRoot.getChild(i);
            if (child.name === "TakeBoardPlayBar") {
                this.playBar = child;
                return child;
            }
        }
        return null;
    }

    private updatePlayBarFollow(snap: boolean): void {
        const playBar = this.resolvePlayBar();
        if (isNull(playBar) || isNull(this.cameraObject)) {
            return;
        }
        const camTransform = this.cameraObject.getTransform();
        const camPos = camTransform.getWorldPosition();
        const rawLook = camTransform.back;
        let look = new vec3(rawLook.x, 0, rawLook.z);
        const lookLen = look.length;
        if (lookLen < 0.0001) {
            look = new vec3(0, 0, -1);
        } else {
            look = look.uniformScale(1 / lookLen);
        }
        const camYaw = Math.atan2(look.x, look.z);
        const radius = this.playBarFollowRadiusCm();
        const barY = camPos.y - 24.2;
        if (snap || !this.followReady) {
            this.followYawRad = camYaw;
            this.followReady = true;
            const snapped = new vec3(
                camPos.x + Math.sin(this.followYawRad) * radius,
                barY,
                camPos.z + Math.cos(this.followYawRad) * radius
            );
            playBar.getTransform().setWorldPosition(snapped);
            this.facePlayBarTowardUser(playBar, camPos);
            return;
        }

        const yawDelta = this.wrapAngle(camYaw - this.followYawRad);
        const deadzoneRad = 8 * Math.PI / 180;
        if (Math.abs(yawDelta) > deadzoneRad) {
            const alpha = this.followAlpha(5.2);
            this.followYawRad = this.wrapAngle(this.followYawRad + yawDelta * alpha);
        }

        const desired = new vec3(
            camPos.x + Math.sin(this.followYawRad) * radius,
            barY,
            camPos.z + Math.cos(this.followYawRad) * radius
        );
        const current = playBar.getTransform().getWorldPosition();
        const posAlpha = this.followAlpha(4.4);
        const next = new vec3(
            current.x + (desired.x - current.x) * posAlpha,
            current.y + (desired.y - current.y) * posAlpha,
            current.z + (desired.z - current.z) * posAlpha
        );
        playBar.getTransform().setWorldPosition(next);
        this.facePlayBarTowardUser(playBar, camPos);
    }

    private playBarFollowRadiusCm(): number {
        const radius = this.storedArcRadiusCm !== 0 ? this.storedArcRadiusCm : 160;
        return Math.max(120, radius - 12);
    }

    private facePlayBarTowardUser(playBar: SceneObject, camPos: vec3): void {
        const barPos = playBar.getTransform().getWorldPosition();
        const toUserX = camPos.x - barPos.x;
        const toUserZ = camPos.z - barPos.z;
        if (toUserX * toUserX + toUserZ * toUserZ < 0.0001) {
            return;
        }
        const yawRad = Math.atan2(toUserX, toUserZ);
        playBar.getTransform().setWorldRotation(quat.fromEulerAngles(0, yawRad, 0));
    }

    private followAlpha(speed: number): number {
        const dt = getDeltaTime();
        if (dt <= 0) {
            return 1;
        }
        let alpha = 1 - Math.exp(-speed * dt);
        if (alpha < 0) {
            alpha = 0;
        }
        if (alpha > 1) {
            alpha = 1;
        }
        return alpha;
    }

    private wrapAngle(radians: number): number {
        let angle = radians;
        while (angle > Math.PI) {
            angle -= Math.PI * 2;
        }
        while (angle < -Math.PI) {
            angle += Math.PI * 2;
        }
        return angle;
    }

    private faceCardTowardPerson(card: SceneObject, slotIndex: number): void {
        const transform = card.getTransform();
        if (!this.hasFacingAnchor) {
            if (isNull(this.cameraObject)) {
                const yawRad = SLOT_YAW_DEG[slotIndex] * Math.PI / 180;
                transform.setLocalRotation(quat.fromEulerAngles(0, yawRad, 0));
                return;
            }
            const camPos = this.cameraObject.getTransform().getWorldPosition();
            this.facingAnchor = new vec3(camPos.x, camPos.y, camPos.z);
            this.hasFacingAnchor = true;
        }
        const cardPos = transform.getWorldPosition();
        const toUserX = this.facingAnchor.x - cardPos.x;
        const toUserZ = this.facingAnchor.z - cardPos.z;
        if (toUserX * toUserX + toUserZ * toUserZ < 0.0001) {
            return;
        }
        const yawRad = Math.atan2(toUserX, toUserZ);
        transform.setWorldRotation(quat.fromEulerAngles(0, yawRad, 0));
    }
}
