/**
 * TakeBoardCutCardUI — 32×20 cm landscape cut card: section, timecode, status
 * badge, 16:9 still, memo, status-colored frame, aimed-only status button.
 *
 * Passive view: renders pushed cut/status/playing/aimed state and emits
 * onStatusCycle. Does not own cut order, playback, or status cycling.
 */

import {Frame} from "UIKit.lspkg/Scripts/Components/Frame/Frame"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent, TextAlignment} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ContentWhite} from "UIKit.lspkg/Scripts/Themes/System-3.0/Colors"
import Event, {type PublicApi} from "InteractionKit.lspkg/Utils/Event"

type CutStatus = "TODO" | "OK" | "FIX"

type CutView = {
    id: string
    sectionLabel: string
    timecode: string
    memo: string
    stillName: string
    status: CutStatus
}

const CARD_OUTER_W = 32
const CARD_OUTER_H = 20
const FRAME_MARGIN = 0.6
const INNER_W = CARD_OUTER_W - 2 * FRAME_MARGIN
const INNER_H = CARD_OUTER_H - 2 * FRAME_MARGIN
const HEADER_H = 2.8
const FOOTER_H = 2.2
const COLUMN_GAP = 0.4
const STILL_H = INNER_H - HEADER_H - FOOTER_H - 2 * COLUMN_GAP
const STILL_W = STILL_H * (16 / 9)
const CONTENT_Z = 0.3
const STILL_Z = 0.08
const BUTTON_Z = 0.9
const STATUS_BUTTON_W = 12.4
const STATUS_BUTTON_H = 3.2
const STATUS_BUTTON_Y = 5.55
const PROGRESS_W = 29.2
const PROGRESS_H = 0.85
const PROGRESS_Y = -9.05
const PROGRESS_Z = 0.55
const HIGHLIGHT_Z = 0.42
const PULSE_SEC = 0.38

const COLOR_TODO = new vec4(0.62, 0.70, 0.78, 1)
const COLOR_OK = new vec4(0.22, 0.88, 0.42, 1)
const COLOR_FIX = new vec4(1.0, 0.38, 0.16, 1)
const COLOR_PILL_TODO = new vec4(0.42, 0.50, 0.58, 0.92)
const COLOR_PILL_OK = new vec4(0.12, 0.62, 0.28, 0.94)
const COLOR_PILL_FIX = new vec4(0.78, 0.22, 0.10, 0.94)
const PILL_W = 6.5
const PILL_H = 2.15
const PILL_Z = -0.05
const COLOR_PLAYING = new vec4(0.55, 0.92, 1.0, 1)
const COLOR_PLAYING_BRIGHT = new vec4(0.82, 0.98, 1.0, 1)
const COLOR_PROGRESS_TRACK = new vec4(0.78, 0.84, 0.9, 0.85)
const COLOR_PROGRESS_FILL = new vec4(0.45, 0.95, 1.0, 1)
const COLOR_TYPE = new vec4(0.96, 0.97, 0.98, 1)

@component
export class TakeBoardCutCardUI extends BaseScriptComponent {
    private readonly statusCycleEvent: Event<void> = new Event<void>()
    private _onStatusCycle?: PublicApi<void>

    private frame: Frame | null = null
    private contentReady: boolean = false
    private assetsReady: boolean = false

    private pendingIcon: Texture | null = null
    private checkIcon: Texture | null = null
    private warningIcon: Texture | null = null
    private imageMaterialTemplate: Material | null = null
    private stillMaterial: Material | null = null

    private cachedCut: CutView = {
        id: "01",
        sectionLabel: "INTRO #01",
        timecode: "0:02–0:06",
        memo: "Predawn seaside platform",
        stillName: "Cut01Intro",
        status: "TODO"
    }
    private cachedPlaying: boolean = false
    private cachedProgress: number = 0
    private cachedAimed: boolean = false
    private statusButtonVisible: boolean = false
    private pulseUntil: number = 0
    private stillOverride: Texture | null = null
    private loadedStill: Texture | null = null

    private sectionContent: ElementContent | null = null
    private timecodeContent: ElementContent | null = null
    private badgeContent: ElementContent | null = null
    private statusPill: RoundedRectangle | null = null
    private memoContent: ElementContent | null = null
    private stillImage: Image | null = null
    private stillFallback: RoundedRectangle | null = null
    private statusButton: Button | null = null
    private statusButtonContent: ElementContent | null = null
    private statusButtonHost: SceneObject | null = null
    private columnLayout: FlexLayout | null = null
    private highlightHost: SceneObject | null = null
    private highlightBars: RoundedRectangle[] = []
    private progressHost: SceneObject | null = null
    private progressTrack: RoundedRectangle | null = null
    private progressFillHost: SceneObject | null = null
    private progressFill: RoundedRectangle | null = null

    public get onStatusCycle(): PublicApi<void> {
        return this._onStatusCycle ??= this.statusCycleEvent.publicApi()
    }

    onAwake(): void {
        this.createEvent("OnStartEvent").bind(() => this.onStart())
        this.createEvent("UpdateEvent").bind(() => this.onUpdate())
    }

    setCut(cut: {id: string, sectionLabel: string, timecode: string, memo: string, stillName: string, status: "TODO" | "OK" | "FIX"}): void {
        this.cachedCut = {
            id: cut.id,
            sectionLabel: cut.sectionLabel,
            timecode: cut.timecode,
            memo: cut.memo,
            stillName: cut.stillName,
            status: cut.status
        }
        this.stillOverride = null
        if (this.assetsReady) {
            this.loadedStill = this.loadStillTexture(cut.stillName)
        }
        this.applyCached()
    }

    setStatus(status: "TODO" | "OK" | "FIX"): void {
        this.cachedCut.status = status
        this.applyCached()
    }

    setPlaying(playing: boolean): void {
        this.cachedPlaying = playing
        if (!playing) {
            this.cachedProgress = 0
            this.pulseUntil = 0
        }
        this.applyCached()
    }

    setPlayProgress(progress: number): void {
        let next = progress
        if (next < 0) {
            next = 0
        }
        if (next > 1) {
            next = 1
        }
        this.cachedProgress = next
        this.applyProgressBar()
    }

    pulseCutChange(): void {
        this.pulseUntil = getTime() + PULSE_SEC
        this.applyPlayingGlow()
        this.applyProgressBar()
    }

    setAimed(aimed: boolean): void {
        this.cachedAimed = aimed
        this.statusButtonVisible = aimed
        this.applyCached()
    }

    showStatusButton(status: "TODO" | "OK" | "FIX"): void {
        this.cachedCut.status = status
        this.statusButtonVisible = true
        this.applyCached()
    }

    hideStatusButton(): void {
        this.statusButtonVisible = false
        this.applyCached()
    }

    setStillTexture(texture: Texture): void {
        this.stillOverride = texture
        this.applyCached()
    }

    private onStart(): void {
        this.loadAssets()
        ThemeService.getInstance().setTheme(System3)
        this.getTransform().setLocalScale(vec3.one())
        new CanvasController(this.sceneObject).ensure(new vec2(CARD_OUTER_W, CARD_OUTER_H))

        const frame = this.sceneObject.createComponent(Frame.getTypeName()) as Frame
        this.frame = frame
        frame.onInitialized.add(() => this.onFrameInitialized())
        if (frame.initialized) {
            this.onFrameInitialized()
        }
    }

    private loadAssets(): void {
        this.pendingIcon = requireAsset("../Icons/pending.png") as Texture
        this.checkIcon = requireAsset("../Icons/check.png") as Texture
        this.warningIcon = requireAsset("../Icons/warning.png") as Texture
        try {
            this.imageMaterialTemplate = requireAsset("../Materials/ImageMaterial.mat") as Material
        } catch (_err) {
            this.imageMaterialTemplate = null
            console.error("TakeBoardCutCardUI: ../Materials/ImageMaterial.mat is missing; stills use RoundedRectangle texture fallback.")
        }
        this.loadedStill = this.loadStillTexture(this.cachedCut.stillName)
        this.assetsReady = true
    }

    private onFrameInitialized(): void {
        if (this.contentReady || !this.frame) {
            return
        }
        this.frame.autoScaleContent = false
        this.frame.allowScaling = false
        this.frame.allowTranslation = false
        this.frame.showCloseButton = false
        this.frame.showFollowButton = false
        this.frame.setUseFollow(false)
        this.frame.useDepthScaling = false
        this.frame.useDepthClamping = false
        this.frame.margin = FRAME_MARGIN
        this.frame.padding = vec2.zero()
        this.frame.innerSize = new vec2(INNER_W, INNER_H)
        this.correctOuterSize()
        const contentParent = this.frame.content
        if (!contentParent) {
            console.error("TakeBoardCutCardUI: Frame.content missing after onInitialized.")
            return
        }

        const contentRoot = createChildSceneObjectWithParentLayer("CutCardContent", contentParent)
        contentRoot.getTransform().setLocalPosition(new vec3(0, 0, CONTENT_Z))

        const column = contentRoot.createComponent(FlexLayout.getTypeName()) as FlexLayout
        column.direction = FlexDirection.Column
        column.width = INNER_W
        column.height = INNER_H
        column.justifyContent = FlexJustify.Start
        column.alignItems = FlexAlign.Stretch
        column.rowGap = COLUMN_GAP
        this.columnLayout = column

        this.buildHeader(contentRoot)
        this.buildStill(contentRoot)
        this.buildFooter(contentRoot)
        this.buildStatusButton()
        this.buildPlayFeedback()

        column.refreshChildren()
        this.contentReady = true
        this.applyCached()
    }

    private onUpdate(): void {
        if (this.pulseUntil <= 0) {
            return
        }
        if (getTime() >= this.pulseUntil) {
            this.pulseUntil = 0
            this.applyPlayingGlow()
            this.applyProgressBar()
        }
    }

    private correctOuterSize(): void {
        if (!this.frame) {
            return
        }
        const total = this.frame.totalSize
        if (Math.abs(total.x - CARD_OUTER_W) > 0.15 || Math.abs(total.y - CARD_OUTER_H) > 0.15) {
            const inner = this.frame.innerSize
            this.frame.innerSize = new vec2(
                inner.x - (total.x - CARD_OUTER_W),
                inner.y - (total.y - CARD_OUTER_H)
            )
        }
    }

    private buildHeader(parent: SceneObject): void {
        const header = createChildSceneObjectWithParentLayer("Header", parent)
        const headerItem = header.createComponent(FlexItem.getTypeName()) as FlexItem
        headerItem.overrideHeight = HEADER_H
        headerItem.flexShrink = 0

        const row = header.createComponent(FlexLayout.getTypeName()) as FlexLayout
        row.direction = FlexDirection.Row
        row.width = INNER_W
        row.height = HEADER_H
        row.justifyContent = FlexJustify.SpaceBetween
        row.alignItems = FlexAlign.Center
        row.columnGap = 0.4

        const sectionObj = createChildSceneObjectWithParentLayer("SectionLabel", header)
        const sectionItem = sectionObj.createComponent(FlexItem.getTypeName()) as FlexItem
        sectionItem.overrideWidth = 14.5
        sectionItem.overrideHeight = HEADER_H
        sectionItem.flexShrink = 0
        this.sectionContent = this.makeStandaloneLabel(
            sectionObj,
            this.cachedCut.sectionLabel,
            new vec2(14.5, HEADER_H),
            36,
            TextAlignment.Left
        )

        const right = createChildSceneObjectWithParentLayer("HeaderRight", header)
        const rightItem = right.createComponent(FlexItem.getTypeName()) as FlexItem
        rightItem.overrideWidth = 15.6
        rightItem.overrideHeight = HEADER_H
        rightItem.flexShrink = 0
        const rightRow = right.createComponent(FlexLayout.getTypeName()) as FlexLayout
        rightRow.direction = FlexDirection.Row
        rightRow.width = 15.6
        rightRow.height = HEADER_H
        rightRow.justifyContent = FlexJustify.End
        rightRow.alignItems = FlexAlign.Center
        rightRow.columnGap = 0.35

        const timeObj = createChildSceneObjectWithParentLayer("Timecode", right)
        const timeItem = timeObj.createComponent(FlexItem.getTypeName()) as FlexItem
        timeItem.overrideWidth = 8.2
        timeItem.overrideHeight = HEADER_H
        timeItem.flexShrink = 0
        this.timecodeContent = this.makeStandaloneLabel(
            timeObj,
            this.cachedCut.timecode,
            new vec2(8.2, HEADER_H),
            32,
            TextAlignment.Right
        )

        const badgeObj = createChildSceneObjectWithParentLayer("StatusBadge", right)
        const badgeItem = badgeObj.createComponent(FlexItem.getTypeName()) as FlexItem
        badgeItem.overrideWidth = 6.8
        badgeItem.overrideHeight = HEADER_H
        badgeItem.flexShrink = 0
        const pillHost = createChildSceneObjectWithParentLayer("StatusPill", badgeObj)
        pillHost.getTransform().setLocalPosition(new vec3(0, 0, PILL_Z))
        const pill = pillHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        pill.size = new vec2(PILL_W, PILL_H)
        pill.cornerRadius = 1.05
        pill.backgroundColor = COLOR_PILL_TODO
        this.statusPill = pill
        this.badgeContent = this.makeStandaloneLabel(
            badgeObj,
            this.cachedCut.status,
            new vec2(6.8, HEADER_H),
            30,
            TextAlignment.Center
        )
        this.badgeContent.leadingIcon = this.iconForStatus(this.cachedCut.status)
        this.badgeContent.leadingIconSize = 1.6

        row.refreshChildren()
        rightRow.refreshChildren()
    }

    private buildStill(parent: SceneObject): void {
        const slot = createChildSceneObjectWithParentLayer("StillSlot", parent)
        const slotItem = slot.createComponent(FlexItem.getTypeName()) as FlexItem
        slotItem.overrideHeight = STILL_H
        slotItem.flexGrow = 1
        slotItem.flexShrink = 1

        const slotRow = slot.createComponent(FlexLayout.getTypeName()) as FlexLayout
        slotRow.direction = FlexDirection.Row
        slotRow.width = INNER_W
        slotRow.height = STILL_H
        slotRow.justifyContent = FlexJustify.Center
        slotRow.alignItems = FlexAlign.Center

        const stillObj = createChildSceneObjectWithParentLayer("Still", slot)
        stillObj.getTransform().setLocalPosition(new vec3(0, 0, STILL_Z))
        stillObj.getTransform().setLocalScale(new vec3(STILL_W, STILL_H, 1))
        const stillItem = stillObj.createComponent(FlexItem.getTypeName()) as FlexItem
        stillItem.overrideWidth = STILL_W
        stillItem.overrideHeight = STILL_H
        stillItem.flexShrink = 0

        if (this.imageMaterialTemplate) {
            const image = stillObj.createComponent("Component.Image") as Image
            const nativeMaterial = image.mainMaterial
            this.stillMaterial = nativeMaterial ? nativeMaterial.clone() : this.imageMaterialTemplate.clone()
            image.mainMaterial = this.stillMaterial
            this.stillImage = image
        } else {
            const plate = stillObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
            plate.size = new vec2(STILL_W, STILL_H)
            plate.cornerRadius = 0.35
            plate.backgroundColor = new vec4(0.18, 0.2, 0.22, 1)
            plate.useTexture = true
            this.stillFallback = plate
        }

        slotRow.refreshChildren()
    }

    private buildFooter(parent: SceneObject): void {
        const footer = createChildSceneObjectWithParentLayer("Memo", parent)
        const footerItem = footer.createComponent(FlexItem.getTypeName()) as FlexItem
        footerItem.overrideHeight = FOOTER_H
        footerItem.flexShrink = 0
        this.memoContent = this.makeStandaloneLabel(
            footer,
            this.cachedCut.memo,
            new vec2(INNER_W, FOOTER_H),
            32,
            TextAlignment.Left
        )
    }

    private buildStatusButton(): void {
        const host = createChildSceneObjectWithParentLayer("StatusButtonHost", this.sceneObject)
        host.getTransform().setLocalPosition(new vec3(0, STATUS_BUTTON_Y, BUTTON_Z))
        this.statusButtonHost = host

        const button = host.createComponent(Button.getTypeName()) as Button
        button.setVariant({theme: "System3", shape: "Capsule", style: "Primary"})
        button.size = new vec3(STATUS_BUTTON_W, STATUS_BUTTON_H, 1)
        button.initialize()
        const content = addContentToElement(host, {
            text: this.cachedCut.status,
            textSize: 42
        })
        content.useTextColorOverride = true
        content.textColorOverride = ContentWhite
        button.onTriggerUp.add(() => {
            this.statusCycleEvent.invoke()
        })
        this.statusButton = button
        this.statusButtonContent = content
        host.enabled = false
    }

    private makeStandaloneLabel(
        host: SceneObject,
        text: string,
        size: vec2,
        textSize: number,
        alignment: TextAlignment
    ): ElementContent {
        const content = host.createComponent(ElementContent.getTypeName()) as ElementContent
        content.sizeOverride = size
        content.textSize = textSize
        content.textAlignment = alignment
        content.wrapText = false
        content.text = text
        content.useTextColorOverride = true
        content.textColorOverride = COLOR_TYPE
        return content
    }

    private applyCached(): void {
        if (!this.contentReady) {
            return
        }
        if (this.sectionContent) {
            this.sectionContent.text = this.cachedCut.sectionLabel
        }
        if (this.timecodeContent) {
            this.timecodeContent.text = this.cachedCut.timecode
        }
        if (this.memoContent) {
            this.memoContent.text = this.cachedCut.memo
        }
        this.applyStatusVisuals()
        this.applyStill()
        this.applyPlayingGlow()
        this.applyProgressBar()
        this.applyStatusButton()
        if (this.columnLayout) {
            this.columnLayout.refreshChildren()
        }
    }

    private applyStatusVisuals(): void {
        const color = this.colorForStatus(this.cachedCut.status)
        if (this.badgeContent) {
            this.badgeContent.text = this.cachedCut.status
            this.badgeContent.leadingIcon = this.iconForStatus(this.cachedCut.status)
            this.badgeContent.useTextColorOverride = true
            this.badgeContent.textColorOverride = COLOR_TYPE
        }
        if (this.statusPill) {
            this.statusPill.backgroundColor = this.pillColorForStatus(this.cachedCut.status)
        }
        if (this.frame && this.frame.frameVisual) {
            this.frame.frameVisual.setActiveState(true, color)
        }
        if (this.statusButtonContent) {
            this.statusButtonContent.text = this.cachedCut.status
        }
    }

    private applyStill(): void {
        const texture = this.stillOverride ?? this.loadedStill
        if (!texture) {
            return
        }
        if (this.stillImage && this.stillMaterial) {
            this.stillMaterial.mainPass.baseTex = texture
            this.stillImage.mainMaterial = this.stillMaterial
            if (this.stillImage.mainPass) {
                this.stillImage.mainPass.baseTex = texture
            }
            return
        }
        if (this.stillFallback) {
            this.stillFallback.useTexture = true
            this.stillFallback.texture = texture
        }
    }

    private buildPlayFeedback(): void {
        const highlightHost = createChildSceneObjectWithParentLayer("PlayHighlight", this.sceneObject)
        highlightHost.getTransform().setLocalPosition(new vec3(0, 0, HIGHLIGHT_Z))
        this.highlightBars = [
            this.makeHighlightBar(highlightHost, "PlayHighlightTop", new vec3(0, 9.85, 0), new vec2(CARD_OUTER_W + 0.8, 1.05)),
            this.makeHighlightBar(highlightHost, "PlayHighlightBottom", new vec3(0, -9.85, 0), new vec2(CARD_OUTER_W + 0.8, 1.05)),
            this.makeHighlightBar(highlightHost, "PlayHighlightLeft", new vec3(-15.85, 0, 0), new vec2(1.05, CARD_OUTER_H + 0.8)),
            this.makeHighlightBar(highlightHost, "PlayHighlightRight", new vec3(15.85, 0, 0), new vec2(1.05, CARD_OUTER_H + 0.8))
        ]
        highlightHost.enabled = false
        this.highlightHost = highlightHost

        const progressHost = createChildSceneObjectWithParentLayer("PlayProgressTrack", this.sceneObject)
        progressHost.getTransform().setLocalPosition(new vec3(0, PROGRESS_Y, PROGRESS_Z))
        const track = progressHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        track.size = new vec2(PROGRESS_W, PROGRESS_H)
        track.cornerRadius = 0.28
        track.backgroundColor = COLOR_PROGRESS_TRACK
        progressHost.enabled = false
        this.progressHost = progressHost
        this.progressTrack = track

        const fillHost = createChildSceneObjectWithParentLayer("PlayProgressFill", progressHost)
        const fill = fillHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        fill.size = new vec2(PROGRESS_W, PROGRESS_H)
        fill.cornerRadius = 0.28
        fill.backgroundColor = COLOR_PROGRESS_FILL
        this.progressFillHost = fillHost
        this.progressFill = fill
    }

    private applyPlayingGlow(): void {
        const pulsing = this.pulseUntil > getTime()
        if (this.highlightHost) {
            this.highlightHost.enabled = this.cachedPlaying
        }
        const barColor = pulsing ? new vec4(1, 1, 1, 1) : COLOR_PLAYING_BRIGHT
        for (let i = 0; i < this.highlightBars.length; i++) {
            this.highlightBars[i].backgroundColor = barColor
        }
        if (!this.frame || !this.frame.frameVisual) {
            return
        }
        this.frame.frameVisual.setGlowOpacityFactor(this.cachedPlaying ? 1 : 0)
        this.frame.frameVisual.setActiveState(
            true,
            this.cachedPlaying ? COLOR_PLAYING_BRIGHT : this.colorForStatus(this.cachedCut.status)
        )
    }

    private makeHighlightBar(parent: SceneObject, name: string, localPos: vec3, size: vec2): RoundedRectangle {
        const host = createChildSceneObjectWithParentLayer(name, parent)
        host.getTransform().setLocalPosition(localPos)
        const bar = host.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        bar.size = size
        bar.cornerRadius = 0.2
        bar.backgroundColor = COLOR_PLAYING_BRIGHT
        return bar
    }

    private applyProgressBar(): void {
        if (!this.progressHost || !this.progressFillHost || !this.progressFill) {
            return
        }
        this.progressHost.enabled = this.cachedPlaying
        if (!this.cachedPlaying) {
            return
        }
        const fillW = Math.max(0.35, PROGRESS_W * this.cachedProgress)
        this.progressFill.size = new vec2(fillW, PROGRESS_H)
        this.progressFillHost.getTransform().setLocalPosition(
            new vec3(-PROGRESS_W * 0.5 + fillW * 0.5, 0, 0.04)
        )
        this.progressFill.backgroundColor = this.pulseUntil > getTime()
            ? new vec4(1, 1, 1, 1)
            : COLOR_PROGRESS_FILL
    }

    private applyStatusButton(): void {
        if (!this.statusButtonHost) {
            return
        }
        this.statusButtonHost.enabled = this.statusButtonVisible
        if (this.statusButtonContent) {
            this.statusButtonContent.text = this.cachedCut.status
        }
    }

    private colorForStatus(status: CutStatus): vec4 {
        if (status === "OK") {
            return COLOR_OK
        }
        if (status === "FIX") {
            return COLOR_FIX
        }
        return COLOR_TODO
    }

    private pillColorForStatus(status: CutStatus): vec4 {
        if (status === "OK") {
            return COLOR_PILL_OK
        }
        if (status === "FIX") {
            return COLOR_PILL_FIX
        }
        return COLOR_PILL_TODO
    }

    private iconForStatus(status: CutStatus): Texture | null {
        if (status === "OK") {
            return this.checkIcon
        }
        if (status === "FIX") {
            return this.warningIcon
        }
        return this.pendingIcon
    }

    private loadStillTexture(stillName: string): Texture | null {
        if (stillName === "Cut01Intro") {
            return requireAsset("../FlyHighCuts/cut_01_intro.png") as Texture
        }
        if (stillName === "Cut02Verse1") {
            return requireAsset("../FlyHighCuts/cut_02_verse1.png") as Texture
        }
        if (stillName === "Cut04Prechorus") {
            return requireAsset("../FlyHighCuts/cut_04_prechorus.png") as Texture
        }
        if (stillName === "Cut05Chorus1") {
            return requireAsset("../FlyHighCuts/cut_05_chorus1.png") as Texture
        }
        if (stillName === "Cut03Verse2") {
            return requireAsset("../FlyHighCuts/cut_03_verse2.png") as Texture
        }
        if (stillName === "Cut06Chorus2") {
            return requireAsset("../FlyHighCuts/cut_06_chorus2.png") as Texture
        }
        if (stillName === "Cut07Outro") {
            return requireAsset("../FlyHighCuts/cut_07_outro.png") as Texture
        }
        console.error("TakeBoardCutCardUI: unknown stillName " + stillName)
        return this.loadedStill
    }
}
