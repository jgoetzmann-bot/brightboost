/** Optional, original tones. Every cue also appears on screen, so silence loses nothing. */
export type Cue = "step" | "zero" | "one" | "granted" | "walk";
const NOTES: Record<Cue, number[]> = {
  step: [392],
  walk: [330],
  zero: [262, 196],
  one: [392, 587],
  granted: [392, 494, 587, 784, 988],
};
export function createSound() {
  let ctx: AudioContext | null = null;
  return {
    play(cue: Cue) {
      if (typeof window === "undefined" || !window.AudioContext) return;
      try {
        ctx = ctx ?? new AudioContext();
        void ctx.resume().catch(() => {});
        NOTES[cue].forEach((frequency, k) => {
          const osc = ctx!.createOscillator();
          const gain = ctx!.createGain();
          const at = ctx!.currentTime + k * 0.09;
          osc.type = cue === "granted" ? "triangle" : "sine";
          osc.frequency.value = frequency;
          gain.gain.setValueAtTime(0.05, at);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
          osc.connect(gain);
          gain.connect(ctx!.destination);
          osc.start(at);
          osc.stop(at + 0.22);
        });
      } catch {
        /* Sound is never required. */
      }
    },
    close() {
      void ctx?.close().catch(() => {});
      ctx = null;
    },
  };
}
