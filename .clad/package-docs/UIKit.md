<!-- Installed docs of UIKit@4.0.0, collected once for this build by collect-package-docs.ts. Included: README.md, Docs/cheat-sheet.md. Other topics: Docs/api-status.md, Docs/components.md, Docs/content-theme.md, Docs/examples.md, Docs/layout.md, Docs/lifecycle.md, Docs/troubleshooting.md. Open one with the ExecuteEditorCode tool (a Lens Studio editor action, not a Node script): path <ls-clad plugin root>/skills/ensure-package-installed/actions/read-package-docs.ts, args { package: "UIKit", files: ["<topic>"] }. These docs are not files under Packages/ or Cache/. Example files in this package: 6. -->

<!-- ===== UIKit@4.0.0 :: README.md ===== -->

# UIKit

UIKit is a package of components, utilities, and assets for building
interactive spatial interfaces in Lens Studio. It depends on
InteractionKit (IK) for targeting and interaction.

## Documentation and API reference

- [Get Started Guide](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-ui-kit/get-started)
- [Release Notes](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-ui-kit/release-notes)

## Usage

This section ships with the package and describes the exact installed revision.
Read it, then follow the links into `Docs/` for the topic you need. It is
written for both people and coding agents; generic Lens scripting, scene
construction, and spatial design live in the CLAD skills, not here.

### Package identity

- Package descriptor: `UIKit/package.native`
- Consumer import prefix: `UIKit.lspkg/Scripts/` — unlike IK, UIKit
  modules live under `Scripts/`, so `UIKit.lspkg/<module>` without it
  does not resolve. See [components](Docs/components.md) for the exact paths.
- Required companion packages: `InteractionKit`, `Icons`, and
  `Motion`

### Version and API status

This README and `Docs/` ship in the package archive and describe that exact
installed revision. Read [API status](Docs/api-status.md) before using an
older example. It identifies Current, Deprecated, Experimental, Removed, and
Internal surfaces. Human release history is in the
[Release Notes](https://developers.snap.com/spectacles/spectacles-frameworks/spectacles-ui-kit/release-notes).

### Applicability

Use UIKit for visual controls, panels, text entry, layout, scrolling,
dialogs, and themed spatial UI. Use IK directly for interaction infrastructure,
interactors, manipulation, and non-visual interaction behavior.

### Package Docs (ship in `Docs/`)

The documents below ship inside the package. Lens Studio installs packages
**packed**, but on import it auto-extracts the package files into the project's
install Cache, so an agent can read these `Docs/` there without a manual unpack
(or read them from the package source). This README is additionally readable
before import via `ListInstalledPackagesTool`, which is why it serves as the
index. Treat only documented public members as supported API: never guess an
import path or reach into a private/protected field. Application architecture and
full screen composition come from the calling CLAD workflow, not these docs.

- [cheat sheet](Docs/cheat-sheet.md) - load-bearing invariants; read first, re-read before building
- [components](Docs/components.md) - public modules, import paths, and events
- [lifecycle](Docs/lifecycle.md) - create / configure / initialize contracts
- [layout](Docs/layout.md) - Flex/Grid, Frame, ScrollWindow, VirtualizedLayout
- [content and theme](Docs/content-theme.md) - ElementContent, theme, typography, icons, colors
- [API status](Docs/api-status.md) - Current / Deprecated / Experimental / Removed / Internal; check before reusing an older example
- [minimal examples](Docs/examples.md) - package lifecycle and imports only
- [troubleshooting](Docs/troubleshooting.md) - package-specific symptoms and fixes; read before adding a workaround

### Verification

1. Compile the Lens and resolve every TypeScript error without `as any` or
   private-field access.
2. Run Preview with the IK prerequisite from its installed README.
3. Exercise every UIKit event and state transition used by the screen.
4. Confirm generated content and layout after initialization; compile success
   alone is insufficient.

<!-- ===== UIKit@4.0.0 :: Docs/cheat-sheet.md ===== -->

# UIKit cheat sheet (load-bearing invariants)

[← Agent usage index](../README.md)

## Use when

Read this **first**, and re-read it right before building. It is a terse index of
the rules that most often break a generated lens, with a pointer to the full
detail. It is intentionally small so it stays resident in context even when the
larger docs are compacted away — but it is a pointer, not a substitute: read the
linked section for the how.

## The rules

1. **Layout = Flex/Grid, never absolute.** `FlexLayout`/`GridLayout` + a `FlexItem`
   per child; `justifyContent`/`alignItems`/`alignSelf`/`gap`. Never set an
   element's X/Y `localPosition` from panel half-width/height. `localPosition` is
   for a small **+Z depth offset only**. → [layout](layout.md), [examples](examples.md)
2. **Depth-separate stacked surfaces, by construction.** >1 stacked visual on the
   same plane → Canvas on the screen root **+** a single absolute `+Z` on the node
   that begins each stacked layer (only where surfaces are coplanar). Flex/Grid
   preserve Z, so set it once — do not stagger a `+Z` per nesting level. (Coplanar
   transparent surfaces screen-door z-fight into a checkerboard; invisible to every
   gate and to a no-preview session.) → [layout](layout.md)
3. **`initialize()` auto-runs in `OnStart`; call it explicitly to build now.** Element
   widgets and Visuals (`RoundedRectangle`) auto-initialize during `OnStart`; call
   `initialize()` yourself only to access generated internals (Interactable, mesh)
   synchronously the same frame. Visuals retain `.size`/`.cornerRadius`/`.backgroundColor`
   set before init. Wire the widget's own event synchronously after `initialize()`,
   never from a deferred `UpdateEvent`. →
   [lifecycle](lifecycle.md)
4. **Text size is a font number, not cm.** `ElementContent.textSize` ~28-48 (default 48);
   single or low-double digits render microscopic. Standalone labels need an explicit
   `sizeOverride`. (Raw `Component.Text.size` is the same font-scale family but is engine
   API: see the Lens API skill / `StudioLib.d.ts`.) → [content-theme](content-theme.md)
5. **Cross-axis fill needs `alignItems: Stretch`** or the child collapses to
   `worldScale 0` (invisible). Re-`refreshChildren()` after adding rows; append to a
   scroll list per-item or rows pile at the origin. → [layout](layout.md)
5b. **A `TopLeft` ScrollWindow's content column MUST set `horizontalAlignment: Left`
   + `verticalAlignment: Top`** (column `width` = `windowSize.x`). Otherwise Flex
   centers the column on the top-left corner (x = −width/2) and every row is clipped
   on the left / shoved off-panel — a very common feed/list bug. → [layout](layout.md)
6. **Hide a panel by toggling ONE host** carrying both backing and content — not an
   inner container (leaves the backing plate veiling what's behind). → [lifecycle](lifecycle.md)
7. **Author hosts in the scene; discover peers typed.** Panel/host SceneObjects in
   `Scene.scene`; `obj.getComponent(MyScript.getTypeName())` in `OnStartEvent`, never
   duck-typed `getComponents("Component.ScriptComponent")`. → CLAD skills.
8. **Icons: `/icon-selector` path or a text glyph only.** Never a hand-typed
   `requireAsset` path; never `requireAsset` at module top level. → [content-theme](content-theme.md)
9. **Frame is self-initializing (async `onInitialized`)** — set `innerSize`/read
   generated internals there, not synchronously after `createComponent`; keep host
   transforms at identity scale. → [layout](layout.md), [lifecycle](lifecycle.md)

## Verify (a compile-clean lens can still be broken)

Look at a captured frame for: a dithered **checkerboard** (z-fight), collapsed/empty
content (`worldScale 0`), microscopic or one-glyph text, buttons that render but do
nothing. Depth separation and legible text must hold **whether or not** you can
preview — they are invisible to the type-check and render gates. → [troubleshooting](troubleshooting.md)
