import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {
    CARD_NAMES,
    START_LABELS,
    getCamera,
    getCard,
    readSectionLabel,
    readTimecode,
    requireSceneObject,
    waitForBoardReady,
    worldDistance,
} from "./TakeBoardLeafHelpers"

@component
export class TakeBoardStartArcScenario extends Scenario {
    async run(): Promise<void> {
        await waitForBoardReady()

        const root = requireSceneObject("TakeBoardRoot")
        expect(root.getChildrenCount(), "TakeBoardRoot child count").toBeGreaterThan(6)

        const cameraObject = requireSceneObject("Camera Object")
        const tracking = cameraObject.getComponent("Component.DeviceTracking") as DeviceTracking | null
        if (tracking) {
            tracking.enabled = false
        }
        const camera = getCamera()
        const camPos = cameraObject.getTransform().getWorldPosition()

        let visibleCount = 0
        for (let i = 0; i < CARD_NAMES.length; i++) {
            const card = getCard(i)
            expect(card.getParent()?.name, card.name + " parent").toBe("TakeBoardRoot")
            expect(readSectionLabel(card), card.name + " label").toBe(START_LABELS[i])

            const worldPos = card.getTransform().getWorldPosition()
            const dist = worldDistance(worldPos, camPos)
            expect(dist, card.name + " distance from camera").toBeWithinRange(120, 180)

            if (camera.isSphereVisible(worldPos, 16)) {
                visibleCount++
            }
        }

        expect(readSectionLabel(getCard(0))).toBe("INTRO #01")
        expect(readSectionLabel(getCard(6))).toBe("OUTRO #07")
        expect(readTimecode(getCard(0))).toBe("0:02–0:06")
        expect(visibleCount, "cards in forward view").toBeWithinRange(3, 4)

        const card04 = getCard(3)
        expect(worldDistance(card04.getTransform().getWorldPosition(), camPos)).toBeWithinRange(150, 170)

        const before: vec3[] = []
        for (let i = 0; i < CARD_NAMES.length; i++) {
            before.push(getCard(i).getTransform().getWorldPosition())
        }

        const camTransform = cameraObject.getTransform()
        const originalCamPos = camTransform.getWorldPosition()
        const originalCamRot = camTransform.getWorldRotation()
        camTransform.setWorldPosition(originalCamPos.add(new vec3(40, 0, 0)))
        camTransform.setWorldRotation(quat.angleAxis(0.35, vec3.up()).multiply(originalCamRot))
        await sleep(250)

        for (let i = 0; i < CARD_NAMES.length; i++) {
            const after = getCard(i).getTransform().getWorldPosition()
            expect(
                worldDistance(after, before[i]),
                CARD_NAMES[i] + " moved with the camera",
            ).toBeLessThan(1.5)
        }

        camTransform.setWorldPosition(originalCamPos)
        camTransform.setWorldRotation(originalCamRot)
    }
}
