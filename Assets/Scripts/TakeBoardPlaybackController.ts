/**
 * TakeBoardPlaybackController — 4-second FlyHigh cuts advancing in current arc
 * slot order. Play always restarts at slot 0 and walks left to right (0 -> 6).
 * Timeline loops after 7 cuts (28 seconds).
 *
 * @inputs none
 * Must not: Load MP4 or real audio. Must not import UIKit. Must not touch card
 * SceneObjects or UI modules. Must not follow original song-cut order.
 */

import { CARD_COUNT } from "./TakeBoardAssetManifest";
import { CUT_DURATION_SEC, TIMELINE_DURATION_SEC } from "./TakeBoardState";

@component
export class TakeBoardPlaybackController extends BaseScriptComponent {
    private playing: boolean = false;
    private timelineSeconds: number = 0;
    private currentSlot: number = 0;
    private cutChangedCallbacks: ((slotIndex: number) => void)[] = [];

    onAwake() {
        this.currentSlot = this.lookupSlot(this.timelineSeconds);
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    private onStart(): void {
        this.currentSlot = this.lookupSlot(this.timelineSeconds);
    }

    private onUpdate(): void {
        if (!this.playing) {
            return;
        }
        this.timelineSeconds += getDeltaTime();
        if (this.timelineSeconds >= TIMELINE_DURATION_SEC) {
            this.timelineSeconds -= TIMELINE_DURATION_SEC;
        }
        const nextSlot = this.lookupSlot(this.timelineSeconds);
        if (nextSlot !== this.currentSlot) {
            this.currentSlot = nextSlot;
            this.emitCutChanged(nextSlot);
        }
    }

    setPlaying(playing: boolean): void {
        if (playing && !this.playing) {
            this.restartFromStart();
        }
        this.playing = playing;
    }

    isPlaying(): boolean {
        return this.playing;
    }

    getTimelineSeconds(): number {
        return this.timelineSeconds;
    }

    getCurrentSlot(): number {
        return this.lookupSlot(this.timelineSeconds);
    }

    getCurrentCutProgress(): number {
        let time = this.timelineSeconds;
        if (time >= TIMELINE_DURATION_SEC) {
            time = time - TIMELINE_DURATION_SEC;
        }
        const slotTime = time - this.lookupSlot(time) * CUT_DURATION_SEC;
        if (CUT_DURATION_SEC <= 0.0001) {
            return 0;
        }
        let progress = slotTime / CUT_DURATION_SEC;
        if (progress < 0) {
            progress = 0;
        }
        if (progress > 1) {
            progress = 1;
        }
        return progress;
    }

    addOnCutChanged(cb: (slotIndex: number) => void): void {
        this.cutChangedCallbacks.push(cb);
    }

    restartFromStart(): void {
        this.timelineSeconds = 0;
        this.currentSlot = 0;
    }

    private lookupSlot(t: number): number {
        let time = t;
        if (time >= TIMELINE_DURATION_SEC) {
            time = time - TIMELINE_DURATION_SEC;
        }
        if (time < 0) {
            time = 0;
        }
        let slot = Math.floor(time / CUT_DURATION_SEC);
        if (slot < 0) {
            slot = 0;
        }
        if (slot >= CARD_COUNT) {
            slot = CARD_COUNT - 1;
        }
        return slot;
    }

    private emitCutChanged(slotIndex: number): void {
        for (let i = 0; i < this.cutChangedCallbacks.length; i++) {
            this.cutChangedCallbacks[i](slotIndex);
        }
    }
}
