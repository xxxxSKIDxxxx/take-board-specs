<!-- Installed docs of InteractionKit@4.0.0, collected once for this build by collect-package-docs.ts. Included: README.md, Docs/api-status.md. Example files in this package: 0. -->

<!-- ===== InteractionKit@4.0.0 :: README.md ===== -->

# InteractionKit (IK)

InteractionKit (IK) is a set of tools, components, and assets designed to simplify the development of interactive augmented reality experiences in Lens Studio. IK provides reusable building blocks to help you create engaging AR content more efficiently.

## Usage

These instructions ship with IK and describe the package revision installed in
the project. They are written for both people and coding agents; prefer them
over package APIs remembered by an external skill, and follow the links into
`Docs/` for the topic you need.

### Package identity

- Source package descriptor: `InteractionKit/package.native`
- Installed package descriptor: `InteractionKit.lspkg/package.native`
- Consumer import prefix: `InteractionKit.lspkg/`
- Installed primary prefab: `InteractionKit.lspkg/Prefabs/InteractionKit.prefab`
- Source prefab: `InteractionKit/Prefabs/InteractionKit.prefab`
- UIKit depends on this package for targeting and interaction.

### Version and API status

This README and its linked files describe the installed package revision. Read
[API status](Docs/api-status.md) before using an older IK example. Use the
[Release Notes](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-interaction-kit/release-notes)
for human release history.

### Applicability

Use IK for interactors, targeting, gestures, manipulation, interaction events,
and the scene infrastructure that makes spatial controls interactive. Use
UIKit for themed visual controls, panels, layout, scrolling, text
entry, and dialogs.

Only documented public APIs are supported. Do not import files under
`Core/SpecsInteraction` or runtime-selection helpers used by `HandInteractor`;
those are implementation details and may move between package versions.

### Imports and entry points

- Import public symbols with the exact
  `InteractionKit.lspkg/<documented-module-path>` prefix.
- For standard scene setup, instantiate the
  `InteractionKit` prefab instead of reconstructing its hierarchy.
- Use the linked API reference below to select public modules and exports. Do
  not infer support from a file merely being present in the package.

### Version 4 naming migration

The exported package is `InteractionKit.lspkg`. The API entry point is `IK.ts`:

```ts
import {IK} from "InteractionKit.lspkg/IK"
import type {IKAPI} from "InteractionKit.lspkg/IK"
```

The log provider and component are `IKLogLevelProvider` and
`IKLogLevelConfiguration`; access the provider through `IK.IKLogLevelProvider`.
Update older package imports and symbol names when adopting version 4.
Serialized Inspector field names are unchanged.

Importing the renamed archive alongside an existing package can create a
second copy. Use a package update/migration workflow that preserves authored
components and Inspector values, and verify references before removing an
older package. Changing TypeScript imports alone does not migrate scene assets.

`Core/SpecsInteraction` and LensCore API identifiers retain their runtime names.
The linked online documentation may still use earlier package/API names; use
the source and declarations shipped with this revision for the current names.

### Supported workflows

For Asset Library installs:

1. Add Device Tracking to the main camera and set Tracking Mode to `World`.
2. Set Preview's Device Type Override to `Spectacles`.
3. Add the InteractionKit prefab to the Scene Hierarchy.
4. In Project Settings, enable the Spectacles platform and disable unrelated
   platforms.
5. Build package consumers only after the prefab and camera setup are present;
   visual components can render while remaining non-interactive when IK scene
   infrastructure is missing.

Starter projects may already provide this setup; inspect before adding a second
prefab.

### API reference

Use the [IK API Reference](https://developers.snap.com/lens-studio/api/lens-scripting/variables/Packages_SpectaclesInteractionKit_SIK.SIK.html)
and public TypeScript declarations shipped with this package.

### Examples

Start with the Get Started Guide
and the prefabs and examples shipped with the matching IK release. For visual
controls backed by IK, use the examples in the installed UIKit
README rather than duplicating UIKit lifecycle guidance here.

### Known limitations

- IK scene setup is required for hover and trigger events; missing setup can
  fail silently while visuals continue rendering.
- Required `@input` fields declared without `@allowUndefined` must be wired.
  Leaving one unwired passes the editor's structural checks but throws at Lens
  start when the component initializes (`"... was not provided"`), which can
  take down the whole Lens. Several components in this package declare
  non-optional inputs this way—`HandVisual`, `InteractorLineVisual`,
  `InteractableOutlineFeedback`, and `InteractableSquishFeedback` among them. To
  find the mandatory inputs for any component, read its source and wire every
  `@input` that lacks `@allowUndefined`.
- Preview device override and project platform settings are separate; configure
  both for representative Spectacles behavior.

### Manipulation and targeting behavior

These are version-specific rules for `Interactable` and `InteractableManipulation`
in this package revision. Confirm against the installed component source if a
behavior looks different.

- `Interactable.targetingMode` values are `1` Direct, `2` Indirect, `3`
  Direct/Indirect (the default), `4` Poke, `7` All. The Poke bit is mutually
  exclusive with Direct and Indirect.
- `InteractableManipulation` needs an `Interactable` on the same SceneObject.
  Without one it throws `Error: InteractableManipulation requires an
  interactable to function.` at start and the object will not move. Wire an
  `Interactable` (with a collider) on the same SceneObject as the manipulation.
- `InteractableManipulation` is incompatible with Poke targeting. On attach it
  clears the Poke bit from its host `Interactable.targetingMode` and logs `Poke
  targeting is incompatible with InteractableManipulation...`. A host left on
  Poke-only (`4`) then has no targeting mode and cannot be grabbed; a host on
  All (`7`) keeps only Direct/Indirect. Keep manipulation hosts on
  Direct/Indirect (`3`) and put poke-only controls on a separate `Interactable`
  that carries no manipulation. A scene-wide poke interactor does not change
  this.
- `InteractableManipulation` also forces `Interactable.useFilteredPinch = true`
  on its host. The filter smooths and can delay the transition into the grabbed
  state, so wire targeting and colliders such that a Direct grab still engages
  through the delay, and do not assert an exact manipulation state on the first
  frames of a grab.
- `Interactable.enableInstantDrag` (default `false`) controls when a trigger
  becomes a drag: while `false`, dragging starts only after the interactor's
  drag threshold is crossed; set it `true` to start dragging immediately on
  trigger. A manipulation host that plays hover/trigger feedback but never
  translates under the Preview mouse or a distant ray is usually missing
  `enableInstantDrag = true`. Re-assert it after replacing the host
  `Interactable`.
- An `Interactable` enables and disables its colliders together with itself and
  discovers colliders on its SceneObject (via editor wiring, UIKit Element
  subclasses, or the InteractionManager). Keep one `Interactable` per
  interactive object so a feedback or affordance child carrying its own
  `Interactable` does not steal Direct hits from the intended grab host.

### Verification

1. Confirm exactly one IK prefab is active in the Scene Hierarchy.
2. Confirm the main camera uses World device tracking.
3. Run Preview with the Spectacles device override.
4. Exercise every interactor used by the Lens and verify hover, trigger, drag,
   and release behavior—not just rendering.
5. Resolve TypeScript imports against this installed package revision.

## Documentation and API Reference

- **Getting Started**: Learn how to use IK by following the Get Started Guide.
- **API Reference**: Explore the full API documentation for IK [here](https://developers.snap.com/lens-studio/api/lens-scripting/variables/Packages_SpectaclesInteractionKit_SIK.SIK).

Only documented APIs are supported for Lens scripts. Anything not in the API reference above is
an internal implementation detail; its paths and exported TypeScript symbols may change between
IK versions.

## Release Notes

IK is updated frequently. Stay informed about the latest features and fixes by checking the [Release Notes](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-interaction-kit/release-notes).

## How to Set Up IK in Your Project

### If Using a Starter Project

If you’re starting with one of the provided starter projects, the setup is already configured for you. You can begin building right away.

### If Adding IK from the Asset Library

Follow these steps to configure IK in your project:

1. **Add Device Tracking**: Ensure the main camera in your scene has a Device Tracking component with the tracking mode set to World.
2. **Set Device Type**: In the Preview Panel, set the device type override to Spectacles:
   - Go to the cogwheel in the top-right corner of the Preview Panel.
   - Select Device Type Override > Spectacles.
3. **Add the Prefab**: Drag and drop the InteractionKit prefab into the Scene Hierarchy.
4. **Set Platform to Spectacles**: In Project Settings > Platform Settings, select Spectacles and unselect other platforms.

You’re now ready to start building with IK!

<!-- ===== InteractionKit@4.0.0 :: Docs/api-status.md ===== -->

# InteractionKit API status

[← Agent usage index](../README.md)

## Use when

Check this file before importing an IK symbol from an older project or example.
It describes the package revision that contains it.

## Current

- The `InteractionKit` prefab is the supported standard scene entry.
- Public exports documented by the installed IK API reference and package
  declarations are the supported scripting surface.
- UIKit is the current package for themed visual controls built on
  IK interaction.

## Deprecated

Use the installed package declarations and release notes to identify deprecated
symbols. New agent examples must not introduce an API marked deprecated there.

## Experimental

No additional surface is designated Experimental by this agent index.

## Removed

Removed symbols are not part of this installed package. Use the release notes
for migrations from older package versions.
