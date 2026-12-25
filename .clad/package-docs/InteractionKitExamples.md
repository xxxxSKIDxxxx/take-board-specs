<!-- Installed docs of InteractionKitExamples@4.0.0, collected once for this build by collect-package-docs.ts. Included: README.md, Docs/cheat-sheet.md. Other topics: Docs/README.md, Docs/api-status.md, Docs/components.md, Docs/examples.md, Docs/guide.md, Docs/troubleshooting.md. Open one with the ExecuteEditorCode tool (a Lens Studio editor action, not a Node script): path <ls-clad plugin root>/skills/ensure-package-installed/actions/read-package-docs.ts, args { package: "InteractionKitExamples", files: ["<topic>"] }. These docs are not files under Packages/ or Cache/. Example files in this package: 46. -->

<!-- ===== InteractionKitExamples@4.0.0 :: README.md ===== -->

<p align="center">
  <img src="Docs/media/InteractionKitExamples.png" width="250px" alt="InteractionKitExamples"/>
</p>

# InteractionKitExamples

InteractionKitExamples is an **example package** for **InteractionKit** and **UIKit**. It ships ready-made scenes and prefabs that demonstrate interaction patterns, UI layouts and scroll views, led by an **Interaction Showcase** you can study or drop into a Specs project. Requires Lens Studio 5.25+.

## Features

- **Examples prefab**: main entry point **`InteractionKitExamples__PLACE_IN_SCENE.prefab`**. Drag it into the scene hierarchy to instantiate the sample bundle.
- **Interaction Showcase** (the default example): four hands-on showcases under **`Showcase/`**, authored in the hierarchy and wired with `@input`. Grab and throw a jellyfish (direct pinch), drag a chain of crystals from afar (indirect pinch), poke a crystal to shrink it (poke) and pinch a crystal to spin it (pinch with hover). A far panel switches showcases and tunes each one with UIKit sliders, switches and buttons; a near panel, opened and closed with the far panel's **Color panel** button, tints the scene.
- **UI examples**: UIKit-driven example scripts under **`Scripts/UI/`** (menus, grids, carousel, modal, card deck, chat, sliders, toggles, scroll windows). Video playback now lives in the **VideoPlayer** package.
- **Interaction examples**: InteractionKit `Interactable` / `InteractableManipulation` patterns under **`Scripts/Interaction/`**.

The layout overview, script highlights and customization notes are in the
[guide](Docs/guide.md).

## Usage

This section ships with the package and describes what it contains.
Read it, then follow the links into `Docs/` for the topic you need. It is
written for both people and coding agents; generic Lens scripting, scene
construction, and Specs spatial design are out of scope here.

### Package identity

- Package descriptor: `InteractionKitExamples.lspkg/package.native`
- Consumer import prefixes: `InteractionKitExamples.lspkg/Scripts/` (UI,
  Interaction, Utils, GuideDismissPanel) and
  `InteractionKitExamples.lspkg/Showcase/Scripts/` (Interaction Showcase).
  There is no barrel module. See [components](Docs/components.md) for every path.
- Prefab entry point: `InteractionKitExamples__PLACE_IN_SCENE.prefab`. It is the whole
  demo: a `Guide` panel (closed with "Ok, I understood"), an `ExampleCarousel`
  panel (Previous / Next / minimize) and three example groups,
  `[EXAMPLES] Showcase`, `[EXAMPLES] UI` and `[EXAMPLES] Interaction`.
  The Showcase is shown first; the carousel steps through the 15 examples one
  at a time. Drop the prefab into a Specs scene that has a Camera (with Device
  Tracking) and the InteractionKit prefab; nothing else is needed.
- Demo scaffolding: `InteractionKitExamples.lspkg/Example/` holds the
  `ExampleCarousel` and `GuideDismissPanel` scripts the prefab's guide and
  carousel use. They are not part of the examples you copy; see
  [components](Docs/components.md#demo-scaffolding-example).
- Required companion packages (`package_dependencies.json`):
  `InteractionKit`, `UIKit`, `Utilities` and
  `SnapDecorators` (all imported by the scripts), plus `Motion` and `Icons`
  (UIKit companions). The scene also needs the InteractionKit prefab.

### API status

Read [API status](Docs/api-status.md) before you copy an example. Many
`Scripts/UI/` examples still use UIKit surfaces that UIKit marks Deprecated
(`RectangleButton`, `RoundButton`, `BackPlate`), and several helpers write private
UIKit fields through `as any`. The API status file lists, per script, which
patterns are safe to copy.

### Applicability

Use this package to learn from, or drop in, working InteractionKit + UIKit
compositions: the Interaction Showcase (direct, indirect, poke and pinch
interaction with UIKit panels authored in the hierarchy), tabbed menus, grids, carousels, a modal, a card deck, a chat
list, manipulation feedback and pinch / hand-distance driven transforms. It is
not a component library. For production UI use UIKit directly, and
for interaction infrastructure use InteractionKit directly. Both packages' own READMEs are
the API authority. The examples are reference implementations you copy and trim.

### Package Docs (ship in `Docs/`)

Lens Studio auto-extracts these files into the project's install Cache on
import, so an agent can read them there. Treat only the members documented
here as supported API; never guess an import path.

- [cheat sheet](Docs/cheat-sheet.md) - load-bearing rules; read first
- [components](Docs/components.md) - every script: import path, inputs, defaults, public methods
- [API status](Docs/api-status.md) - Current / Deprecated / Experimental / Removed / Internal, per script
- [minimal examples](Docs/examples.md) - prefab path and compiling snippets
- [guide](Docs/guide.md) - layout overview, prefab map, Interaction Showcase walkthrough, customization
- [troubleshooting](Docs/troubleshooting.md) - package-specific symptoms and fixes (from the QA pass)

### Verification

1. Compile with no TypeScript errors. Code you copy from these examples must not
   add new `as any` private-field writes; use the UIKit public API from UIKit's
   installed docs.
2. Place `InteractionKitExamples__PLACE_IN_SCENE.prefab` (with the InteractionKit prefab), close the
   guide, try each showcase from the Showcase's far panel, then step through the
   examples with the carousel. Check in Preview that
   each panel sits in front of the camera, not about 6 m away and not hidden
   behind another panel.
3. Exercise the events the example relies on: button taps, toggle-group
   selection, slider value, switch, grab and release.
4. For `InteractionModesManager`, toggle one mode and confirm the status text
   and cube transform change. In the editor this uses mock hands, on device real
   InteractionKit hands.

## Built with 👽 by the SPECS team

<!-- ===== InteractionKitExamples@4.0.0 :: Docs/cheat-sheet.md ===== -->

# InteractionKitExamples cheat sheet (load-bearing rules)

[← Agent usage index](../README.md)

## Use when

Read this **first**, and again right before you copy an example into a Lens.
Each rule points to the detail.

## The rules

1. **Two import roots, no barrel.** Scripts live under
   `InteractionKitExamples.lspkg/Scripts/<UI|Interaction|Utils|GuideDismissPanel>/`
   and `InteractionKitExamples.lspkg/Showcase/Scripts/`. Neither
   `InteractionKitExamples.lspkg/<Name>` nor `.../Showcase/<Name>`
   resolves. → [components](components.md)
2. **Copy patterns, not deprecated surfaces.** Many `Scripts/UI/` examples use
   UIKit's Deprecated `RectangleButton` / `RoundButton` / `BackPlate` and write
   the private fields that have no public pre-initialize equivalent
   (`_styleSystem3`, `_shapeSystem3`, `_toggleable`, Frame `_innerSize`…)
   through `as any`. Size, render order, ScrollWindow config and toggle-group
   options already use the public setters. In new code use UIKit's Current public API
   (`Button` + `setVariant`, `Frame`, `RoundedRectangle`), as documented in
   UIKit's installed `Docs/`. → [api-status](api-status.md)
3. **Load ThemeService before any UIKit visual.** Every UIKit-importing file here
   except the two `GuideDismissPanel.ts` copies (`Scripts/` and `Example/`) and
   `Example/ExampleCarousel/ExampleCarousel.ts` starts with
   `import "UIKit.lspkg/Scripts/Themes/ThemeService"` to avoid a
   circular-import init crash. Keep it as the **first** import in code
   you derive from them. → [troubleshooting](troubleshooting.md)
4. **Build and subscribe on `OnStartEvent`, not in `onAwake`.** Every code-first
   example (`Example*Layout`, `ExampleGridSimple`, …) creates its UI in OnStart,
   and every Showcase script subscribes to its InteractionKit / UIKit events
   there, after InteractionKit and UIKit have awoken. Feed data (`items`, `row1Items`,
   `deckCards`, …) in `onAwake` or the Inspector *before* that. → [components](components.md)
5. **`positionX/Y/Z` inputs are local to the host.** The panels are placed with
   `setLocalPosition` relative to the script's SceneObject (default
   `positionZ = -110`). Put the host where you want the panel, under a parent that
   is at the origin or follows the camera. → [troubleshooting](troubleshooting.md)
6. **`requireAsset` paths must be static literals.** A templated path compiles,
   then fails at runtime with "Cannot find asset". List every asset path
   explicitly. → [troubleshooting](troubleshooting.md)
7. **Grid button indices are 1-based.** `ExampleGrid` and `ExampleGridSimple`
   `getButton(index)` / `setButtonCallback(index, cb)` / `updateButton*` treat
   index `1` as the first button; `setButtonCallback` *adds* a listener. → [components](components.md)
8. **Test modes are on by default.** `testMode = true` fills grids, carousels,
   menus, decks and chats with mock content and drives `InteractionModesManager`
   with mock hands (editor only). Turn it off or supply your own data before
   OnStart. → [components](components.md)
9. **The Showcase stays where it is authored.** It is listed in the carousel's
   `fixedExamples`, so its near-field objects stay within arm's reach for poke
   and direct pinch. Its far panel switches showcases; keep `ShowcaseSelector`
   below `FarPanelPlacement` in the hierarchy. → [guide](guide.md#interaction-showcase-walkthrough)
10. **One example group at a time.** The prefab's `UIController` (`[EXAMPLES] UI`,
   `[EXAMPLES] Interaction`) enables one child at a time. Overlapping panels block
   each other's interaction planes. → [troubleshooting](troubleshooting.md)

## Verify

Compile clean, then in Preview look for the panel in front of the camera (not
about 6 m away), legible text, and taps or grabs that actually fire (check the
example's `print` / log output). → [troubleshooting](troubleshooting.md)
