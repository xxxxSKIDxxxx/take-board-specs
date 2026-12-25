/**
 * TakeBoardMain — lifecycle, @input validation, OnStartEvent wiring, Channel A orchestration.
 *
 * @inputs debugColliders, placeDistanceCm=160, board/camera/card roots, UI modules, controllers.
 * Must not: own cut order, playback clock, or UIKit imports.
 *
 * Size reason: entry orchestration wires seven cards, play bar, cues, stills, and four controllers.
 */

import {TakeBoardCutCardUI} from "./TakeBoardCutCardUI";
import {TakeBoardPlayBarUI} from "./TakeBoardPlayBarUI";
import {TakeBoardCueUI} from "./TakeBoardCueUI";
import {TakeBoardAudioController} from "./TakeBoardAudioController";
import {TakeBoardPlaybackController} from "./TakeBoardPlaybackController";
import {TakeBoardBoardController} from "./TakeBoardBoardController";
import {TakeBoardInteractionController} from "./TakeBoardInteractionController";
import {TakeBoardState, CutRecord} from "./TakeBoardState";

const stillCut01 = requireAsset("../FlyHighCuts/cut_01_intro.png") as Texture;
const stillCut02 = requireAsset("../FlyHighCuts/cut_02_verse1.png") as Texture;
const stillCut03 = requireAsset("../FlyHighCuts/cut_04_prechorus.png") as Texture;
const stillCut04 = requireAsset("../FlyHighCuts/cut_05_chorus1.png") as Texture;
const stillCut05 = requireAsset("../FlyHighCuts/cut_03_verse2.png") as Texture;
const stillCut06 = requireAsset("../FlyHighCuts/cut_06_chorus2.png") as Texture;
const stillCut07 = requireAsset("../FlyHighCuts/cut_07_outro.png") as Texture;
const videoCut01 = requireAsset("../FlyHighCuts/cut_01_intro.mp4") as Texture;
const videoCut02 = requireAsset("../FlyHighCuts/cut_02_verse1.mp4") as Texture;
const videoCut03 = requireAsset("../FlyHighCuts/cut_04_prechorus.mp4") as Texture;
const videoCut04 = requireAsset("../FlyHighCuts/cut_05_chorus1.mp4") as Texture;
const videoCut05 = requireAsset("../FlyHighCuts/cut_03_verse2.mp4") as Texture;
const videoCut06 = requireAsset("../FlyHighCuts/cut_06_chorus2.mp4") as Texture;
const videoCut07 = requireAsset("../FlyHighCuts/cut_07_outro.mp4") as Texture;

@component
export class TakeBoardMain extends BaseScriptComponent {
    @input
    debugColliders: boolean = false;

    @input
    placeDistanceCm: number = 160;

    @input
    boardRoot!: SceneObject;

    @input
    cameraObject!: SceneObject;

    @input
    cardUi01!: TakeBoardCutCardUI;

    @input
    cardUi02!: TakeBoardCutCardUI;

    @input
    cardUi03!: TakeBoardCutCardUI;

    @input
    cardUi04!: TakeBoardCutCardUI;

    @input
    cardUi05!: TakeBoardCutCardUI;

    @input
    cardUi06!: TakeBoardCutCardUI;

    @input
    cardUi07!: TakeBoardCutCardUI;

    @input
    playBarUi!: TakeBoardPlayBarUI;

    @input
    leftCueUi!: TakeBoardCueUI;

    @input
    rightCueUi!: TakeBoardCueUI;

    @input
    audioController!: TakeBoardAudioController;

    @input
    playbackController!: TakeBoardPlaybackController;

    @input
    boardController!: TakeBoardBoardController;

    @input
    interactionController!: TakeBoardInteractionController;

    private state: TakeBoardState = new TakeBoardState();
    private started: boolean = false;
    private lastPlayingCutId: string = "";
    private lastPlayingSlot: number = -1;
    private cardUis: TakeBoardCutCardUI[] = [];
    private stillByName: {[name: string]: Texture} = {};
    private videoById: {[id: string]: Texture} = {};
    private activeVideo: Texture | null = null;
    private pendingVideoSlot: number = -1;
    private pendingVideoCutId: string = "";
    private mediaPlaying: boolean = false;

    onAwake(): void {
        if (!this.inputsReady()) {
            print("TakeBoardMain: required @input not wired. Check bootstrap wiring.");
            return;
        }
        this.cardUis = [
            this.cardUi01, this.cardUi02, this.cardUi03, this.cardUi04,
            this.cardUi05, this.cardUi06, this.cardUi07
        ];
        this.stillByName = {
            Cut01Intro: stillCut01,
            Cut02Verse1: stillCut02,
            Cut04Prechorus: stillCut03,
            Cut05Chorus1: stillCut04,
            Cut03Verse2: stillCut05,
            Cut06Chorus2: stillCut06,
            Cut07Outro: stillCut07
        };
        this.videoById = {
            "01": videoCut01,
            "02": videoCut02,
            "03": videoCut03,
            "04": videoCut04,
            "05": videoCut05,
            "06": videoCut06,
            "07": videoCut07
        };
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
        if (this.debugColliders) {
            this.setColliderDebugAll(this.getSceneObject(), true);
            this.setColliderDebugAll(this.boardRoot, true);
        }
    }

    private onStart(): void {
        this.boardController.placeHere(this.placeDistanceCm);
        this.boardController.applyArcLayout();
        this.bindUi();
        this.bindInteraction();
        this.playbackController.addOnCutChanged((_slotIndex: number) => this.onCutChanged());
        this.bindVideoReadyHandlers();
        this.paintAllCards();
        this.refreshStatusSummary();
        this.playBarUi.setPlaying(false);
        this.hideCues();
        this.started = true;
        this.refreshPlayingPresentation();
    }

    private onUpdate(): void {
        if (!this.started) {
            return;
        }
        this.state.setPlaying(this.playbackController.isPlaying());
        this.state.setTimelineSeconds(this.playbackController.getTimelineSeconds());
        this.refreshPlayingPresentation();
        this.refreshCues();
    }

    private bindUi(): void {
        this.playBarUi.onPlayPause.add(() => this.onPlayPause());
        this.playBarUi.onPlaceHere.add(() => this.onPlaceHere());
        for (let i = 0; i < this.cardUis.length; i++) {
            const slot = i;
            this.cardUis[i].onStatusCycle.add(() => this.onStatusCycle(slot));
        }
    }

    private bindInteraction(): void {
        this.interactionController.addOnAimedChanged((slot: number) => this.onAimedChanged(slot));
        this.interactionController.addOnDragStarted((slot: number) => this.onDragStarted(slot));
        this.interactionController.addOnDragMoved((slot: number, worldDelta: vec3) => {
            this.boardController.moveDraggedCard(slot, worldDelta);
        });
        this.interactionController.addOnDragEnded((slot: number, dragged: boolean) => {
            this.onDragEnded(slot, dragged);
        });
    }

    private onPlayPause(): void {
        const next = !this.playbackController.isPlaying();
        this.playbackController.setPlaying(next);
        this.state.setPlaying(next);
        this.playBarUi.setPlaying(next);
        this.audioController.playButtonClick();
        if (!next) {
            this.pauseActiveMedia();
        } else {
            this.stopActiveMedia();
            this.lastPlayingSlot = -1;
            this.lastPlayingCutId = "";
        }
        this.refreshPlayingPresentation();
        this.refreshCues();
    }

    private onPlaceHere(): void {
        this.audioController.playButtonClick();
        this.boardController.placeHere(this.placeDistanceCm);
        this.boardController.applyArcLayout();
        this.refreshPlayingPresentation();
    }

    private onStatusCycle(slot: number): void {
        if (!this.interactionController.acceptStatusCycle(slot)) {
            return;
        }
        const status = this.state.cycleStatusAtSlot(slot);
        if (!status) {
            return;
        }
        print("TakeBoardMain: status slot " + (slot + 1) + " -> " + status);
        this.audioController.playStatusCycle();
        const ui = this.cardUis[slot];
        ui.setStatus(status);
        if (this.state.getAimedIndex() === slot) {
            ui.showStatusButton(status);
        }
        this.refreshStatusSummary();
    }

    private refreshStatusSummary(): void {
        this.playBarUi.setStatusSummary(
            this.state.countStatus("OK"),
            this.state.countStatus("FIX"),
            this.state.countStatus("TODO")
        );
    }

    private onAimedChanged(slot: number): void {
        const previous = this.state.getAimedIndex();
        this.state.setAimedIndex(slot);
        if (previous >= 0 && previous < this.cardUis.length && previous !== slot) {
            this.cardUis[previous].setAimed(false);
            this.cardUis[previous].hideStatusButton();
        }
        if (slot >= 0 && slot < this.cardUis.length) {
            const cut = this.state.getCutAtSlot(slot);
            this.cardUis[slot].setAimed(true);
            if (cut) {
                this.cardUis[slot].showStatusButton(cut.status);
            }
        }
    }

    private onDragStarted(slot: number): void {
        this.boardController.beginDrag(slot);
        if (slot >= 0 && slot < this.cardUis.length) {
            this.cardUis[slot].hideStatusButton();
        }
    }

    private onDragEnded(slot: number, dragged: boolean): void {
        if (dragged) {
            const target = this.boardController.getNearestSlotForCard(slot);
            if (target !== slot) {
                this.state.swapSlots(slot, target);
            }
            this.audioController.playCardSnap();
        }
        this.boardController.applyArcLayout();
        this.paintAllCards();
        this.refreshPlayingPresentation();
        const aimed = this.state.getAimedIndex();
        this.onAimedChanged(aimed);
    }

    private onCutChanged(): void {
        this.refreshPlayingPresentation();
        this.refreshCues();
    }

    private paintAllCards(): void {
        for (let slot = 0; slot < this.cardUis.length; slot++) {
            const cut = this.state.getCutAtSlot(slot);
            if (!cut) {
                continue;
            }
            this.paintCard(slot, cut);
        }
    }

    private paintCard(slot: number, cut: CutRecord): void {
        const ui = this.cardUis[slot];
        ui.setCut({
            id: cut.id,
            sectionLabel: cut.sectionLabel,
            timecode: cut.timecode,
            memo: cut.memo,
            stillName: cut.stillName,
            status: cut.status
        });
        ui.setStatus(cut.status);
        const tex = this.stillByName[cut.stillName];
        if (tex) {
            ui.setStillTexture(tex);
        }
        ui.setAimed(this.state.getAimedIndex() === slot);
        if (this.state.getAimedIndex() !== slot) {
            ui.hideStatusButton();
        }
    }

    private refreshPlayingPresentation(): void {
        const playing = this.playbackController.isPlaying();
        const playingSlot = playing ? this.playbackController.getCurrentSlot() : -1;
        const currentCut = playingSlot >= 0 ? this.state.getCutAtSlot(playingSlot) : null;
        const currentId = currentCut ? currentCut.id : "";
        this.boardController.setPlayingSlot(playingSlot);
        const progress = playing ? this.playbackController.getCurrentCutProgress() : 0;
        const slotChanged = playing && playingSlot >= 0 && playingSlot !== this.lastPlayingSlot;
        const cutChanged = playing && currentId !== "" && currentId !== this.lastPlayingCutId;
        for (let slot = 0; slot < this.cardUis.length; slot++) {
            const isActive = playing && slot === playingSlot;
            this.cardUis[slot].setPlaying(isActive);
            this.cardUis[slot].setPlayProgress(isActive ? progress : 0);
            if ((slotChanged || cutChanged) && isActive) {
                this.cardUis[slot].pulseCutChange();
            }
        }
        if (playing && currentCut) {
            if (slotChanged || cutChanged || !this.mediaPlaying) {
                this.startActiveMedia(playingSlot, currentCut.id, currentCut.stillName);
                if (slotChanged || cutChanged) {
                    this.audioController.playCutTransition();
                }
            }
        } else if (this.mediaPlaying || this.lastPlayingSlot >= 0) {
            this.stopActiveMedia();
        }
        this.lastPlayingSlot = playing ? playingSlot : -1;
        this.lastPlayingCutId = currentId;
    }

    private startActiveMedia(slot: number, cutId: string, stillName: string): void {
        this.stopVideoOnly();
        const video = this.videoById[cutId];
        const control = this.getVideoControl(video);
        const still = this.stillByName[stillName];
        if (slot >= 0 && slot < this.cardUis.length && still) {
            this.cardUis[slot].setStillTexture(still);
        }
        if (video && control && slot >= 0 && slot < this.cardUis.length) {
            try {
                control.volume = 0;
                this.safeStopVideo(control);
                this.activeVideo = video;
                this.pendingVideoSlot = slot;
                this.pendingVideoCutId = cutId;
                control.play(1);
                if (control.isPlaybackReady) {
                    this.showReadyVideo(cutId);
                }
            } catch (_err) {
                this.activeVideo = null;
                this.pendingVideoSlot = -1;
                this.pendingVideoCutId = "";
                if (still && slot >= 0 && slot < this.cardUis.length) {
                    this.cardUis[slot].setStillTexture(still);
                }
            }
        }
        this.audioController.playCutClip(cutId);
        this.mediaPlaying = true;
        this.restoreIdleStills(slot);
    }

    private bindVideoReadyHandlers(): void {
        const ids = ["01", "02", "03", "04", "05", "06", "07"];
        for (let i = 0; i < ids.length; i++) {
            const cutId = ids[i];
            const control = this.getVideoControl(this.videoById[cutId]);
            if (!control) {
                continue;
            }
            control.onPlaybackReady.add(() => this.showReadyVideo(cutId));
        }
    }

    private showReadyVideo(cutId: string): void {
        if (!this.playbackController.isPlaying() || cutId !== this.pendingVideoCutId) {
            return;
        }
        const slot = this.pendingVideoSlot;
        const video = this.videoById[cutId];
        if (!video || slot < 0 || slot >= this.cardUis.length) {
            return;
        }
        this.cardUis[slot].setStillTexture(video);
        this.activeVideo = video;
    }

    private pauseActiveMedia(): void {
        const control = this.getVideoControl(this.activeVideo);
        if (control && control.status === VideoStatus.Playing) {
            control.pause();
        }
        this.audioController.pauseCutClip();
        this.mediaPlaying = false;
    }

    private resumeActiveMedia(): void {
        const control = this.getVideoControl(this.activeVideo);
        if (control && control.status === VideoStatus.Paused) {
            control.resume();
        } else if (control) {
            control.play(1);
        }
        this.audioController.resumeCutClip();
        this.mediaPlaying = true;
    }

    private stopActiveMedia(): void {
        this.stopVideoOnly();
        this.audioController.stopCutClip();
        this.mediaPlaying = false;
        this.restoreIdleStills(-1);
    }

    private stopVideoOnly(): void {
        const control = this.getVideoControl(this.activeVideo);
        if (control) {
            this.safeStopVideo(control);
        }
        this.activeVideo = null;
        this.pendingVideoSlot = -1;
        this.pendingVideoCutId = "";
    }

    private safeStopVideo(control: VideoTextureProvider): void {
        if (
            control.status === VideoStatus.Playing ||
            control.status === VideoStatus.Paused ||
            control.status === VideoStatus.Preparing
        ) {
            try {
                control.stop();
            } catch (_err) {
                return;
            }
        }
    }

    private restoreIdleStills(activeSlot: number): void {
        for (let slot = 0; slot < this.cardUis.length; slot++) {
            if (slot === activeSlot && (this.activeVideo || this.pendingVideoCutId !== "")) {
                continue;
            }
            const cut = this.state.getCutAtSlot(slot);
            if (!cut) {
                continue;
            }
            const still = this.stillByName[cut.stillName];
            if (still) {
                this.cardUis[slot].setStillTexture(still);
            }
        }
    }

    private getVideoControl(texture: Texture | null): VideoTextureProvider | null {
        if (!texture) {
            return null;
        }
        const control = texture.control;
        if (!control) {
            return null;
        }
        return control as VideoTextureProvider;
    }

    private refreshCues(): void {
        if (!this.playbackController.isPlaying()) {
            this.hideCues();
            return;
        }
        const slot = this.playbackController.getCurrentSlot();
        if (slot < 0) {
            this.hideCues();
            return;
        }
        const camera = this.cameraObject.getComponent("Component.Camera") as Camera;
        if (!camera) {
            this.hideCues();
            return;
        }
        const worldPos = this.boardController.getCardWorldPosition(slot);
        if (camera.isSphereVisible(worldPos, 16)) {
            this.hideCues();
            return;
        }
        const camTransform = this.cameraObject.getTransform();
        const toCard = worldPos.sub(camTransform.getWorldPosition());
        const inFront = toCard.dot(camTransform.back) > 0;
        const screen = camera.worldSpaceToScreenSpace(worldPos);
        const showLeft = inFront ? screen.x < 0.5 : toCard.dot(camTransform.right) < 0;
        if (showLeft) {
            this.leftCueUi.showLeftCue();
            this.rightCueUi.hideCue();
        } else {
            this.rightCueUi.showRightCue();
            this.leftCueUi.hideCue();
        }
    }

    private hideCues(): void {
        this.leftCueUi.hideCue();
        this.rightCueUi.hideCue();
    }

    private inputsReady(): boolean {
        return !(
            isNull(this.boardRoot) || isNull(this.cameraObject) ||
            isNull(this.cardUi01) || isNull(this.cardUi02) || isNull(this.cardUi03) || isNull(this.cardUi04) ||
            isNull(this.cardUi05) || isNull(this.cardUi06) || isNull(this.cardUi07) ||
            isNull(this.playBarUi) || isNull(this.leftCueUi) || isNull(this.rightCueUi) ||
            isNull(this.audioController) || isNull(this.playbackController) ||
            isNull(this.boardController) || isNull(this.interactionController)
        );
    }

    private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
        const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
        if (c) {
            c.debugDrawEnabled = enable;
        }
        const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent | null;
        if (b) {
            b.debugDrawEnabled = enable;
        }
        for (let i = 0; i < obj.getChildrenCount(); i++) {
            this.setColliderDebugAll(obj.getChild(i), enable);
        }
    }
}
