/* Two Tables, One Home — sound. Everything is made by the browser: no music files, nothing to download.
 *
 * Every country has a small instrument and a short tune of its own (written for this game).
 * All tunes use the same five notes, so any two countries always sound good together:
 * the same answer = both instruments play together; different answers = one after the other.
 *
 * TwoTablesSound.play(name, { a: 'Italy', b: 'India' })   TwoTablesSound.setOn(true or false)   TwoTablesSound.isOn()
 * How loud everything is: LOUD. One sound louder or softer: the numbers at the end of the lines in SOUNDS.
 */
(function (global) {
    'use strict';
    const LOUD = 0.75;
    const KEY = 'ym_two_tables_sound';
    const STEPS = [0, 2, 4, 7, 9];
    // Note 0 is a D in the middle of the piano; 5 notes make one octave
    const hz = (n) => 293.66 * Math.pow(2, (STEPS[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);

    // kind: string, wood, bell, air. The rest is the character of the instrument
    const INSTRUMENTS = {
        mandolin: { kind: 'string', ring: 1.0, bright: 0.42, twin: 7, repeat: 2, up: 5 },
        sitar: { kind: 'string', ring: 2.4, bright: 0.5, buzz: 1, bend: 90, up: 0 },
        rubab: { kind: 'string', ring: 1.2, bright: 0.32, buzz: 0.4, bend: 40, up: 0 },
        koto: { kind: 'string', ring: 1.7, bright: 0.36, bend: 60, up: 5 },
        guitar: { kind: 'string', ring: 2.0, bright: 0.26, up: 0 },
        harp: { kind: 'string', ring: 2.4, bright: 0.2, up: 5 },
        banjo: { kind: 'string', ring: 0.8, bright: 0.5, up: 5 },
        saz: { kind: 'string', ring: 1.2, bright: 0.42, twin: 10, bend: 30, up: 0 },
        marimba: { kind: 'wood', loud: 1.75, parts: [[1, 1, 0.5], [4, 0.25, 0.12], [9.2, 0.08, 0.05]], up: 0 },
        balafon: { kind: 'wood', loud: 2.4, parts: [[1, 1, 0.32], [2.9, 0.35, 0.12], [6.1, 0.15, 0.06]], up: 0 },
        bamboo: { kind: 'wood', loud: 2.8, parts: [[1, 1, 0.22], [2.4, 0.3, 0.08], [5.2, 0.18, 0.04]], up: 5 },
        carillon: { kind: 'bell', loud: 0.85, parts: [[1, 1, 1.1], [2.01, 0.4, 0.6], [3.02, 0.2, 0.35], [5.4, 0.08, 0.15]], up: 5 },
        kalimba: { kind: 'bell', loud: 1.15, parts: [[1, 1, 0.8], [5.4, 0.14, 0.12], [2, 0.12, 0.4]], up: 5 },
        accordion: { kind: 'air', loud: 0.95, up: 0 }
    };
    // tune: [note, start in seconds]. drum: small hand percussion with it
    const COUNTRIES = {
        Italy: ['mandolin', [[0, 0], [2, 0.15], [4, 0.3], [3, 0.52]]],
        India: ['sitar', [[0, 0], [1, 0.2], [2, 0.32], [4, 0.52]], 'tabla'],
        UK: ['harp', [[4, 0], [3, 0.16], [2, 0.32], [0, 0.52]]],
        US: ['banjo', [[0, 0], [2, 0.11], [3, 0.22], [2, 0.33], [5, 0.48]]],
        Germany: ['accordion', [[0, 0], [2, 0.18], [3, 0.36], [2, 0.54]]],
        Canada: ['guitar', [[2, 0], [3, 0.17], [5, 0.34], [4, 0.54]]],
        Australia: ['guitar', [[0, 0], [3, 0.17], [2, 0.34], [5, 0.54]], 'shaker'],
        France: ['accordion', [[3, 0], [4, 0.2], [3, 0.4], [1, 0.58]]],
        Spain: ['guitar', [[4, 0], [3, 0.1], [2, 0.2], [1, 0.3], [2, 0.5]], 'claps'],
        Mexico: ['marimba', [[2, 0], [3, 0.13], [4, 0.26], [2, 0.39], [5, 0.55]]],
        Brazil: ['guitar', [[0, 0], [3, 0.14], [2, 0.35], [4, 0.49]], 'shaker'],
        Philippines: ['bamboo', [[2, 0], [4, 0.15], [3, 0.3], [5, 0.5]]],
        Pakistan: ['rubab', [[2, 0], [1, 0.15], [2, 0.3], [4, 0.5]], 'tabla'],
        Japan: ['koto', [[4, 0], [2, 0.2], [1, 0.36], [2, 0.56]]],
        Nigeria: ['balafon', [[0, 0], [0, 0.13], [3, 0.26], [2, 0.42], [4, 0.55]], 'tabla'],
        Turkey: ['saz', [[2, 0], [3, 0.12], [2, 0.24], [1, 0.36], [3, 0.54]]],
        Poland: ['accordion', [[2, 0], [3, 0.14], [4, 0.28], [2, 0.5]]],
        Netherlands: ['carillon', [[4, 0], [2, 0.18], [3, 0.36], [0, 0.54]]],
        other: ['kalimba', [[0, 0], [2, 0.17], [4, 0.34], [3, 0.54]]]
    };
    const countryOf = (name) => COUNTRIES[Object.prototype.hasOwnProperty.call(COUNTRIES, name) ? name : 'other'];

    // One "studio": the same code plays live and can also be recorded for a test
    function studio(ctx) {
        const rate = ctx.sampleRate;
        const out = ctx.createGain();
        out.gain.value = LOUD;
        const warm = ctx.createBiquadFilter();
        warm.type = 'lowpass';
        warm.frequency.value = 5200;
        const soft = ctx.createDynamicsCompressor();
        soft.threshold.value = -16;
        soft.ratio.value = 6;
        soft.attack.value = 0.003;
        soft.release.value = 0.2;
        out.connect(warm);
        warm.connect(soft);
        soft.connect(ctx.destination);
        // A small warm room
        const room = ctx.createConvolver();
        const len = Math.floor(rate * 1.1);
        const echo = ctx.createBuffer(2, len, rate);
        for (let c = 0; c < 2; c++) {
            const d = echo.getChannelData(c);
            let last = 0;
            for (let i = 0; i < len; i++) {
                last += 0.35 * ((Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) - last);
                d[i] = last;
            }
        }
        room.buffer = echo;
        const wet = ctx.createGain();
        wet.gain.value = 0.2;
        room.connect(wet);
        wet.connect(out);
        const noise = ctx.createBuffer(1, rate, rate);
        const nd = noise.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

        const lane = (pan, dry) => {
            const g = ctx.createGain();
            let end = g;
            if (ctx.createStereoPanner && pan) {
                end = ctx.createStereoPanner();
                end.pan.value = pan;
                g.connect(end);
            }
            end.connect(out);
            if (!dry) end.connect(room);
            return g;
        };
        const env = (at, loud, attack, fall, to) => {
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, at);
            g.gain.linearRampToValueAtTime(loud, at + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, at + attack + fall);
            g.connect(to);
            return g;
        };

        // A plucked string (Karplus-Strong), kept so that every note is only made once
        const strings = {};
        const stringSound = (id, inst, f) => {
            const key = `${id}${Math.round(f)}`;
            if (strings[key]) return strings[key];
            const n = Math.max(2, Math.round(rate / f - 0.5));
            const size = Math.floor(rate * 1.3);
            const buf = ctx.createBuffer(1, size, rate);
            const d = buf.getChannelData(0);
            // Softened twice: a finger, not a metal pick
            let low = 0;
            let lower = 0;
            for (let i = 0; i <= n; i++) {
                low += inst.bright * ((Math.random() * 2 - 1) - low);
                lower += inst.bright * (low - lower);
                d[i] = lower;
            }
            let mean = 0;
            for (let i = 0; i <= n; i++) mean += d[i] / (n + 1);
            for (let i = 0; i <= n; i++) d[i] -= mean;
            let big = 0.0001;
            for (let i = 0; i <= n; i++) big = Math.max(big, Math.abs(d[i]));
            for (let i = 0; i <= n; i++) d[i] /= big;
            // How much of the note is left after every round, so high and low notes ring equally long
            const keep = Math.pow(10, -3 / (f * inst.ring));
            for (let i = n + 1; i < size; i++) d[i] = keep * 0.5 * (d[i - n] + d[i - n - 1]);
            let power = 0;
            const start = Math.floor(rate * 0.4);
            for (let i = 0; i < size; i++) {
                if (inst.buzz) d[i] = d[i] * (1 - inst.buzz * 0.4) + inst.buzz * 0.3 * Math.tanh(d[i] * 6);
                if (i < start) power += d[i] * d[i];
            }
            for (let i = 0; i < size; i++) d[i] *= Math.min(1, (size - i) / (rate * 0.2)) * 0.26 / Math.sqrt(power / start + 1e-9);
            strings[key] = { buf, tune: f / (rate / (n + 0.5)) };
            return strings[key];
        };

        const note = (id, n, at, loud, to) => {
            const inst = INSTRUMENTS[id];
            const f = hz(n + inst.up);
            loud *= inst.loud || 1;
            if (inst.kind === 'string') {
                const s = stringSound(id, inst, f);
                const times = inst.repeat || 1;
                for (let r = 0; r < times; r++) {
                    [0].concat(inst.twin ? [inst.twin] : []).forEach((cents) => {
                        const src = ctx.createBufferSource();
                        src.buffer = s.buf;
                        src.playbackRate.value = s.tune;
                        const t = at + r * 0.075;
                        if (src.detune) {
                            src.detune.setValueAtTime(cents - (inst.bend || 0), t);
                            if (inst.bend) src.detune.linearRampToValueAtTime(cents, t + 0.09);
                        }
                        src.connect(env(t, loud * (inst.twin ? 0.6 : 1) * (r ? 0.6 : 1), 0.004, 1.1, to));
                        src.start(t);
                        src.stop(t + 1.25);
                    });
                }
            } else if (inst.kind === 'air') {
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, at);
                g.gain.linearRampToValueAtTime(loud * 0.4, at + 0.05);
                g.gain.setValueAtTime(loud * 0.4, at + 0.16);
                g.gain.linearRampToValueAtTime(0.0001, at + 0.34);
                const lp = ctx.createBiquadFilter();
                lp.type = 'lowpass';
                lp.frequency.value = 1700;
                lp.connect(g);
                g.connect(to);
                [-6, 7].forEach((cents) => {
                    const o = ctx.createOscillator();
                    o.type = 'sawtooth';
                    o.frequency.value = f;
                    o.detune.value = cents;
                    o.connect(lp);
                    o.start(at);
                    o.stop(at + 0.36);
                });
            } else {
                inst.parts.forEach(([ratio, amp, fall]) => {
                    if (f * ratio > 9000) return;
                    const o = ctx.createOscillator();
                    o.frequency.value = f * ratio;
                    o.connect(env(at, loud * amp * 0.8, 0.003, fall, to));
                    o.start(at);
                    o.stop(at + fall + 0.05);
                });
            }
        };
        // A sine that slides: wood, drums, drops, "boing"
        const slide = (from, down, at, fall, loud, to, type) => {
            const o = ctx.createOscillator();
            o.type = type || 'sine';
            o.frequency.setValueAtTime(from, at);
            o.frequency.exponentialRampToValueAtTime(down, at + fall * 0.8);
            o.connect(env(at, loud, 0.002, fall, to));
            o.start(at);
            o.stop(at + fall + 0.05);
        };
        const hiss = (type, f, q, at, fall, loud, to, attack) => {
            const src = ctx.createBufferSource();
            src.buffer = noise;
            const filter = ctx.createBiquadFilter();
            filter.type = type;
            filter.frequency.value = f;
            filter.Q.value = q;
            src.connect(filter);
            filter.connect(env(at, loud, attack || 0.002, fall, to));
            src.start(at, Math.random() * 0.4);
            src.stop(at + (attack || 0) + fall + 0.05);
        };
        const clap = (at, loud, to) => [0, 0.012, 0.026].forEach((d, i) => hiss('bandpass', 1500 + i * 180, 1.1, at + d, i === 2 ? 0.11 : 0.02, loud, to));
        const drum = (kind, at, loud, to) => {
            if (kind === 'tabla') { slide(210, 95, at, 0.28, loud, to); slide(520, 470, at + 0.16, 0.12, loud * 0.5, to); slide(230, 100, at + 0.44, 0.25, loud * 0.8, to); }
            if (kind === 'shaker') [0, 0.14, 0.28, 0.42, 0.56].forEach((d, i) => hiss('highpass', 6000, 0.5, at + d, 0.05, loud * (i % 2 ? 0.25 : 0.4), to));
            if (kind === 'claps') [0.1, 0.5].forEach((d) => clap(at + d, loud * 0.5, to));
        };
        const tune = (country, at, loud, to, change, only) => {
            const [id, notes, beat] = countryOf(country);
            notes.slice(0, only || 9).forEach(([n, d], i) => note(id, n + (change || 0), at + d, loud * (i ? 0.9 : 1), to));
            if (beat && !only) drum(beat, at, loud * 0.5, to);
        };
        const sparkle = (at, loud, to, from, count) => {
            for (let i = 0; i < (count || 7); i++) note('kalimba', (from || 0) + i, at + i * 0.055, loud * (0.6 + i * 0.05), to);
        };

        const L = () => lane(-0.35);
        const R = () => lane(0.35);
        const SOUNDS = {
            tap: (t) => slide(620, 380, t, 0.06, 0.5, lane(0, true)),
            back: (t) => slide(420, 260, t, 0.07, 0.45, lane(0, true)),
            slider: (t) => slide(880, 700, t, 0.03, 0.25, lane(0, true)),
            // Always the same sound: the partner must not hear which answer it was
            choose: (t) => { slide(300, 190, t, 0.08, 0.3, lane(0, true)); note('marimba', 2, t, 0.3, lane(0)); },
            open: (t) => hiss('bandpass', 900, 0.8, t, 0.16, 0.12, lane(0), 0.05),
            unlock: (t) => sparkle(t, 0.2, lane(0), 0, 5),
            face: (t) => { slide(340, 720, t, 0.1, 0.4, lane(0, true)); },
            topic: (t) => { note('kalimba', 0, t, 0.24, lane(0)); note('kalimba', 3, t + 0.13, 0.24, lane(0)); },
            message: (t) => { slide(700, 1050, t, 0.07, 0.2, lane(0)); slide(900, 1400, t + 0.1, 0.08, 0.2, lane(0)); },
            pass: (t) => { note('kalimba', 2, t + 0.05, 0.28, L()); note('kalimba', 4, t + 0.24, 0.28, R()); },
            start: (t, o) => { tune(o.a, t + 0.05, 0.34, L()); tune(o.b, t + 0.95, 0.34, R()); },
            // Both instruments, the second one plays the second voice, then everybody claps
            same: (t, o) => {
                const a = L();
                const b = R();
                slide(150, 70, t + 0.3, 0.2, 0.45, lane(0));
                const [idA, notes, beat] = countryOf(o.a);
                const idB = countryOf(o.b)[0];
                notes.forEach(([n, d]) => { note(idA, n, t + 0.38 + d, 0.32, a); note(idB, n + 2, t + 0.38 + d, 0.28, b); });
                drum(beat || countryOf(o.b)[2] || 'shaker', t + 0.38, 0.16, lane(0));
                [0, 2, 5].forEach((n, i) => { note(i % 2 ? idB : idA, n, t + 1.2 + i * 0.02, 0.26, i % 2 ? b : a); });
                [1.2, 1.4, 1.6].forEach((d) => clap(t + d, 0.2, lane(0)));
                sparkle(t + 1.25, 0.13, lane(0), 5, 6);
            },
            // One says this, the other says that, and then a funny "boing": never a sad sound
            different: (t, o) => {
                slide(150, 80, t + 0.3, 0.18, 0.35, lane(0));
                tune(o.a, t + 0.38, 0.32, L(), 0, 3);
                tune(o.b, t + 0.9, 0.32, R(), -1, 3);
                const g = lane(0);
                const osc = ctx.createOscillator();
                const wave = ctx.createOscillator();
                const depth = ctx.createGain();
                const at = t + 1.45;
                osc.frequency.setValueAtTime(220, at);
                osc.frequency.exponentialRampToValueAtTime(440, at + 0.4);
                wave.frequency.setValueAtTime(18, at);
                wave.frequency.linearRampToValueAtTime(9, at + 0.45);
                depth.gain.setValueAtTime(70, at);
                depth.gain.linearRampToValueAtTime(5, at + 0.45);
                wave.connect(depth);
                depth.connect(osc.frequency);
                osc.connect(env(at, 0.2, 0.01, 0.5, g));
                [osc, wave].forEach((x) => { x.start(at); x.stop(at + 0.6); });
            },
            answer: (t) => { note('marimba', 0, t, 0.24, lane(0)); note('marimba', 4, t + 0.12, 0.24, lane(0)); },
            guess: (t) => sparkle(t + 2.0, 0.24, lane(0), 0, 10),
            badge: (t) => [0, 2, 5].forEach((n, i) => note('carillon', n, t + i * 0.1, 0.15, lane(0))),
            join: (t) => { note('carillon', 4, t, 0.24, lane(0)); note('carillon', 2, t + 0.35, 0.24, lane(0)); },
            bell: (t) => { [1, 2.01, 2.98].forEach((r, i) => slide(294 * r, 293 * r, t, 3 - i * 0.7, 0.24 / (i + 1), lane(0))); },
            save: (t) => { hiss('bandpass', 2600, 1.2, t, 0.03, 0.3, lane(0, true)); hiss('bandpass', 1700, 1.2, t + 0.08, 0.05, 0.3, lane(0, true)); note('kalimba', 4, t + 0.2, 0.22, lane(0)); note('kalimba', 5, t + 0.32, 0.22, lane(0)); },
            // The end of the game: first one, then the other, then a small party
            end: (t, o) => {
                const a = L();
                const b = R();
                tune(o.a, t + 0.1, 0.32, a);
                tune(o.b, t + 0.95, 0.32, b);
                const [idA, notes, beatA] = countryOf(o.a);
                const [idB, , beatB] = countryOf(o.b);
                [1.85, 2.65].forEach((s, k) => {
                    notes.forEach(([n, d]) => { note(idA, n + k, t + s + d, 0.28, a); note(idB, n + 2 + k, t + s + d, 0.25, b); });
                    drum(beatA || 'shaker', t + s, 0.16, lane(0));
                    drum(beatB || 'claps', t + s, 0.13, lane(0));
                });
                [0, 2, 4, 5].forEach((n, i) => note(i % 2 ? idB : idA, n, t + 3.5 + i * 0.03, 0.26, i % 2 ? b : a));
                [3.5, 3.68, 3.86, 4.04].forEach((d) => clap(t + d, 0.18, lane(0)));
                sparkle(t + 3.55, 0.14, lane(0), 5, 9);
            }
        };
        return {
            play: (name, o, at) => { if (SOUNDS[name]) SOUNDS[name](at === undefined ? ctx.currentTime + 0.01 : at, o || {}); },
            names: Object.keys(SOUNDS)
        };
    }

    let ctx = null;
    let live = null;
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

    // A browser only allows sound after a tap, so the first tap switches the sound on
    function wake() {
        if (!on) return;
        try {
            if (!ctx) {
                const Ctx = global.AudioContext || global.webkitAudioContext;
                if (!Ctx) return;
                ctx = new Ctx();
                live = studio(ctx);
            }
            if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
        } catch (e) { live = null; }
    }
    ['pointerdown', 'touchend', 'keydown', 'click'].forEach((e) => document.addEventListener(e, wake, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        const p = document.hidden ? ctx.suspend() : (on ? ctx.resume() : null);
        if (p && p.catch) p.catch(() => {});
    });

    const lastTime = {};
    // wait: seconds until the sound starts
    function play(name, o, wait) {
        if (!on || !live || !ctx || document.hidden) return;
        const now = Date.now();
        if (now - (lastTime[name] || 0) < 60) return;
        lastTime[name] = now;
        const go = () => { try { live.play(name, o, ctx.currentTime + 0.01 + (wait || 0)); } catch (e) {} };
        if (ctx.state === 'running') { go(); return; }
        // The very first tap: the sound system needs a moment
        const p = ctx.resume();
        if (p && p.then) p.then(() => { if (Date.now() - now < 400) go(); }).catch(() => {});
    }

    global.TwoTablesSound = {
        play,
        isOn: () => on,
        setOn: (v) => {
            on = Boolean(v);
            try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
            if (on) wake(); else if (ctx) ctx.suspend().catch(() => {});
        },
        studio,
        countries: Object.keys(COUNTRIES)
    };
})(window);
