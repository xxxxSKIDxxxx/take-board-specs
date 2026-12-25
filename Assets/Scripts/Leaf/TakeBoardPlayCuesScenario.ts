import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {
    cueVisible,
    getCard,
    makeInteractor,
    readSectionLabel,
    readTextUnder,
    readTimecode,
    requireInteractable,
    requireSceneObject,
    waitForBoardReady,
} from "./TakeBoardLeafHelpers"

@component
export class TakeBoardPlayCuesScenario extends Scenario {
    async run(): Promise<void> {
        await waitForBoardReady()

        const intro = getCard(0)
        const verse03 = getCard(2)
        expect(readTimecode(intro)).toBe("0:02–0:06")
        expect(readSectionLabel(verse03)).toBe("PRE-CHORUS #03")
        const introRestZ = intro.getTransform().getLocalPosition().z
        const verseRestZ = verse03.getTransform().getLocalPosition().z
        expect(cueVisible("left")).toBe(false)
        expect(cueVisible("right")).toBe(false)

        expect(readPlayLabel()).toBe("Play")

        const interactor = makeInteractor()
        await interactor.trigger(requireInteractable("playPauseButton"))

        await waitUntil(
            () => readPlayLabel() === "Pause",
            3000,
            () => "playPauseButton did not switch to Pause",
        )

        await waitUntil(
            () => intro.getTransform().getLocalPosition().z > introRestZ + 8.5,
            3000,
            () => "INTRO card did not step forward, z=" + intro.getTransform().getLocalPosition().z,
        )
        const steppedZ = intro.getTransform().getLocalPosition().z
        expect(steppedZ - introRestZ, "playing card step cm").toBeWithinRange(8.5, 12)

        await waitUntil(
            () => cueVisible("left") || cueVisible("right"),
            4000,
            () => "no left/right cue while the playing INTRO card is out of view",
        )
        expect(cueVisible("left") || cueVisible("right")).toBe(true)

        await waitUntil(
            () => verse03.getTransform().getLocalPosition().z > verseRestZ + 8.5,
            40000,
            () => "PRE-CHORUS #03 did not become the playing card",
        )

        await waitUntil(
            () => !cueVisible("left") && !cueVisible("right"),
            4000,
            () => "cue stayed visible after the playing card returned to view",
        )
        expect(cueVisible("left")).toBe(false)
        expect(cueVisible("right")).toBe(false)
    }
}

function readPlayLabel(): string {
    const playButton = requireSceneObject("playPauseButton")
    return readTextUnder(playButton)
}
