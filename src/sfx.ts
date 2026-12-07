// Procedural industrial Web Audio synthesizer for Re-Wire — Arcade Edition
const RewireSFX = (() => {
    let ctx: AudioContext | null = null;
    let master: GainNode | null = null;
    let muted = false;
    let lastBuzzMs = 0;

    const ensure = (): AudioContext | null => {
        if (!ctx) {
            const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
            if (!AC) return null;
            ctx = new AC() as AudioContext;
            master = ctx.createGain();
            master.gain.value = muted ? 0 : 0.36;
            master.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
        return ctx;
    };

    const tone = (f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0) => {
        const c = ensure();
        if (!c || !master || muted) return;
        const t = c.currentTime + delay;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t);
        if (f1 !== f0) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
        }
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + dur + 0.01);
    };

    return {
        unlock() { ensure(); },
        isMuted() { return muted; },
        toggleMute() {
            muted = !muted;
            if (master && ctx) {
                master.gain.setValueAtTime(muted ? 0 : 0.36, ctx.currentTime);
            }
            return muted;
        },
        grab() {
            tone(340, 520, 0.05, 'triangle', 0.14);
        },
        release() {
            tone(280, 170, 0.055, 'triangle', 0.11);
        },
        nodeOn(count: number, total: number) {
            const ratio = total > 0 ? count / total : 0.5;
            const base = 360 + ratio * 380;
            tone(base, base * 1.25, 0.11, 'sine', 0.17);
            tone(base * 1.5, base * 1.5, 0.12, 'triangle', 0.09, 0.03);
        },
        nodeOff() {
            tone(310, 210, 0.08, 'sine', 0.09);
        },
        shortCircuit() {
            const now = Date.now();
            if (now - lastBuzzMs < 260) return;
            lastBuzzMs = now;
            tone(135, 88, 0.12, 'sawtooth', 0.15);
            tone(195, 110, 0.1, 'square', 0.08, 0.02);
        },
        levelClear() {
            tone(392, 392, 0.1, 'triangle', 0.16, 0);
            tone(493.88, 493.88, 0.1, 'triangle', 0.16, 0.08);
            tone(587.33, 587.33, 0.12, 'triangle', 0.17, 0.16);
            tone(783.99, 783.99, 0.28, 'sine', 0.2, 0.24);
        }
    };
})();
