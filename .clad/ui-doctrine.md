# TakeBoard UI shared doctrine

Project: `F:\AI\specs-round3\TakeBoard`
Lens Studio: 5.26.0.26121504
UIKit: 4.0.0 (installed docs)
InteractionKit: 4.0.0 installed; UI modules use UIKit buttons/frames only. Do not import InteractionKit.

Read this file first. Then load `ls-clad:specs-build-ui`. Confirm any extra symbol in the installed UIKit docs listed below — do not substitute remembered API from another revision.

Installed UIKit docs already read for this step (do not re-search Packages/ or Cache/):
- README.md, Docs/cheat-sheet.md
- Docs/layout.md, Docs/lifecycle.md, Docs/components.md, Docs/content-theme.md
- Docs/examples.md, Docs/troubleshooting.md, Docs/api-status.md
- FrameConstants.ts (default margin 2.5 cm), FrameParameters.ts, Colors.ts, ElementContentFactory.ts
- Outlines: Frame, Button, Element, ElementContent, FlexLayout, FlexItem, LayoutItem2D, FlexTypes, RoundedRectangle, CanvasController, SceneUtilities, ThemeService

## Ownership

- Write **only** the one `Assets/Scripts/<ClassName>.ts` file named in your spawn prompt.
- Do not recompile, do not run Preview, do not edit sibling modules, helpers, scene, or non-UI scripts.
- Implement the declared public methods and events **exactly**. Do not rename. Do not add public methods.
- `@input` fields are allowed (icons, optional hosts). Required Texture inputs for package glyphs must **not** use `@allowUndefined` if bootstrap must wire them; if a glyph can fall back to text, `@allowUndefined` is OK and the module must still render a text label.
- Passive view: render pushed state, emit intent. Do not own cut order, playback clock, or status domain state.

## Theme and additive display

- Call `ThemeService.getInstance().setTheme(System3)` before creating themed components.
- Imports: `UIKit.lspkg/Scripts/Themes/ThemeService`, `UIKit.lspkg/Scripts/Themes/System-3.0/System3`.
- Button `setVariant({theme: "System3", shape: "Rectangle", style: "Primary" | "Secondary" | "Ghost" | "Prism" | "PrismGhost"})` **before** `initialize()`.
- Never pass System2 / SnapOS2 / PrimaryNeutral / Special.
- Additive display: black is transparent. Keep text light (`ContentWhite` or near-white). Do not rely on black or very dark content.
- Frame body default is dark gray (`FramePanelBackgroundGray` / #202020) — that is acceptable as a dim plate, but labels, badges, stills, and button faces must stay bright.
- Palette: silver-white text, keep-green OK, fix-orange FIX, pale cyan playing glow.
- Suggested colors (vec4 0–1):
  - TODO / undecided frame: `new vec4(0.92, 0.94, 0.96, 1)`
  - OK / keep: `new vec4(0.35, 0.92, 0.55, 1)`
  - FIX / needs-fix: `new vec4(1.0, 0.55, 0.22, 1)`
  - Playing glow: `new vec4(0.55, 0.92, 1.0, 1)`
  - Light type: `new vec4(0.96, 0.97, 0.98, 1)`

## Imports (UIKit prefix is `UIKit.lspkg/Scripts/`)

```
import {Frame} from "UIKit.lspkg/Scripts/Components/Frame/Frame"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign, FlexAlignSelf} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ContentWhite} from "UIKit.lspkg/Scripts/Themes/System-3.0/Colors"
```

Do not import deprecated BackPlate, RectangleButton, CapsuleButton, RoundButton, or `Components/Layout/*`.

## Lifecycle (must follow)

1. `onAwake`: bind `OnStartEvent`. Cache public setter values into fields even if UI is not built yet.
2. `OnStart`: set theme, create Frame or RoundedRectangle on **this.sceneObject** (the authored host). Keep host scale identity.
3. Frame is self-initializing. Set `autoScaleContent = false`, `allowScaling = false`, `allowTranslation = false`, `showCloseButton = false`, `showFollowButton = false`, `setUseFollow(false)`, `useDepthScaling = false`, `useDepthClamping = false` before/as it initializes. Parent content under `frame.content` **only inside** `frame.onInitialized.add(...)`. Never read `frame.content` synchronously after `createComponent`.
4. Buttons: create → `setVariant` → `size` → `initialize()` → `addContentToElement` → subscribe `onTriggerUp` **synchronously**. Never defer event wiring to UpdateEvent.
5. Public setters may run before content exists. Cache, then `applyCached()` at the end of build.
6. Hide a surface by toggling **one** visual host that carries backing + content. Never disable the script's own SceneObject.

## Layout and depth

- Flex/Grid only for sibling arrangement. Never place siblings by panel half-width math. `localPosition` X/Y only for a floating overlay; otherwise only +Z depth.
- Every Flex child needs a `FlexItem`. Top-level FlexLayout sets `width`/`height` on the layout itself.
- Cross-axis fill: `alignItems = FlexAlign.Stretch`.
- Direction/alignment are enums, never strings.
- Canvas on the screen root: `new CanvasController(this.sceneObject).ensure(panelSize)`.
- Lift the content root under `frame.content` with one absolute local +Z (~0.3 cm). Lift stacked overlays another +Z. Do not stagger +Z per nesting level.
- Create children with `createChildSceneObjectWithParentLayer(name, parent)`. Parent under Frame is `frame.content` (SceneObject), not `contentTransform`.
- Standalone `ElementContent` **must** set explicit `sizeOverride` (cm box) and `textSize` (~28–48). Default sizeOverride clips to one glyph.
- Text color: `useTextColorOverride = true` + `textColorOverride`. No `textColor` property.
- `leadingIconSize` / `trailingIconSize` are live properties on the returned ElementContent, not factory options.
- `RoundedRectangle.size` is `vec2`. No `.color`; use `backgroundColor`.

## Frame outer size (cut cards)

Installed Frame default `margin` is **2.5 cm** (`FrameConstants.appearance.margin`). Plan warned that default Frame margin inflates the card. Neighboring cards need a 2 cm gap, so **outer size must stay 32 × 20 cm**.

On each cut-card Frame:
- `frame.margin = 0.6` (thin editorial rim; do not leave the 2.5 default)
- `frame.padding = vec2.zero()` if padding would grow the outer size
- `frame.innerSize = new vec2(32 - 2 * 0.6, 20 - 2 * 0.6)` → `(30.8, 18.8)`
- After `onInitialized`, read `frame.totalSize`. If it is not ~32×20, correct `innerSize` so `totalSize` is 32×20. Do not scale the host transform.

Play bar authored size is 52 × 12 cm. Keep outer size at that. Buttons inside must still be ≥ 8.5 cm on the pinch axis (height). If 12 cm outer cannot fit an 8.5 cm target plus Frame margin, shrink Frame margin the same way and keep button size ≥ 8.5.

## Events

Scripts subscribe with `.add(...)`. Expose:

```
private readonly statusCycleEvent: Event<void> = new Event<void>()
private _onStatusCycle?: PublicApi<void>
public get onStatusCycle(): PublicApi<void> {
  return this._onStatusCycle ??= this.statusCycleEvent.publicApi()
}
```

Fire with `this.statusCycleEvent.invoke()`. Same pattern for `onPlayPause` and `onPlaceHere`. If `Event` / `PublicApi` fail compile, keep the public getter names and a `.add` surface; step-ui will fix after the joint recompile.

## Icons and stills

Never `requireAsset` at module top level. Never `requireAsset` a path inside the Icons package. Never guess icon paths.

Project files that exist (requireAsset from `Assets/Scripts/` uses `../...`):
- `../Icons/play_arrow.png`
- `../Icons/my_location.png`
- `../Icons/pending.png`
- `../Icons/check.png`
- `../Icons/warning.png`
- Stills: `../GeneratedImages/IntroRooftop.png`, `VerseWindow`, `VerseStreet`, `ChorusClose`, `ChorusWide`, `BridgeRain`, `OutroSkyline`

Package glyphs — declare Texture `@input`s; bootstrap wires UUIDs:
- pause → `@input pauseIcon: Texture` (uuid `ce968c0a-c40b-4944-8551-0db73e069849`)
- chevron_left → `@input chevronLeftIcon: Texture` (uuid `fc48231f-888e-42a8-a0a0-e9db2dc200b3`)
- chevron_right → `@input chevronRightIcon: Texture` (uuid `8c222088-59c2-46e4-ac86-7e4ca9b08168`)

If a package Texture input is unset at runtime, fall back to a text glyph (`II` / `<` / `>`) and keep going.

Stills via `Component.Image`:
- `requireAsset("../Materials/ImageMaterial.mat")` inside a lifecycle method, then `.clone()` per Image.
- Assign `image.mainMaterial = cloned`, `cloned.mainPass.baseTex = texture`.
- `setCut` may load the still by `stillName` from `../GeneratedImages/<stillName>.png`. `setStillTexture` overrides.

## Targets at 1.6 m

Best pinch target at 160 cm is **8.5 cm**. Status button, Play/Pause, and Place here must be ≥ 8.5 cm on the pinchable size (use 8.5–10 cm). Visual can match the collider.

## Module contracts

### TakeBoardCutCardUI — `Assets/Scripts/TakeBoardCutCardUI.ts`

Host roots (authored later): TakeBoardCutCard01..07. One instance per card.

Public methods (exact):
- `setCut(cut: {id: string, sectionLabel: string, timecode: string, memo: string, stillName: string, status: "TODO" | "OK" | "FIX"}): void`
- `setStatus(status: "TODO" | "OK" | "FIX"): void`
- `setPlaying(playing: boolean): void`
- `setAimed(aimed: boolean): void`
- `showStatusButton(status: "TODO" | "OK" | "FIX"): void`
- `hideStatusButton(): void`
- `setStillTexture(texture: Texture): void`

Event: `onStatusCycle: PublicApi<void>` — pinch on the status button emits this. Do **not** cycle status inside the UI; scripts own the cycle and call `setStatus`.

Layout (inner 30.8 × 18.8):
- Flex column, Stretch.
- Header row SpaceBetween: left `sectionLabel` (e.g. INTRO #01), right timecode + status badge (TODO/OK/FIX) with pending/check/warning icon.
- Center: 16:9 still filling remaining width. Prefer a FlexItem with explicit height so the still stays large.
- Footer: one-line memo, light type.
- Status-colored frame: TODO white, OK green, FIX orange. Use Frame visual `setActiveState` / border if available after init; otherwise a thin RoundedRectangle rim whose `borderColor` follows status. Playing: pale cyan glow (`setGlowOpacityFactor` or brighter cyan rim). Do **not** move the card in Z — BoardController owns step-forward.

Status button:
- Hidden until aimed. `setAimed(true)` shows it; `setAimed(false)` hides it. `showStatusButton` / `hideStatusButton` do the same.
- Overlay on the card (floating, +Z), **not** a flex row that steals 8.5 cm from the 20 cm card.
- Size ≥ 8.5 × 8.5 cm. Label is the current status (`TODO` / `OK` / `FIX`).
- Starts hidden.
- InteractionController must not nest this hit target under a card Interactable; keep the Button on its own child SceneObject.

Quiet card: frame color + small badge only. Aimed: status button appears.

Default labels if `setCut` has not run: `INTRO #01`, `0:00–0:12`, `Sunset rooftop wide`, still `IntroRooftop`, status `TODO`.

### TakeBoardPlayBarUI — `Assets/Scripts/TakeBoardPlayBarUI.ts`

Host: TakeBoardPlayBar.

Public: `setPlaying(playing: boolean): void`
Events: `onPlayPause: PublicApi<void>`, `onPlaceHere: PublicApi<void>`

- Frame, light labels, English.
- Horizontal Flex row: Play/Pause (Primary) and Place here (Secondary).
- Play/Pause size ≥ 8.5 cm tall, wide enough for icon + label. Place here same.
- `setPlaying(false)`: label `Play`, icon play_arrow (`../Icons/play_arrow.png`).
- `setPlaying(true)`: label `Pause`, icon from `@input pauseIcon` Texture; text fallback `Pause` if unset.
- Place here: label `Place here`, icon `../Icons/my_location.png`.
- Pinch Play/Pause emits `onPlayPause` only (do not toggle playing internally except reflecting `setPlaying`).
- Pinch Place here emits `onPlaceHere` only (do not move the board).

### TakeBoardCueUI — `Assets/Scripts/TakeBoardCueUI.ts`

Hosts: TakeBoardLeftCue and TakeBoardRightCue (view-relative, start hidden). One class drives both.

Public: `showLeftCue(): void`, `showRightCue(): void`, `hideCue(): void`
Events: none

- `@input @allowUndefined leftCueRoot: SceneObject`
- `@input @allowUndefined rightCueRoot: SceneObject`
- If inputs are unset, find scene objects named `TakeBoardLeftCue` and `TakeBoardRightCue`.
- `container: none` — RoundedRectangle plates, not Frame chrome.
- Left cue: chevron from `@input chevronLeftIcon`; fallback text `<`. Right: `@input chevronRightIcon`; fallback `>`.
- Subtle pale cyan, light type, ~8 × 10 cm.
- Both start hidden. `showLeftCue` shows left and hides right. `showRightCue` shows right and hides left. `hideCue` hides both.
- Never disable the script's own SceneObject; hide a dedicated visual child (or the other cue host if this script is not on it).
- Cue does not decide which card is playing.

## Verification the module agent does NOT run

step-ui recompiles once after all three files exist. Write complete, compiling TypeScript. Fail closed with `console.error` if a required host/component cannot be built.

## After writing

Write `.clad/steps/ui-module/<ClassName>.json` then return `UI_MODULE_RESULT`.
