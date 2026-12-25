import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {
    getCard,
    requireInteractable,
    requireSceneObject,
    waitForBoardReady,
    worldDistance,
} from "./TakeBoardLeafHelpers"

@component
export class TakeBoardPlaceHereScenario extends Scenario {
    async run(): Promise<void> {
        await waitForBoardReady()

        const cameraObject = requireSceneObject("Camera Object")
        const tracking = cameraObject.getComponent("Component.DeviceTracking") as DeviceTracking | null
        if (tracking) {
            tracking.enabled = false
        }
        const camTransform = cameraObject.getTransform()
        camTransform.setWorldPosition(new vec3(50, 10, 30))
        camTransform.setWorldRotation(quat.angleAxis(-0.4, vec3.up()))
        await sleep(250)

        const before = getCard(3).getTransform().getWorldPosition()
        const ik = createIKInteractor()
        await ik.ready
        await ik.trigger(requireInteractable("placeHereButton"))

        await waitUntil(
            () => worldDistance(getCard(3).getTransform().getWorldPosition(), before) > 20,
            5000,
            () => "board did not move after Place here",
        )

        const camPos = camTransform.getWorldPosition()
        const look = camTransform.back
        const flatLook = new vec3(look.x, 0, look.z)
        const lookLen = flatLook.length
        const forward = lookLen < 0.0001 ? new vec3(0, 0, -1) : flatLook.uniformScale(1 / lookLen)
        const expected = camPos.add(forward.uniformScale(160))
        const card04 = getCard(3).getTransform().getWorldPosition()
        expect(worldDistance(card04, expected), "CHORUS card distance from 160cm place point").toBeLessThan(25)
        expect(worldDistance(card04, camPos), "board distance from camera").toBeWithinRange(140, 190)

        const playBar = requireSceneObject("TakeBoardPlayBar")
        expect(playBar.getParent()?.name).toBe("TakeBoardRoot")
        expect(worldDistance(playBar.getTransform().getWorldPosition(), camPos)).toBeWithinRange(130, 200)
    }
}
