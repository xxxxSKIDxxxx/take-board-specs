/**
 * TakeBoardPlayBarUI — Play/Pause and Place here view for the bar under the cut-card arc.
 *
 * @inputs pauseIcon (package pause glyph; bootstrap wires UUID). Falls back to text Pause if unset.
 * Must not: own playback clock, move the board, or advance the timeline.
 * Passive view: setPlaying / setStatusSummary push labels; pinches emit onPlayPause / onPlaceHere only.
 */

import {Frame} from "UIKit.lspkg/Scripts/Components/Frame/Frame"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent, TextAlignment} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {Ranking} from "UIKit.lspkg/Scripts/Components/TextStylePresets/TextStylePresets"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ContentWhite} from "UIKit.lspkg/Scripts/Themes/System-3.0/Colors"
import Event, {type PublicApi} from "InteractionKit.lspkg/Utils/Event"

const OUTER_WIDTH_CM = 54
const OUTER_HEIGHT_CM = 19.6
const FRAME_MARGIN_CM = 0.6
const INNER_WIDTH_CM = OUTER_WIDTH_CM - 2 * FRAME_MARGIN_CM
const INNER_HEIGHT_CM = OUTER_HEIGHT_CM - 2 * FRAME_MARGIN_CM
const SUMMARY_HEIGHT_CM = 7.0
const BUTTON_ROW_HEIGHT_CM = 9.4
const BUTTON_HEIGHT_CM = 9.2
const PLAY_BUTTON_WIDTH_CM = 23
const PLACE_BUTTON_WIDTH_CM = 25
const BUTTON_DEPTH_CM = 1
const CONTENT_Z_CM = 0.3
const PILL_TEXT_Z_CM = 0.08
const LABEL_TEXT_SIZE = 78
const SUMMARY_TEXT_SIZE = 72
const ICON_SIZE_CM = 4.6
const PILL_W_CM = 15.4
const PILL_H_CM = 5.4
const PLAYING_GLOW = new vec4(0.55, 0.92, 1.0, 1)
const COLOR_OK = new vec4(0.18, 0.86, 0.40, 1)
const COLOR_FIX = new vec4(1.0, 0.42, 0.16, 1)
const COLOR_TODO = new vec4(0.78, 0.84, 0.90, 1)
const PILL_OK = new vec4(0.08, 0.42, 0.20, 0.96)
const PILL_FIX = new vec4(0.62, 0.18, 0.08, 0.96)
const PILL_TODO = new vec4(0.28, 0.34, 0.40, 0.96)

@component
export class TakeBoardPlayBarUI extends BaseScriptComponent {
    @input
    @allowUndefined
    pauseIcon: Texture

    private playing: boolean = false
    private built: boolean = false
    private okCount: number = 0
    private fixCount: number = 0
    private todoCount: number = 7
    private playArrowTexture: Texture | null = null
    private myLocationTexture: Texture | null = null
    private playPauseContent: ElementContent | null = null
    private placeHereContent: ElementContent | null = null
    private okSummaryContent: ElementContent | null = null
    private fixSummaryContent: ElementContent | null = null
    private todoSummaryContent: ElementContent | null = null

    private readonly playPauseEvent: Event<void> = new Event<void>()
    private _onPlayPause?: PublicApi<void>
    public get onPlayPause(): PublicApi<void> {
        return this._onPlayPause ??= this.playPauseEvent.publicApi()
    }

    private readonly placeHereEvent: Event<void> = new Event<void>()
    private _onPlaceHere?: PublicApi<void>
    public get onPlaceHere(): PublicApi<void> {
        return this._onPlaceHere ??= this.placeHereEvent.publicApi()
    }

    onAwake(): void {
        this.playing = false
        this.createEvent("OnStartEvent").bind(() => this.onStart())
    }

    setPlaying(playing: boolean): void {
        this.playing = playing
        this.applyCached()
    }

    setStatusSummary(okCount: number, fixCount: number, todoCount: number): void {
        this.okCount = okCount
        this.fixCount = fixCount
        this.todoCount = todoCount
        this.applyCached()
    }

    private onStart(): void {
        this.playArrowTexture = requireAsset("../Icons/play_arrow.png") as Texture
        this.myLocationTexture = requireAsset("../Icons/my_location.png") as Texture
        this.buildPlayBar()
    }

    private buildPlayBar(): void {
        ThemeService.getInstance().setTheme(System3)
        new CanvasController(this.sceneObject).ensure(new vec2(OUTER_WIDTH_CM, OUTER_HEIGHT_CM))

        const frame = this.sceneObject.createComponent(Frame.getTypeName()) as Frame
        if (!frame) {
            console.error("TakeBoardPlayBarUI: Frame could not be created on the play bar host.")
            return
        }

        frame.onInitialized.add(() => this.onFrameReady(frame))
        if (frame.initialized) {
            this.onFrameReady(frame)
        }
    }

    private onFrameReady(frame: Frame): void {
        if (this.built) {
            return
        }
        frame.autoScaleContent = false
        frame.allowScaling = false
        frame.allowTranslation = false
        frame.showCloseButton = false
        frame.showFollowButton = false
        frame.setUseFollow(false)
        frame.useDepthScaling = false
        frame.useDepthClamping = false
        frame.margin = FRAME_MARGIN_CM
        frame.padding = vec2.zero()
        frame.innerSize = new vec2(INNER_WIDTH_CM, INNER_HEIGHT_CM)
        this.correctOuterSize(frame)

        const contentParent = frame.content
        if (!contentParent) {
            console.error("TakeBoardPlayBarUI: Frame content host is missing after initialize.")
            return
        }

        const contentRoot = createChildSceneObjectWithParentLayer("PlayBarContent", contentParent)
        contentRoot.getTransform().setLocalPosition(new vec3(0, 0, CONTENT_Z_CM))

        const column = contentRoot.createComponent(FlexLayout.getTypeName()) as FlexLayout
        column.direction = FlexDirection.Column
        column.width = INNER_WIDTH_CM
        column.height = INNER_HEIGHT_CM
        column.justifyContent = FlexJustify.Center
        column.alignItems = FlexAlign.Stretch
        column.rowGap = 0.6

        const summaryHost = createChildSceneObjectWithParentLayer("StatusSummary", contentRoot)
        const summaryItem = summaryHost.createComponent(FlexItem.getTypeName()) as FlexItem
        summaryItem.overrideHeight = SUMMARY_HEIGHT_CM
        summaryItem.flexShrink = 0
        const summaryRow = summaryHost.createComponent(FlexLayout.getTypeName()) as FlexLayout
        summaryRow.direction = FlexDirection.Row
        summaryRow.width = INNER_WIDTH_CM
        summaryRow.height = SUMMARY_HEIGHT_CM
        summaryRow.justifyContent = FlexJustify.SpaceEvenly
        summaryRow.alignItems = FlexAlign.Center
        summaryRow.columnGap = 0.8

        this.okSummaryContent = this.createSummaryPill(summaryHost, "OkSummaryPill", PILL_OK, COLOR_OK)
        this.fixSummaryContent = this.createSummaryPill(summaryHost, "FixSummaryPill", PILL_FIX, COLOR_FIX)
        this.todoSummaryContent = this.createSummaryPill(summaryHost, "TodoSummaryPill", PILL_TODO, COLOR_TODO)

        const buttonRow = createChildSceneObjectWithParentLayer("PlayBarButtons", contentRoot)
        const buttonItem = buttonRow.createComponent(FlexItem.getTypeName()) as FlexItem
        buttonItem.overrideHeight = BUTTON_ROW_HEIGHT_CM
        buttonItem.flexShrink = 0
        const row = buttonRow.createComponent(FlexLayout.getTypeName()) as FlexLayout
        row.direction = FlexDirection.Row
        row.width = INNER_WIDTH_CM
        row.height = BUTTON_ROW_HEIGHT_CM
        row.justifyContent = FlexJustify.SpaceEvenly
        row.alignItems = FlexAlign.Center
        row.columnGap = 1.6

        this.playPauseContent = this.createBarButton(
            buttonRow,
            "playPauseButton",
            "Primary",
            PLAY_BUTTON_WIDTH_CM,
            () => this.playPauseEvent.invoke()
        )
        this.placeHereContent = this.createBarButton(
            buttonRow,
            "placeHereButton",
            "Secondary",
            PLACE_BUTTON_WIDTH_CM,
            () => this.placeHereEvent.invoke()
        )

        if (this.placeHereContent) {
            this.placeHereContent.text = "Place here"
            if (this.myLocationTexture) {
                this.placeHereContent.leadingIcon = this.myLocationTexture
            }
            this.placeHereContent.leadingIconSize = ICON_SIZE_CM
            this.applyLightType(this.placeHereContent, ContentWhite)
        }

        column.refreshChildren()
        summaryRow.refreshChildren()
        row.refreshChildren()
        this.built = true
        this.applyCached()
    }

    private createSummaryPill(
        parent: SceneObject,
        name: string,
        plateColor: vec4,
        textColor: vec4
    ): ElementContent {
        const pillHost = createChildSceneObjectWithParentLayer(name, parent)
        const item = pillHost.createComponent(FlexItem.getTypeName()) as FlexItem
        item.overrideWidth = PILL_W_CM
        item.overrideHeight = PILL_H_CM
        item.flexShrink = 0

        const plate = pillHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        plate.size = new vec2(PILL_W_CM, PILL_H_CM)
        plate.cornerRadius = PILL_H_CM * 0.5
        plate.backgroundColor = plateColor

        const labelHost = createChildSceneObjectWithParentLayer(name + "Label", pillHost)
        labelHost.getTransform().setLocalPosition(new vec3(0, 0, PILL_TEXT_Z_CM))
        const content = labelHost.createComponent(ElementContent.getTypeName()) as ElementContent
        content.sizeOverride = new vec2(PILL_W_CM - 0.8, PILL_H_CM - 0.4)
        content.ranking = Ranking.Headline1
        content.textSize = SUMMARY_TEXT_SIZE
        content.textAlignment = TextAlignment.Center
        content.wrapText = false
        content.useTextColorOverride = true
        content.textColorOverride = textColor
        content.text = ""
        return content
    }

    private createBarButton(
        parent: SceneObject,
        name: string,
        style: "Primary" | "Secondary",
        widthCm: number,
        onPinch: () => void
    ): ElementContent | null {
        const buttonObject = createChildSceneObjectWithParentLayer(name, parent)
        const item = buttonObject.createComponent(FlexItem.getTypeName()) as FlexItem
        item.overrideWidth = widthCm
        item.overrideHeight = BUTTON_HEIGHT_CM
        item.flexShrink = 0

        const button = buttonObject.createComponent(Button.getTypeName()) as Button
        if (!button) {
            console.error("TakeBoardPlayBarUI: Button could not be created for " + name + ".")
            return null
        }

        button.setVariant({theme: "System3", shape: "Rectangle", style: style})
        button.size = new vec3(widthCm, BUTTON_HEIGHT_CM, BUTTON_DEPTH_CM)
        button.initialize()

        const content = addContentToElement(buttonObject, {
            text: name === "playPauseButton" ? "Play" : "Place here",
            textSize: LABEL_TEXT_SIZE
        })
        content.leadingIconSize = ICON_SIZE_CM
        this.applyLightType(content, ContentWhite)
        button.onTriggerUp.add(onPinch)
        return content
    }

    private applyCached(): void {
        if (!this.built) {
            return
        }
        this.applySummaryLabel(this.okSummaryContent, "OK " + this.okCount, COLOR_OK)
        this.applySummaryLabel(this.fixSummaryContent, "Fix " + this.fixCount, COLOR_FIX)
        this.applySummaryLabel(this.todoSummaryContent, "ToDo " + this.todoCount, COLOR_TODO)
        if (!this.playPauseContent) {
            return
        }

        if (this.playing) {
            this.playPauseContent.text = "Pause"
            if (!isNull(this.pauseIcon)) {
                this.playPauseContent.leadingIcon = this.pauseIcon
                this.playPauseContent.leadingIconSize = ICON_SIZE_CM
            }
            this.applyLightType(this.playPauseContent, PLAYING_GLOW)
        } else {
            this.playPauseContent.text = "Play"
            if (this.playArrowTexture) {
                this.playPauseContent.leadingIcon = this.playArrowTexture
            }
            this.playPauseContent.leadingIconSize = ICON_SIZE_CM
            this.applyLightType(this.playPauseContent, ContentWhite)
        }
    }

    private applySummaryLabel(content: ElementContent | null, text: string, color: vec4): void {
        if (!content) {
            return
        }
        content.text = text
        content.ranking = Ranking.Headline1
        content.textSize = SUMMARY_TEXT_SIZE
        content.useTextColorOverride = true
        content.textColorOverride = color
        content.textAlignment = TextAlignment.Center
        content.wrapText = false
    }

    private applyLightType(content: ElementContent, color: vec4): void {
        content.useTextColorOverride = true
        content.textColorOverride = color
        content.ranking = Ranking.Title2
        content.textSize = LABEL_TEXT_SIZE
    }

    private correctOuterSize(frame: Frame): void {
        const total = frame.totalSize
        const widthOff = Math.abs(total.x - OUTER_WIDTH_CM) > 0.25
        const heightOff = Math.abs(total.y - OUTER_HEIGHT_CM) > 0.25
        if (!widthOff && !heightOff) {
            return
        }
        frame.padding = vec2.zero()
        frame.innerSize = new vec2(
            OUTER_WIDTH_CM - 2 * frame.margin,
            OUTER_HEIGHT_CM - 2 * frame.margin
        )
    }
}
