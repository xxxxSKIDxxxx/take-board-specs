import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {
    CARD_NAMES,
    SLOT_POS,
    START_LABELS,
    getCard,
    makeInteractor,
    readSectionLabel,
    requireInteractable,
    requireSceneObject,
    waitForBoardReady,
    worldDistance,
} from "./TakeBoardLeafHelpers"

@component
export class TakeBoardReorderDragScenario extends Scenario {
    async run(): Promise<void> {
        await waitForBoardReady()

        const card04 = getCard(3)
        const card05 = getCard(4)

        const before04 = readSectionLabel(card04)
        const before05 = readSectionLabel(card05)
        expect(before04).toBe(START_LABELS[3])
        expect(before05).toBe(START_LABELS[4])

        const interactable = requireInteractable("TakeBoardCutCard04")
        const interactor = makeInteractor()
        await interactor.drag(interactable, new vec3(1.4, 0, 0), 700)

        await waitUntil(
            () => readSectionLabel(getCard(3)) === START_LABELS[4] &&
                readSectionLabel(getCard(4)) === START_LABELS[3],
            4000,
            () => "card labels did not swap after drag: " +
                readSectionLabel(getCard(3)) + " / " + readSectionLabel(getCard(4)),
        )

        expect(readSectionLabel(getCard(3))).toBe("VERSE #05")
        expect(readSectionLabel(getCard(4))).toBe("CHORUS #04")
        expect(readSectionLabel(getCard(0))).toBe("INTRO #01")
        expect(readSectionLabel(getCard(6))).toBe("OUTRO #07")

        const root = requireSceneObject("TakeBoardRoot")
        for (let i = 0; i < CARD_NAMES.length; i++) {
            const card = getCard(i)
            expect(card.getParent()?.name).toBe("TakeBoardRoot")
            const local = card.getTransform().getLocalPosition()
            expect(worldDistance(local, SLOT_POS[i]), CARD_NAMES[i] + " arc slot").toBeLessThan(2.5)
            expect(root.getTransform().getInvertedWorldTransform()
                .multiplyPoint(card.getTransform().getWorldPosition()).y).toBeCloseTo(0, 0)
        }
    }
}
