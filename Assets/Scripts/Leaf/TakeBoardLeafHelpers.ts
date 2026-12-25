/**
 * Shared TakeBoard LEAF lookups. Object names come from the live scene snapshot.
 */
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {
    findSceneObjectByName,
    waitUntil,
} from "Leaf.lspkg/Utils/common/Utils"

export const CARD_NAMES: string[] = [
    "TakeBoardCutCard01",
    "TakeBoardCutCard02",
    "TakeBoardCutCard03",
    "TakeBoardCutCard04",
    "TakeBoardCutCard05",
    "TakeBoardCutCard06",
    "TakeBoardCutCard07",
]

export const START_LABELS: string[] = [
    "INTRO #01",
    "VERSE #02",
    "PRE-CHORUS #03",
    "CHORUS #04",
    "VERSE #05",
    "CHORUS #06",
    "OUTRO #07",
]

export const SLOT_POS: vec3[] = [
    new vec3(-95.39, 0, -128.46),
    new vec3(-66.09, 0, -145.71),
    new vec3(-33.81, 0, -156.39),
    new vec3(0, 0, -160),
    new vec3(33.81, 0, -156.39),
    new vec3(66.09, 0, -145.71),
    new vec3(95.39, 0, -128.46),
]

export function requireSceneObject(name: string, root?: SceneObject): SceneObject {
    const found = findSceneObjectByName(name, root)
    if (!found) {
        throw new Error("Missing scene object: " + name)
    }
    return found
}

export function getCard(slotIndex: number): SceneObject {
    return requireSceneObject(CARD_NAMES[slotIndex])
}

export function makeInteractor(): DefaultLeafInteractor {
    const interactor = new DefaultLeafInteractor()
    interactor.eventTimeoutMs = 8000
    return interactor
}

export function requireInteractable(
    name: string,
    root?: SceneObject,
    enabledOnly?: boolean,
): Interactable {
    const interactable = findInteractableByName(name, root, enabledOnly)
    if (!interactable) {
        throw new Error("Missing Interactable: " + name)
    }
    return interactable
}

export function findDescendant(root: SceneObject, name: string): SceneObject | undefined {
    return findSceneObjectByName(name, root)
}

export function readTextUnder(root: SceneObject): string {
    const text = root.getComponent("Component.Text") as Text | null
    if (text) {
        return text.text
    }
    for (let i = 0; i < root.getChildrenCount(); i++) {
        const nested = readTextUnder(root.getChild(i))
        if (nested.length > 0) {
            return nested
        }
    }
    return ""
}

export function readNamedText(card: SceneObject, hostName: string): string {
    const host = findDescendant(card, hostName)
    if (!host) {
        throw new Error("Missing " + hostName + " under " + card.name)
    }
    return readTextUnder(host)
}

export function readSectionLabel(card: SceneObject): string {
    return readNamedText(card, "SectionLabel")
}

export function readBadge(card: SceneObject): string {
    return readNamedText(card, "StatusBadge")
}

export function readTimecode(card: SceneObject): string {
    return readNamedText(card, "Timecode")
}

export function getStatusHost(card: SceneObject): SceneObject {
    return requireSceneObject("StatusButtonHost", card)
}

export function countEnabledStatusHosts(): number {
    let count = 0
    for (let i = 0; i < CARD_NAMES.length; i++) {
        const host = getStatusHost(getCard(i))
        if (host.enabled) {
            count++
        }
    }
    return count
}

export function getCamera(): Camera {
    const cameraObject = requireSceneObject("Camera Object")
    const camera = cameraObject.getComponent("Component.Camera") as Camera | null
    if (!camera) {
        throw new Error("Camera Object has no Camera component")
    }
    return camera
}

export function worldDistance(a: vec3, b: vec3): number {
    return a.distance(b)
}

export async function waitForBoardReady(): Promise<void> {
    await waitUntil(
        () => {
            if (!findSceneObjectByName("TakeBoardRoot")) {
                return false
            }
            if (!findSceneObjectByName("playPauseButton")) {
                return false
            }
            if (!findSceneObjectByName("placeHereButton")) {
                return false
            }
            for (let i = 0; i < CARD_NAMES.length; i++) {
                const card = findSceneObjectByName(CARD_NAMES[i])
                if (!card) {
                    return false
                }
                if (!findInteractableByName(CARD_NAMES[i])) {
                    return false
                }
                if (!findSceneObjectByName("StatusButtonHost", card)) {
                    return false
                }
                if (readSectionLabel(card).length === 0) {
                    return false
                }
            }
            return true
        },
        12000,
        () => "TakeBoard cards, labels, or play-bar buttons never appeared",
    )
}

export function cueVisible(side: "left" | "right"): boolean {
    const visualName = side === "left" ? "LeftCueVisual" : "RightCueVisual"
    const visual = findSceneObjectByName(visualName)
    return !!visual && visual.enabled
}
