/**
 * TakeBoardCueUI — view-relative left/right out-of-view markers.
 *
 * @inputs chevronLeftIcon, chevronRightIcon, optional leftCueRoot / rightCueRoot
 * Must not: decide which card is playing, import InteractionKit, or disable this SceneObject.
 *
 * One class drives TakeBoardLeftCue and TakeBoardRightCue. When a second
 * TakeBoardCueUI already sits on a host, this instance leaves that host to it
 * so Main can call show on one instance and hideCue on the other.
 */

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

const CUE_WIDTH_CM = 8
const CUE_HEIGHT_CM = 10
const CONTENT_WIDTH_CM = 7.2
const CONTENT_HEIGHT_CM = 8.8
const CONTENT_LIFT_Z_CM = 0.3
const GLYPH_HEIGHT_CM = 5.4
const LABEL_HEIGHT_CM = 2.4
const LEFT_HOST_NAME = "TakeBoardLeftCue"
const RIGHT_HOST_NAME = "TakeBoardRightCue"
const LEFT_VISUAL_NAME = "LeftCueVisual"
const RIGHT_VISUAL_NAME = "RightCueVisual"

const PLATE_COLOR = new vec4(0.38, 0.68, 0.78, 0.42)
const RIM_COLOR = new vec4(0.55, 0.92, 1.0, 0.88)
const LIGHT_TYPE = new vec4(0.96, 0.97, 0.98, 1)

type CueMode = "hidden" | "left" | "right"

@component
export class TakeBoardCueUI extends BaseScriptComponent {
    @input
    @allowUndefined
    chevronLeftIcon: Texture

    @input
    @allowUndefined
    chevronRightIcon: Texture

    @input
    @allowUndefined
    leftCueRoot: SceneObject

    @input
    @allowUndefined
    rightCueRoot: SceneObject

    private cueMode: CueMode = "hidden"
    private built: boolean = false
    private leftHost: SceneObject | null = null
    private rightHost: SceneObject | null = null
    private leftVisual: SceneObject | null = null
    private rightVisual: SceneObject | null = null
    private drivesLeft: boolean = false
    private drivesRight: boolean = false

    onAwake(): void {
        this.cueMode = "hidden"
        this.createEvent("OnStartEvent").bind(() => this.onStart())
    }

    showLeftCue(): void {
        this.cueMode = "left"
        this.applyCached()
    }

    showRightCue(): void {
        this.cueMode = "right"
        this.applyCached()
    }

    hideCue(): void {
        this.cueMode = "hidden"
        this.applyCached()
    }

    private onStart(): void {
        ThemeService.getInstance().setTheme(System3)
        this.resolveHosts()
        this.decideOwnership()
        if (!this.drivesLeft && !this.drivesRight) {
            console.error("TakeBoardCueUI: TakeBoardLeftCue and TakeBoardRightCue were not found.")
            return
        }
        if (this.drivesLeft) {
            this.leftVisual = this.buildCue(this.leftHost, "left")
        }
        if (this.drivesRight) {
            this.rightVisual = this.buildCue(this.rightHost, "right")
        }
        this.built = true
        this.applyCached()
    }

    private resolveHosts(): void {
        this.leftHost = this.leftCueRoot ? this.leftCueRoot : this.findHost(LEFT_HOST_NAME)
        this.rightHost = this.rightCueRoot ? this.rightCueRoot : this.findHost(RIGHT_HOST_NAME)
        if (!this.leftHost) {
            console.error("TakeBoardCueUI: TakeBoardLeftCue host is missing.")
        }
        if (!this.rightHost) {
            console.error("TakeBoardCueUI: TakeBoardRightCue host is missing.")
        }
    }

    private decideOwnership(): void {
        const self = this.sceneObject
        const attachedToLeft = this.leftHost !== null && (self === this.leftHost || this.isUnder(self, this.leftHost))
        const attachedToRight = this.rightHost !== null && (self === this.rightHost || this.isUnder(self, this.rightHost))

        if (attachedToLeft && !attachedToRight) {
            this.drivesLeft = this.leftHost !== null
            this.drivesRight = this.rightHost !== null && !this.hostHasOtherCueUi(this.rightHost)
            return
        }
        if (attachedToRight && !attachedToLeft) {
            this.drivesRight = this.rightHost !== null
            this.drivesLeft = this.leftHost !== null && !this.hostHasOtherCueUi(this.leftHost)
            return
        }

        this.drivesLeft = this.leftHost !== null && !this.hostHasOtherCueUi(this.leftHost)
        this.drivesRight = this.rightHost !== null && !this.hostHasOtherCueUi(this.rightHost)
        if (this.leftHost !== null && this.hostHasOtherCueUi(this.leftHost) && self === this.leftHost) {
            this.drivesLeft = true
        }
        if (this.rightHost !== null && this.hostHasOtherCueUi(this.rightHost) && self === this.rightHost) {
            this.drivesRight = true
        }
    }

    private hostHasOtherCueUi(host: SceneObject): boolean {
        const other = host.getComponent(TakeBoardCueUI.getTypeName()) as TakeBoardCueUI | null
        return other !== null && other !== this
    }

    private isUnder(node: SceneObject, ancestor: SceneObject): boolean {
        let current: SceneObject | null = node
        while (current) {
            if (current === ancestor) {
                return true
            }
            current = current.getParent()
        }
        return false
    }

    private findHost(name: string): SceneObject | null {
        if (this.sceneObject.name === name) {
            return this.sceneObject
        }
        const scene = global.scene
        const rootCount = scene.getRootObjectsCount()
        for (let i = 0; i < rootCount; i++) {
            const found = this.findInTree(scene.getRootObject(i), name)
            if (found) {
                return found
            }
        }
        return null
    }

    private findInTree(root: SceneObject, name: string): SceneObject | null {
        if (root.name === name) {
            return root
        }
        const childCount = root.getChildrenCount()
        for (let i = 0; i < childCount; i++) {
            const found = this.findInTree(root.getChild(i), name)
            if (found) {
                return found
            }
        }
        return null
    }

    private findDirectChild(parent: SceneObject, name: string): SceneObject | null {
        const childCount = parent.getChildrenCount()
        for (let i = 0; i < childCount; i++) {
            const child = parent.getChild(i)
            if (child.name === name) {
                return child
            }
        }
        return null
    }

    private buildCue(host: SceneObject | null, side: "left" | "right"): SceneObject | null {
        if (!host) {
            console.error("TakeBoardCueUI: cannot build " + side + " cue without a host.")
            return null
        }

        host.getTransform().setLocalScale(new vec3(1, 1, 1))
        try {
            new CanvasController(host).ensure(new vec2(CUE_WIDTH_CM, CUE_HEIGHT_CM))
        } catch (_err) {
            console.error("TakeBoardCueUI: Canvas ensure failed on " + host.name)
        }

        const visualName = side === "left" ? LEFT_VISUAL_NAME : RIGHT_VISUAL_NAME
        const existing = this.findDirectChild(host, visualName)
        if (existing) {
            existing.enabled = false
            return existing
        }

        const visual = createChildSceneObjectWithParentLayer(visualName, host)
        const plate = visual.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
        if (!plate) {
            console.error("TakeBoardCueUI: RoundedRectangle failed on " + visualName)
            visual.enabled = false
            return visual
        }
        plate.size = new vec2(CUE_WIDTH_CM, CUE_HEIGHT_CM)
        plate.cornerRadius = 1.4
        plate.backgroundColor = PLATE_COLOR
        plate.border = true
        plate.borderSize = 0.14
        plate.borderColor = RIM_COLOR

        const content = createChildSceneObjectWithParentLayer(side === "left" ? "LeftCueContent" : "RightCueContent", visual)
        content.getTransform().setLocalPosition(new vec3(0, 0, CONTENT_LIFT_Z_CM))

        const column = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
        column.direction = FlexDirection.Column
        column.width = CONTENT_WIDTH_CM
        column.height = CONTENT_HEIGHT_CM
        column.justifyContent = FlexJustify.Center
        column.alignItems = FlexAlign.Stretch
        column.rowGap = 0.4
        column.paddingTop = 0.5
        column.paddingBottom = 0.5
        column.paddingLeft = 0.4
        column.paddingRight = 0.4

        this.buildGlyph(content, side)
        this.buildLabel(content, side)
        column.refreshChildren()

        visual.enabled = false
        return visual
    }

    private buildGlyph(parent: SceneObject, side: "left" | "right"): void {
        const glyphObject = createChildSceneObjectWithParentLayer(side === "left" ? "LeftCueGlyph" : "RightCueGlyph", parent)
        const item = glyphObject.createComponent(FlexItem.getTypeName()) as FlexItem
        item.overrideWidth = CONTENT_WIDTH_CM - 0.8
        item.overrideHeight = GLYPH_HEIGHT_CM
        item.flexShrink = 0

        const icon = side === "left" ? this.chevronLeftIcon : this.chevronRightIcon
        const fallback = side === "left" ? "<" : ">"
        const content = addContentToElement(glyphObject, {
            text: icon ? "" : fallback,
            leadingIcon: icon ? icon : undefined,
            textAlignment: TextAlignment.Center,
            textSize: 40,
            sizeOverride: new vec2(CONTENT_WIDTH_CM - 0.8, GLYPH_HEIGHT_CM)
        })
        if (icon) {
            content.leadingIconSize = 3.4
        }
        this.paintLightType(content)
    }

    private buildLabel(parent: SceneObject, side: "left" | "right"): void {
        const labelObject = createChildSceneObjectWithParentLayer(side === "left" ? "LeftCueLabel" : "RightCueLabel", parent)
        const item = labelObject.createComponent(FlexItem.getTypeName()) as FlexItem
        item.overrideWidth = CONTENT_WIDTH_CM - 0.8
        item.overrideHeight = LABEL_HEIGHT_CM
        item.flexShrink = 0

        const content = addContentToElement(labelObject, {
            text: side === "left" ? "LEFT" : "RIGHT",
            textAlignment: TextAlignment.Center,
            textSize: 28,
            sizeOverride: new vec2(CONTENT_WIDTH_CM - 0.8, LABEL_HEIGHT_CM)
        })
        this.paintLightType(content)
    }

    private paintLightType(content: ElementContent): void {
        content.useTextColorOverride = true
        content.textColorOverride = ContentWhite ? ContentWhite : LIGHT_TYPE
    }

    private applyCached(): void {
        if (!this.built) {
            return
        }
        const showLeft = this.cueMode === "left"
        const showRight = this.cueMode === "right"
        this.setVisualVisible(this.leftVisual, this.drivesLeft && showLeft)
        this.setVisualVisible(this.rightVisual, this.drivesRight && showRight)
    }

    private setVisualVisible(visual: SceneObject | null, visible: boolean): void {
        if (!visual) {
            return
        }
        if (visual === this.sceneObject) {
            console.error("TakeBoardCueUI: refused to toggle the script SceneObject.")
            return
        }
        visual.enabled = visible
    }
}
