---
status: approved
---

# Design brief: Take Board

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
The creator is making an MV for their own AI original song. They play the song, stand up, and walk the room while cut cards for INTRO → verse → CHORUS → OUTRO sit in a fixed arc in front of them. They turn their head or step sideways to survey the whole song, then pinch a card to reorder it or mark it keep / needs-fix.

## Why it belongs on glasses
- Uses: draws in the world; leaves your body free
- Why it's better than the phone or laptop version: instead of sitting at a PC and scrolling a timeline, the creator walks the room and sees the song's flow and tempo with their body. Cards stay in the space around them, so they can grab and reorder a cut the moment an idea hits, without switching windows.

## Product or overlay
- Type: product: the virtual cut-card gallery is the experience
- What the real version would sense: nothing
- Stand-in for the preview: none needed for recognition. The Lens uses prepared sample MV structure data, still mood visuals on each card, and a preset timeline. No real video files.

## Where things live
- Where the user is looking during the main task: walking the room and turning their head, looking naturally ahead at about eye height, 1.5–1.8 m away
- Cut cards: world-fixed, not face-following. A compact arc in front of the user, left to right INTRO → verse → CHORUS → OUTRO. About 1.6 m ahead at start. Each card is landscape A4-ish, 32 cm wide × 20 cm tall, 16:9. Facing forward, 3–4 cards sit cleanly in view; the rest appear when the user turns or steps sideways. 6–8 cards total.
- Card face (labels in English): top-left section name and cut number (e.g. INTRO #01, CHORUS #05); top-right timecode (e.g. 0:15–0:30) and a small status badge (TODO / OK / FIX); center a large 16:9 mood visual; bottom a one-line cut memo (e.g. Sunset rooftop wide, Chorus drop close-up). Frame color shows status: white = undecided, green = keep, orange = needs-fix. The currently playing card steps slightly forward and its frame glows.
- Status button: on the aimed card only, large enough to pinch (default: a clear button on the card, not a tiny icon)
- Play bar: below the board, with Play / Pause and one "Place here" button beside it
- Out-of-view cue: a subtle left or right marker when the currently playing card is outside the view

## Hands and input
- Reorder: pinch and drag a card left or right, then release; the cut order swaps and the other cards snap back onto the arc
- Status: short pinch (tap) on the aimed card's status button cycles TODO (white) → OK / keep (green) → FIX / needs-fix (orange)
- Playback: pinch Play / Pause on the bar below the board
- Re-place: pinch "Place here" to put the whole board about 1.6 m in front of the current view
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: none

## When things show
- Cut cards and play bar: appear as soon as the Lens starts, about 1.6 m ahead in an arc, and stay fixed in the room
- Status button: normally only the frame color and small badge show; aiming at a card makes the button stand out and become pinchable; looking away returns the card to the quiet state
- Playing-card highlight: the current card steps forward and glows while the preset timeline advances
- Out-of-view cue: appears only while the currently playing card is outside the view, showing left or right; hides as soon as that card is in view
- If something needs attention out of view: a subtle left/right light or marker for the currently playing card

## Done criteria
Each one can be checked in Lens Studio's preview.
1. On start, 6–8 MV cut cards (INTRO through OUTRO) sit fixed in a gentle arc about 1.6 m ahead, do not follow the face, and 3–4 cards read clearly in the forward view.
2. Pinch-dragging a card left or right and releasing swaps the order, and the other cards realign cleanly on the arc.
3. Only the aimed card shows a clear status button; each pinch cycles TODO (white) → OK (green) → FIX (orange), and the frame color and badge update.
4. Pinching Play makes the matching card step forward and glow as the timeline advances; when that card is out of view, a left or right marker appears, and it disappears when the card is back in view.
5. After moving the viewpoint, pinching "Place here" puts the whole board cleanly about 1.6 m in front of the current view.

## Out of scope
- Loading or playing real video files (MP4 and similar), and linking to external editing software. Card centers are still mood visuals; playback is a preset timeline only.
- Editing memos in AR by typing or voice. The Lens uses prepared sample MV structure data.
- Saving or exporting data outside the Lens, and sharing with other people.
- Live-action floor standing marks and camera-framing guides.

## Risks and open questions
- Cards sit at about eye height, 1.5–1.8 m ahead. Comfort over a long session is unproven without glasses.
- Exact card count in the 6–8 range, the sample song, and the full sample card list were not chosen; the build should use a short prepared sample that covers INTRO through OUTRO (default).
- Status-button size on the card was not given a number (default: large enough to pinch from 1.6 m).

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
