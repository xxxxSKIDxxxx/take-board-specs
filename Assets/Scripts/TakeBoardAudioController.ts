/**
 * TakeBoardAudioController — ButtonClick, StatusCycle, CardSnap, CutTransition,
 * and the active FlyHigh 4-second MP3 clip.
 *
 * @inputs none
 * Must not: play a music bed. Must not import UIKit. Must not load MP4.
 */

const buttonClickTrack = requireAsset("../GeneratedSFX/ButtonClick.wav") as AudioTrackAsset;
const statusCycleTrack = requireAsset("../GeneratedSFX/StatusCycle.wav") as AudioTrackAsset;
const cardSnapTrack = requireAsset("../GeneratedSFX/CardSnap.wav") as AudioTrackAsset;
const cutTransitionTrack = requireAsset("../GeneratedSFX/CutTransition.wav") as AudioTrackAsset;
const cut01Track = requireAsset("../FlyHighCuts/cut_01_intro.mp3") as AudioTrackAsset;
const cut02Track = requireAsset("../FlyHighCuts/cut_02_verse1.mp3") as AudioTrackAsset;
const cut03Track = requireAsset("../FlyHighCuts/cut_04_prechorus.mp3") as AudioTrackAsset;
const cut04Track = requireAsset("../FlyHighCuts/cut_05_chorus1.mp3") as AudioTrackAsset;
const cut05Track = requireAsset("../FlyHighCuts/cut_03_verse2.mp3") as AudioTrackAsset;
const cut06Track = requireAsset("../FlyHighCuts/cut_06_chorus2.mp3") as AudioTrackAsset;
const cut07Track = requireAsset("../FlyHighCuts/cut_07_outro.mp3") as AudioTrackAsset;

@component
export class TakeBoardAudioController extends BaseScriptComponent {
    private buttonClickAudio: AudioComponent | null = null;
    private statusCycleAudio: AudioComponent | null = null;
    private cardSnapAudio: AudioComponent | null = null;
    private cutTransitionAudio: AudioComponent | null = null;
    private cutClipAudio: AudioComponent | null = null;
    private cutTracks: {[id: string]: AudioTrackAsset} = {};

    onAwake(): void {
        this.buttonClickAudio = this.createSfxComponent("ButtonClickSfx");
        this.statusCycleAudio = this.createSfxComponent("StatusCycleSfx");
        this.cardSnapAudio = this.createSfxComponent("CardSnapSfx");
        this.cutTransitionAudio = this.createSfxComponent("CutTransitionSfx");
        this.cutClipAudio = this.createSfxComponent("CutClipSfx");
        this.createEvent("OnStartEvent").bind(() => this.onStart());
    }

    playButtonClick(): void {
        if (!isNull(this.buttonClickAudio)) {
            this.buttonClickAudio.play(1);
        }
    }

    playStatusCycle(): void {
        if (!isNull(this.statusCycleAudio)) {
            this.statusCycleAudio.play(1);
        }
    }

    playCardSnap(): void {
        if (!isNull(this.cardSnapAudio)) {
            this.cardSnapAudio.play(1);
        }
    }

    playCutTransition(): void {
        if (!isNull(this.cutTransitionAudio)) {
            this.cutTransitionAudio.play(1);
        }
    }

    playCutClip(cutId: string): void {
        if (isNull(this.cutClipAudio)) {
            return;
        }
        const track = this.cutTracks[cutId];
        if (!track) {
            return;
        }
        if (this.cutClipAudio.isPlaying() || this.cutClipAudio.isPaused()) {
            this.cutClipAudio.stop(false);
        }
        this.cutClipAudio.enabled = true;
        this.cutClipAudio.audioTrack = track;
        this.cutClipAudio.play(1);
    }

    pauseCutClip(): void {
        if (!isNull(this.cutClipAudio) && this.cutClipAudio.isPlaying()) {
            this.cutClipAudio.pause();
        }
    }

    resumeCutClip(): void {
        if (!isNull(this.cutClipAudio) && this.cutClipAudio.isPaused()) {
            this.cutClipAudio.resume();
        }
    }

    stopCutClip(): void {
        if (!isNull(this.cutClipAudio) && (this.cutClipAudio.isPlaying() || this.cutClipAudio.isPaused())) {
            this.cutClipAudio.stop(false);
        }
    }

    private onStart(): void {
        this.configureSfx(this.buttonClickAudio, buttonClickTrack);
        this.configureSfx(this.statusCycleAudio, statusCycleTrack);
        this.configureSfx(this.cardSnapAudio, cardSnapTrack);
        this.configureSfx(this.cutTransitionAudio, cutTransitionTrack);
        this.cutTracks = {
            "01": cut01Track,
            "02": cut02Track,
            "03": cut03Track,
            "04": cut04Track,
            "05": cut05Track,
            "06": cut06Track,
            "07": cut07Track
        };
        if (!isNull(this.cutTransitionAudio)) {
            this.cutTransitionAudio.volume = 0.55;
        }
        if (!isNull(this.cutClipAudio)) {
            this.cutClipAudio.enabled = true;
            this.cutClipAudio.audioTrack = cut01Track;
            this.cutClipAudio.playbackMode = Audio.PlaybackMode.LowLatency;
            this.cutClipAudio.volume = 1.0;
        }
    }

    private createSfxComponent(name: string): AudioComponent {
        const host = global.scene.createSceneObject(name);
        host.setParent(this.getSceneObject());
        return host.createComponent("Component.AudioComponent") as AudioComponent;
    }

    private configureSfx(audio: AudioComponent | null, track: AudioTrackAsset): void {
        if (isNull(audio)) {
            return;
        }
        audio.audioTrack = track;
        audio.playbackMode = Audio.PlaybackMode.LowLatency;
        audio.volume = 1.0;
    }
}
