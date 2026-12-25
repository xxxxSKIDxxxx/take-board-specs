import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {TargetingMode} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {
    countEnabledStatusHosts,
    getCard,
    getStatusHost,
    makeInteractor,
    readBadge,
    requireInteractable,
    waitForBoardReady,
} from "./TakeBoardLeafHelpers"

@component
export class TakeBoardStatusCycleScenario extends Scenario {
    async run(): Promise<void> {
        await waitForBoardReady()

        expect(countEnabledStatusHosts(), "status buttons start hidden").toBe(0)
        expect(readBadge(getCard(3))).toBe("TODO")

        const card = getCard(3)
        const cardInteractable = requireInteractable("TakeBoardCutCard04")
        const interactor = makeInteractor()

        await interactor.hover(cardInteractable, 400)
        await waitUntil(
            () => getStatusHost(card).enabled,
            3000,
            () => "StatusButtonHost on TakeBoardCutCard04 stayed disabled after aim",
        )
        expect(getStatusHost(card).enabled).toBe(true)
        expect(countEnabledStatusHosts(), "only the aimed card shows StatusButtonHost").toBe(1)

        const statusInteractable = requireInteractable("StatusButtonHost", card, true)
        expect(statusInteractable.targetingMode, "StatusButtonHost targetingMode").toBe(TargetingMode.All)

        await interactor.hover(statusInteractable, 400)
        await sleep(200)
        expect(readBadge(card), "hover must not cycle status").toBe("TODO")

        await waitUntil(() => getStatusHost(card).enabled, 2500, () => "status host hidden before first pinch")
        const firstPinch = requireInteractable("StatusButtonHost", card, true)
        await interactor.trigger(firstPinch)
        await waitUntil(() => readBadge(card) === "OK", 3000, () => "badge after first pinch: " + readBadge(card))
        expect(readBadge(card)).toBe("OK")

        await sleep(500)
        await interactor.hover(cardInteractable, 300)
        await waitUntil(() => getStatusHost(card).enabled, 2500, () => "status host hidden before second pinch")
        const secondPinch = requireInteractable("StatusButtonHost", card, true)
        await interactor.trigger(secondPinch)
        await waitUntil(() => readBadge(card) === "FIX", 3000, () => "badge after second pinch: " + readBadge(card))
        expect(readBadge(card)).toBe("FIX")

        const host = getStatusHost(card)
        const hostInteractable = host.getComponent(Interactable.getTypeName()) as Interactable | null
        expect(hostInteractable !== null).toBe(true)
        if (hostInteractable) {
            expect(hostInteractable.targetingMode).toBe(TargetingMode.All)
        }
    }
}
