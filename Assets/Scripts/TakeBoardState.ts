/**
 * TakeBoardState — seven FlyHigh cuts in song order, arc order, TODO/OK/FIX
 * status, aimed index, playing flag, and timeline seconds.
 *
 * @inputs none (plain domain object constructed by TakeBoardMain)
 * Must not: touch the scene or UI modules.
 */

export type CutStatus = "TODO" | "OK" | "FIX";

export type CutRecord = {
    id: string;
    sectionLabel: string;
    timecode: string;
    memo: string;
    stillName: string;
    status: CutStatus;
    startSec: number;
    endSec: number;
};

export const CUT_DURATION_SEC = 4;
export const TIMELINE_DURATION_SEC = 28;

export const SAMPLE_CUTS: CutRecord[] = [
    {id: "01", sectionLabel: "INTRO #01", timecode: "0:02–0:06", memo: "Predawn seaside platform", stillName: "Cut01Intro", status: "TODO", startSec: 0, endSec: 4},
    {id: "02", sectionLabel: "VERSE #02", timecode: "0:20–0:24", memo: "Blue-lit underpass walk", stillName: "Cut02Verse1", status: "TODO", startSec: 4, endSec: 8},
    {id: "03", sectionLabel: "PRE-CHORUS #03", timecode: "0:30–0:34", memo: "Tunnel into sunrise", stillName: "Cut04Prechorus", status: "TODO", startSec: 8, endSec: 12},
    {id: "04", sectionLabel: "CHORUS #04", timecode: "0:46–0:50", memo: "Golden-hour jump", stillName: "Cut05Chorus1", status: "TODO", startSec: 12, endSec: 16},
    {id: "05", sectionLabel: "VERSE #05", timecode: "0:53–0:57", memo: "Rainy night bus", stillName: "Cut03Verse2", status: "TODO", startSec: 16, endSec: 20},
    {id: "06", sectionLabel: "CHORUS #06", timecode: "1:28–1:32", memo: "Paper plane over skyline", stillName: "Cut06Chorus2", status: "TODO", startSec: 20, endSec: 24},
    {id: "07", sectionLabel: "OUTRO #07", timecode: "2:30–2:34", memo: "Dawn hilltop silhouette", stillName: "Cut07Outro", status: "TODO", startSec: 24, endSec: 28}
];

export class TakeBoardState {
    private cuts: CutRecord[];
    private order: string[];
    private aimedIndex: number;
    private playing: boolean;
    private timelineSeconds: number;

    constructor() {
        this.cuts = SAMPLE_CUTS.map((cut) => ({
            id: cut.id,
            sectionLabel: cut.sectionLabel,
            timecode: cut.timecode,
            memo: cut.memo,
            stillName: cut.stillName,
            status: cut.status,
            startSec: cut.startSec,
            endSec: cut.endSec
        }));
        this.order = ["01", "02", "03", "04", "05", "06", "07"];
        this.aimedIndex = -1;
        this.playing = false;
        this.timelineSeconds = 0;
    }

    getCutCount(): number {
        return this.cuts.length;
    }

    getOrder(): string[] {
        return this.order.slice();
    }

    getCutById(id: string): CutRecord | null {
        for (let i = 0; i < this.cuts.length; i++) {
            if (this.cuts[i].id === id) {
                return this.cuts[i];
            }
        }
        return null;
    }

    getCutAtSlot(slotIndex: number): CutRecord | null {
        if (slotIndex < 0 || slotIndex >= this.order.length) {
            return null;
        }
        return this.getCutById(this.order[slotIndex]);
    }

    getSlotForCutId(id: string): number {
        for (let i = 0; i < this.order.length; i++) {
            if (this.order[i] === id) {
                return i;
            }
        }
        return -1;
    }

    cycleStatusAtSlot(slotIndex: number): CutStatus | null {
        const cut = this.getCutAtSlot(slotIndex);
        if (!cut) {
            return null;
        }
        if (cut.status === "TODO") {
            cut.status = "OK";
        } else if (cut.status === "OK") {
            cut.status = "FIX";
        } else {
            cut.status = "TODO";
        }
        return cut.status;
    }

    swapSlots(a: number, b: number): boolean {
        if (a === b) {
            return false;
        }
        if (a < 0 || b < 0 || a >= this.order.length || b >= this.order.length) {
            return false;
        }
        const tmp = this.order[a];
        this.order[a] = this.order[b];
        this.order[b] = tmp;
        if (this.aimedIndex === a) {
            this.aimedIndex = b;
        } else if (this.aimedIndex === b) {
            this.aimedIndex = a;
        }
        return true;
    }

    setAimedIndex(index: number): void {
        this.aimedIndex = index;
    }

    getAimedIndex(): number {
        return this.aimedIndex;
    }

    setPlaying(playing: boolean): void {
        this.playing = playing;
    }

    isPlaying(): boolean {
        return this.playing;
    }

    setTimelineSeconds(seconds: number): void {
        let t = seconds;
        if (t < 0) {
            t = 0;
        }
        this.timelineSeconds = t;
    }

    getTimelineSeconds(): number {
        return this.timelineSeconds;
    }

    getCurrentSlot(): number {
        let time = this.timelineSeconds;
        if (time >= TIMELINE_DURATION_SEC) {
            time = time - TIMELINE_DURATION_SEC;
        }
        const slot = Math.floor(time / CUT_DURATION_SEC);
        if (slot < 0) {
            return 0;
        }
        if (slot >= this.order.length) {
            return this.order.length - 1;
        }
        return slot;
    }

    getCurrentCutId(): string {
        const cut = this.getCutAtSlot(this.getCurrentSlot());
        if (!cut) {
            return this.cuts[0].id;
        }
        return cut.id;
    }

    countStatus(status: CutStatus): number {
        let count = 0;
        for (let i = 0; i < this.cuts.length; i++) {
            if (this.cuts[i].status === status) {
                count++;
            }
        }
        return count;
    }
}
