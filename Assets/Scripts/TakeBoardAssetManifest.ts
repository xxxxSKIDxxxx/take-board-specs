/**
 * TakeBoardAssetManifest — still paths Assets/GeneratedImages/<Name>.png, SFX paths,
 * icon names, and authored root names.
 *
 * @inputs none (constants only)
 * Must not: load or play media. requireAsset callers must use the string literals below.
 */

export const STILL_CUT_01 = "../FlyHighCuts/cut_01_intro.png";
export const STILL_CUT_02 = "../FlyHighCuts/cut_02_verse1.png";
export const STILL_CUT_03 = "../FlyHighCuts/cut_04_prechorus.png";
export const STILL_CUT_04 = "../FlyHighCuts/cut_05_chorus1.png";
export const STILL_CUT_05 = "../FlyHighCuts/cut_03_verse2.png";
export const STILL_CUT_06 = "../FlyHighCuts/cut_06_chorus2.png";
export const STILL_CUT_07 = "../FlyHighCuts/cut_07_outro.png";

export const VIDEO_CUT_01 = "../FlyHighCuts/cut_01_intro.mp4";
export const VIDEO_CUT_02 = "../FlyHighCuts/cut_02_verse1.mp4";
export const VIDEO_CUT_03 = "../FlyHighCuts/cut_04_prechorus.mp4";
export const VIDEO_CUT_04 = "../FlyHighCuts/cut_05_chorus1.mp4";
export const VIDEO_CUT_05 = "../FlyHighCuts/cut_03_verse2.mp4";
export const VIDEO_CUT_06 = "../FlyHighCuts/cut_06_chorus2.mp4";
export const VIDEO_CUT_07 = "../FlyHighCuts/cut_07_outro.mp4";

export const AUDIO_CUT_01 = "../FlyHighCuts/cut_01_intro.mp3";
export const AUDIO_CUT_02 = "../FlyHighCuts/cut_02_verse1.mp3";
export const AUDIO_CUT_03 = "../FlyHighCuts/cut_04_prechorus.mp3";
export const AUDIO_CUT_04 = "../FlyHighCuts/cut_05_chorus1.mp3";
export const AUDIO_CUT_05 = "../FlyHighCuts/cut_03_verse2.mp3";
export const AUDIO_CUT_06 = "../FlyHighCuts/cut_06_chorus2.mp3";
export const AUDIO_CUT_07 = "../FlyHighCuts/cut_07_outro.mp3";

export const SFX_BUTTON_CLICK = "../GeneratedSFX/ButtonClick.wav";
export const SFX_STATUS_CYCLE = "../GeneratedSFX/StatusCycle.wav";
export const SFX_CARD_SNAP = "../GeneratedSFX/CardSnap.wav";
export const SFX_CUT_TRANSITION = "../GeneratedSFX/CutTransition.wav";

export const ICON_PLAY_ARROW = "play_arrow.png";
export const ICON_PAUSE = "pause";
export const ICON_MY_LOCATION = "my_location.png";
export const ICON_CHEVRON_LEFT = "chevron_left";
export const ICON_CHEVRON_RIGHT = "chevron_right";
export const ICON_PENDING = "pending.png";
export const ICON_CHECK = "check.png";
export const ICON_WARNING = "warning.png";

export const ROOT_TAKE_BOARD = "TakeBoardRoot";
export const ROOT_MAIN = "TakeBoardMain";
export const ROOT_PLAY_BAR = "TakeBoardPlayBar";
export const ROOT_LEFT_CUE = "TakeBoardLeftCue";
export const ROOT_RIGHT_CUE = "TakeBoardRightCue";
export const ROOT_CARD_01 = "TakeBoardCutCard01";
export const ROOT_CARD_02 = "TakeBoardCutCard02";
export const ROOT_CARD_03 = "TakeBoardCutCard03";
export const ROOT_CARD_04 = "TakeBoardCutCard04";
export const ROOT_CARD_05 = "TakeBoardCutCard05";
export const ROOT_CARD_06 = "TakeBoardCutCard06";
export const ROOT_CARD_07 = "TakeBoardCutCard07";

export const CARD_WIDTH_CM = 32;
export const CARD_HEIGHT_CM = 20;
export const CARD_DEPTH_CM = 2;
export const CARD_COUNT = 7;
export const ARC_RADIUS_CM = 160;
export const CARD_GAP_CM = 2;
export const PLAY_STEP_FORWARD_CM = 10;
export const PLACE_DISTANCE_CM = 160;
export const DRAG_SWAP_THRESHOLD_CM = 12;

export const SLOT_YAW_DEG: number[] = [36.6, 24.4, 12.2, 0, -12.2, -24.4, -36.6];
export const SLOT_POS_CM: {x: number; y: number; z: number}[] = [
    {x: -95.39, y: 0, z: -128.46},
    {x: -66.09, y: 0, z: -145.71},
    {x: -33.81, y: 0, z: -156.39},
    {x: 0, y: 0, z: -160},
    {x: 33.81, y: 0, z: -156.39},
    {x: 66.09, y: 0, z: -145.71},
    {x: 95.39, y: 0, z: -128.46}
];
