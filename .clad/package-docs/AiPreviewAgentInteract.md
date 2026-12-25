<!-- Installed docs of AiPreviewAgentInteract@4.0.0, collected once for this build by collect-package-docs.ts. Included: README.md, Docs/api-status.md, Docs/troubleshooting.md. Other topics: Docs/README.md, Docs/cheat-sheet.md, Docs/components.md, Docs/examples.md. Open one with the ExecuteEditorCode tool (a Lens Studio editor action, not a Node script): path <ls-clad plugin root>/skills/ensure-package-installed/actions/read-package-docs.ts, args { package: "AiPreviewAgentInteract", files: ["<topic>"] }. These docs are not files under Packages/ or Cache/. Example files in this package: 1. -->

<!-- ===== AiPreviewAgentInteract@4.0.0 :: README.md ===== -->

<p align="center">
  <img src="Docs/media/AiPreviewAgentInteract.png" width="250px" alt="AiPreviewAgentInteract"/>
</p>

# AI Preview Agent — Interact

The **hand-interaction half** of the AI Preview Agent system. It lets an external AI agent
*drive* a running Lens in the Lens Studio Preview. The agent synthesizes pinch, poke, hover,
drag and rotate hand actions against SIK `Interactable` objects, so agent-driven verification
can exercise UI and gestures end-to-end, not just observe them.

This package is **SPECS only** (it builds on InteractionKit hand input) and
**depends on `AiPreviewAgentInspect`**: it borrows that package's message broker rather
than creating its own.

> Normally you don't wire this up by hand. The editor-side agent tooling
> (CLAD's preview tools) attaches this
> script, alongside Inspect, to an **"AiPreviewAgent Handler"** object automatically. Import
> it manually only when authoring or debugging the agent pipeline itself.

## How it attaches

`AgentInteractScript` imports `AgentInspectScript` and `MessagePublisher` from the **Inspect**
package. On `onAwake` (editor only) it looks for `AgentInspectScript` on its own SceneObject
and then on each parent, takes Inspect's `publisher` and subscribes the hand commands to it.
Put both scripts on one object, Inspect first, or put Interact on a descendant. If Inspect or
its `publisher` is missing, `onAwake` logs an error and returns.

## Commands it adds

| Command | Action |
|---------|--------|
| `Pinch` | Pinch a target (by `uniqueId`, `name` + `parentName`, or a world position); `hold` keeps it pinched |
| `Hover` | Move the fingertip into a target's hover zone and back out |
| `Poke` | Push the index fingertip into a target (SIK poke trigger) |
| `Drag` | Pinch a target (or free space) and move it to a world position; `releaseMidDrag` throws |
| `Gesture` | Move a hand to an optional position and play a hand pose |
| `Release` | Release what a hand is holding |
| `Rotate` | Rotate a held object by Euler-angle deltas (degrees) over a duration |
| `Wait` | Reply after a delay |

Successes return `CommandSuccess`. Failures return Inspect's `CommandError` with a typed
`reason`: `not_found`, `disabled`, `clipped` (outside a scroll view), `obstructed`,
`interactor_busy` (the hand is holding something, or isn't holding when it must),
`invalid_params` or `internal_error`. Both carry `handState` (`{left, right}`, each
`free` or `holding`).

## Contents

| File | Role |
|------|------|
| `AgentInteractScript.ts` | `@component` entry point: finds Inspect, builds the interaction handler |
| `InteractionHandler.ts` | Validates commands, tracks held objects, replies |
| `AgentMessages.ts` | Interaction command and response types (the wire contract) |
| `interactor/HandInteractor.ts` | Hand puppet that drives SIK's real hand pipeline |
| `interactor/Hand.ts` / `TrackedHandWrapper.ts` | LEAF hand rig + SIK `TrackedHand` overrides |
| `interactor/BaseInteractor.ts` | Shared interactor base (event waits) |
| `interactor/InteractableValidator.ts` | Clipping and obstruction checks before acting |

## Dependencies

The scripts import `AiPreviewAgentInspect` (broker, publisher, shared error and hand-state
types), `InteractionKit` (hands, interactors, `Interactable`) and `Leaf` (hand
rig, logger, frame timers). `package_dependencies.json` also lists UIKit, Motion
and Icons. The bridge scripts do not import them; the demo scaffolding does
(`Example/ExampleCarousel` and `Example/GuideDismissPanel` import UIKit
`RectangleButton`, `Button` and `Frame`).

## Usage

This section ships with the package and describes the exact installed revision. Read it,
then follow the links into `Docs/` for the topic you need. It is written for both people
and coding agents; generic Lens scripting, scene construction and Specs spatial design are out of scope here.

### Package identity

- Package descriptor: `AiPreviewAgentInteract.lspkg/package.native`
- Consumer import prefix: `AiPreviewAgentInteract.lspkg/` (flat layout, e.g.
  `AiPreviewAgentInteract.lspkg/AgentInteractScript`,
  `AiPreviewAgentInteract.lspkg/AgentMessages`)
- Entry point: the `AgentInteractScript` component.
- Demo prefab: `AiPreviewAgentInteract__PLACE_IN_SCENE.prefab`. It is
  self-contained: it carries the `AgentInspectScript` object (Inspect + Interact
  on one object), the guide panel ("Ok, I understood"), the example carousel
  (minimize) and the `AgentInteractDemo` group (a pinch / poke / hover target and
  a drag target with live event counts). Drop it into a Specs scene with a Camera
  and SIK and you get the full demo. The agent tools don't need it.
- Demo scaffolding: `AiPreviewAgentInteract.lspkg/Example/` holds the scripts and
  assets the prefab uses (`ExampleCarousel/`, `GuideDismissPanel/`,
  `InteractDemoTarget/`, `Materials/`, `Meshes/`). `Example/Materials/` holds
  `PinchTarget.mat` and `DragTarget.mat` (both on `pbr.graphShader` with the `Base.png`,
  `Normal.png` and `MaterialParams.png` textures); `Example/Meshes/Box.mesh` is the targets' mesh.
  They are not part of the hand-action bridge; see [components](Docs/components.md#demo-scaffolding-example).
- Required companions (`package_dependencies.json`): AiPreviewAgentInspect,
  InteractionKit, Leaf (plus UIKit, Motion and Icons for the demo).

### Version and API status

[API status](Docs/api-status.md) lists the current commands, their defaults, the
internal classes, and known limits of this revision.

### Applicability

Use this package only to let editor-side agent tools drive SIK hands in the Preview of a
SPECS project. Use `AiPreviewAgentInspect` alone for scene queries and captures (it also
works for Snapchat lenses). Neither one is a runtime input API: both do nothing on device,
so never build Lens logic on them or ship them in an experience.

### Package Docs (ship in `Docs/`)

- [cheat sheet](Docs/cheat-sheet.md) - load-bearing rules; read first
- [components](Docs/components.md) - `AgentInteractScript`, every command with its fields and defaults, responses
- [API status](Docs/api-status.md) - Current / Internal / Limitations for this revision
- [examples](Docs/examples.md) - manual install, typed command payloads, a target that reacts
- [troubleshooting](Docs/troubleshooting.md) - timeouts, error reasons, hover-pokes, missing replies

### Verification

1. The project compiles with no errors, and the snippets compile without `as any`.
2. In the Preview, a `Pinch` on an `Interactable` by `name` returns `CommandSuccess` with
   `resolvedUniqueId`, and the target's `onTriggerStart` fires once.
3. `Drag` with `hold: true`, then `Rotate`, then `Release` moves and turns an object that has
   `InteractableManipulation`; `handState` goes `holding` → `free`.
4. `Release` on a free hand returns `interactor_busy`; `Pinch` on an unknown name returns
   `not_found` listing the available interactables.
5. Only one `AgentInteractScript` exists in the scene (no `Duplicate subscribe()` warning).

## Manual usage (advanced)

Add `AgentInspectScript` to a SceneObject first, then add `AgentInteractScript` to the
**same object** (below it) or to a descendant. Neither has inputs. Run the Preview: Interact
handles the commands above over the Preview `postMessage` channel. Keep a single pair per
scene and delete it before you publish (see [examples](Docs/examples.md#manual-install)).

## Built with 👽 by the SPECS team

<!-- ===== AiPreviewAgentInteract@4.0.0 :: Docs/api-status.md ===== -->

# AiPreviewAgentInteract API status

[← Agent usage index](../README.md)

## Use when

Read when you check whether a command, field or class is supported in this revision
(the version is in `package.native`), or what its known limits are.

## Current

| API | Where | Notes |
|---|---|---|
| `AgentInteractScript` component | `AgentInteractScript.ts` | Entry point; no inputs or public members. Editor only. |
| `Pinch`, `Hover`, `Poke`, `Drag`, `Gesture`, `Release`, `Rotate`, `Wait` | `AgentMessages.ts` | Fields and defaults in [components](components.md#commands-aipreviewagentinteractlspkgagentmessages). |
| `InteractionCommand` / `InteractionResponse` unions | `AgentMessages.ts` | Sent on Inspect's publisher, next to Inspect's own commands. |
| `CommandSuccessResponse` | `AgentMessages.ts` | `handState?: HandState` is optional in the type, but every reply the handler sends sets it. |
| `name` / `parentName` targeting | `AgentMessages.ts` | Alternative to `uniqueId` for objects whose ids change. |
| `releaseMidDrag` | `DragCommand` | Throw: release at 80 % of the path. |
| Available names on `not_found` | `InteractionHandler.ts` | Up to 40 names, then `(+N more)`. |

## Internal (no stable API)

`InteractionHandler`, `AiHandInteractor` (`interactor/HandInteractor.ts`), `AiBaseInteractor`,
`Hand` (extends Leaf's `Hand`), `TrackedHandWrapper`, `requestHandRig` and
`validateInteractable` (with its exported `ValidationReason` / `ValidationResult` types). Their names and signatures can change between revisions. They also
reach into SIK internals (`TrackedHand.keypoints`, `pinchDetector`, `_enabled`), so they are
tied to the InteractionKit revision listed in `package_dependencies.json`.

## Limitations of this revision

- **Session-wide hand overrides.** The first command for a hand makes its SIK `TrackedHand`
  report tracked and enabled, hides its hand mesh, and makes the SIK `HandInteractor` report
  active. That lasts until the Lens resets.
- **Hover on poke-enabled targets also pokes them.** The fingertip is aimed at the target's
  center (see [troubleshooting](troubleshooting.md#hover-also-triggers)).
- **Poke waits for start only.** `Poke` doesn't wait for `onTriggerEnd`; it retracts and
  replies after the 250 ms settle.
- **Approach direction is the target's `forward`.** Pinch, Hover and Poke stage the fingertip
  4 cm along `transform.forward`. A target whose front face points away from `forward` is
  approached from behind.
- **Free-space actions are not validated.** `worldPosition` Pinch / Hover / Poke / Drag skip
  the clipping and obstruction checks and don't wait for SIK events.
- **`unreachable` is never returned**, although Inspect's union declares it.

## Deprecated / Removed / Experimental

None in this revision.

<!-- ===== AiPreviewAgentInteract@4.0.0 :: Docs/troubleshooting.md ===== -->

# AiPreviewAgentInteract troubleshooting

[← Agent usage index](../README.md)

## Use when

Read when a hand command times out, returns an error you didn't expect, fires the wrong
event, or gets no reply at all.

## No reply or `unknown_command`

- **`unknown_command` for Pinch / Drag / …** Inspect answered, but no `AgentInteractScript`
  subscribed. Check that it exists, is enabled, and sits on the Inspect object (below it)
  or on a descendant. Look for `AgentInspectScript not found on this SceneObject or any
  ancestor` in the log.
- **No reply at all.** The Preview is paused ("Paused by Creator"), stuck after many resets,
  or failed to compile. Without Inspect even `unknown_command` never comes back. Resume or
  refresh the Preview, then send `Wait` with `durationMs: 0`.
- **A reply for a command you thought had failed.** A command can still run after the caller
  timed out. Query the scene before resending anything that moves or toggles objects.

## `internal_error: Timed out waiting for …`

Every targeted action waits up to 5 s for a SIK event. The message names the event and the
object SIK targeted instead (`SIK target at failure: "<name>"`). `handState` stays `free`.
After a Pinch timeout the puppet is also reset (pinch cancelled, hand hidden); after a Poke
or Hover timeout it is not retracted, so the next command starts from where it stopped.

| Message | Likely cause | Fix |
|---|---|---|
| `onTriggerStart … (poke)` | Target doesn't accept Poke | See [Poke times out](#poke-times-out). |
| `onTriggerStart` with another object as SIK target | A neighbour or a front collider caught the fingertip | Move the targets apart, or check for `obstructed` blockers in front. |
| `onHoverEnter` / `onHoverExit` | The fingertip never crossed the hover zone (very large or very thin collider) | Use Pinch, or adjust the collider. |
| `SIK right HandInteractor not yet registered …` / `hand rig not loaded yet` | SIK prefab missing, or the rig never loaded within 120 frames | Add the SIK prefab, keep `HandVisuals` in it, refresh the Preview. |

The first pinch right after a Preview reset can time out once while SIK settles. Retry it
once before you investigate.

## Poke times out

SIK's `Interactable.targetingMode` defaults to Direct/Indirect (3), which ignores the poke
trigger. A Poke on such a target ends with `internal_error` after 5 s. Found in this
package's demo, 2026-10-01: the same cube answered Pinch at once. Use Pinch, or set the
target's Targeting Mode to Poke (4) or All (7). The UIKit button of the demo's guide
answered Poke without changes.

## Hover also triggers

`Hover` aims the index fingertip at the target's center. On a target that accepts Poke, the
fingertip passes the front face and SIK fires `onTriggerStart` (and the drag events that
follow) as well as `onHoverEnter`. Seen in this package's demo: each Hover raised the
trigger count by one. To check hover-only behavior, use a target without Poke targeting, or
`Hover` at a `worldPosition` just in front of the target.

## Error replies

| `reason` | Cause | Fix |
|---|---|---|
| `not_found` | No Interactable with that `uniqueId` / `name`. | The message lists the available names; uniqueIds change on every Preview reset. |
| `disabled` | The Interactable (or its object) is disabled. | Enable it, or step the UI to the state where it is active. |
| `clipped` | Outside a scroll view's visible area. | Scroll first (Drag the scroll view), then retry. |
| `obstructed` | Another collider is between the camera and the target. | Close or move the blocker; the message names it. |
| `interactor_busy` | The hand's held state doesn't allow the action. | Read `handState`; Release, or use the other hand. |
| `invalid_params` | Missing target, non-finite vector, unknown gesture, Wait > 60000 ms. | Fix the payload. |

## Hand state looks wrong

- **SIK hand input stays overridden.** Once a hand has been driven, SIK keeps reporting it
  as tracked, and its mesh stays hidden, until the Lens resets. Refresh the Preview to
  get normal hand input back.
- **The agent's hand is invisible.** By design: the puppet hides SIK's hand mesh. Judge
  actions by their effect (events, moved objects), not by a visible hand.

## On device

The component does nothing on device (`isEditor()` gate). That is by design.
