import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {TakeBoardPlaceHereScenario} from "./TakeBoardPlaceHereScenario"
import {TakeBoardPlayCuesScenario} from "./TakeBoardPlayCuesScenario"
import {TakeBoardReorderDragScenario} from "./TakeBoardReorderDragScenario"
import {TakeBoardStartArcScenario} from "./TakeBoardStartArcScenario"
import {TakeBoardStatusCycleScenario} from "./TakeBoardStatusCycleScenario"

@component
export class TakeBoardScenarioIndex extends BaseScriptComponent {
    @scenariosIndex
    static readonly scenarios: ScenarioMetadata[] = [
        {
            id: "takeboard_start_arc",
            typename: TakeBoardStartArcScenario.getTypeName(),
        },
        {
            id: "takeboard_reorder_drag",
            typename: TakeBoardReorderDragScenario.getTypeName(),
        },
        {
            id: "takeboard_status_cycle",
            typename: TakeBoardStatusCycleScenario.getTypeName(),
        },
        {
            id: "takeboard_play_cues",
            typename: TakeBoardPlayCuesScenario.getTypeName(),
        },
        {
            id: "takeboard_place_here",
            typename: TakeBoardPlaceHereScenario.getTypeName(),
        },
    ]
}
