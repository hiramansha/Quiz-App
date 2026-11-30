let ctx: AudioContext | null = null;
export function beep(good: boolean) {
  try {
    ctx ??= new AudioContext();
    const notes = good ? [523, 784] : [220, 160];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain();
      o.type = good ? "triangle" : "sawtooth";
      o.frequency.value = f;
      const t = ctx!.currentTime + i * 0.1;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(ctx!.destination);
      o.start(t); o.stop(t + 0.2);
    });
  } catch { /* audio unavailable */ }
}
