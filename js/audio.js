/**
 * Procedural multi-movement music engine (Tone.js).
 * Cycles through 4 distinct movements with evolving chords, arpeggios,
 * basslines, and light percussion so playback stays less repetitive.
 */
const Sound = {
    muted: false,
    initialized: false,
    musicStarted: false,
    trackMode: 'auto', // 'auto' | '0' | '1' | '2' | '3'
    currentMovement: 0,
    barCount: 0,
    synth: null,
    metal: null,
    pad: null,
    arp: null,
    bass: null,
    kick: null,
    mainLoop: null,

    movements: [
        {
            name: 'Brass Waltz',
            bpm: 92,
            chords: [
                ['C4', 'E4', 'G4', 'B4'],
                ['A3', 'C4', 'E4', 'G4'],
                ['D4', 'F4', 'A4', 'C5'],
                ['G3', 'B3', 'D4', 'F4']
            ],
            arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
            bassNotes: ['C2', 'A1', 'D2', 'G1'],
            wave: 'triangle'
        },
        {
            name: 'Neon Pendulum',
            bpm: 112,
            chords: [
                ['F3', 'A3', 'C4', 'E4'],
                ['G3', 'B3', 'D4', 'F4'],
                ['E3', 'G3', 'B3', 'D4'],
                ['A3', 'C4', 'E4', 'G4']
            ],
            arpPattern: [0, 2, 1, 3, 0, 3, 2, 1],
            bassNotes: ['F1', 'G1', 'E1', 'A1'],
            wave: 'sawtooth'
        },
        {
            name: 'Tourbillon Drift',
            bpm: 78,
            chords: [
                ['D4', 'F4', 'A4', 'E5'],
                ['B3', 'D4', 'F4', 'A4'],
                ['G3', 'Bb3', 'D4', 'F4'],
                ['A3', 'C#4', 'E4', 'G4']
            ],
            arpPattern: [3, 2, 1, 0, 2, 3, 1, 0],
            bassNotes: ['D2', 'B1', 'G1', 'A1'],
            wave: 'sine'
        },
        {
            name: 'Pulsar March',
            bpm: 122,
            chords: [
                ['E4', 'G4', 'B4', 'D5'],
                ['C4', 'E4', 'G4', 'B4'],
                ['A3', 'C4', 'E4', 'G4'],
                ['B3', 'D#4', 'F#4', 'A4']
            ],
            arpPattern: [0, 1, 3, 1, 2, 3, 2, 0],
            bassNotes: ['E2', 'C2', 'A1', 'B1'],
            wave: 'square'
        }
    ],

    init() {
        if (this.initialized) return;
        try {
            this.synth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'triangle' },
                envelope: { attack: 0.005, decay: 0.12, sustain: 0.05, release: 0.2 }
            }).toDestination();
            this.synth.volume.value = -10;

            this.metal = new Tone.MembraneSynth().toDestination();
            this.metal.volume.value = -14;

            this.pad = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'sine' },
                envelope: { attack: 0.18, decay: 0.5, sustain: 0.35, release: 1.1 }
            }).toDestination();
            this.pad.volume.value = -24;

            this.arp = new Tone.Synth({
                oscillator: { type: 'triangle' },
                envelope: { attack: 0.01, decay: 0.14, sustain: 0.02, release: 0.18 }
            }).toDestination();
            this.arp.volume.value = -23;

            this.bass = new Tone.Synth({
                oscillator: { type: 'sine' },
                envelope: { attack: 0.02, decay: 0.3, sustain: 0.2, release: 0.4 }
            }).toDestination();
            this.bass.volume.value = -18;

            this.kick = new Tone.MembraneSynth({
                pitchDecay: 0.03,
                octaves: 4,
                envelope: { attack: 0.001, decay: 0.14, sustain: 0 }
            }).toDestination();
            this.kick.volume.value = -26;

            let step = 0;
            this.mainLoop = new Tone.Loop(time => {
                if (this.muted) return;
                const idx = this.trackMode === 'auto'
                    ? this.currentMovement
                    : Number(this.trackMode) % this.movements.length;
                const mov = this.movements[idx];
                const bar = Math.floor(step / 8);
                const chordIdx = bar % mov.chords.length;
                const chord = mov.chords[chordIdx];

                Tone.Transport.bpm.rampTo(mov.bpm, 0.8);
                this.arp.oscillator.type = mov.wave;

                // Soft pad every 8 steps (1 bar)
                if (step % 8 === 0) {
                    this.pad.triggerAttackRelease(chord.slice(0, 3), '1m', time);
                    this.bass.triggerAttackRelease(mov.bassNotes[chordIdx], '2n', time);
                    this.barCount++;
                    if (this.trackMode === 'auto' && this.barCount % 8 === 0) {
                        this.currentMovement = (this.currentMovement + 1) % this.movements.length;
                        this.updateLabel();
                    }
                }

                // Arpeggiated note with slight variation
                const patIdx = mov.arpPattern[step % mov.arpPattern.length];
                const note = chord[patIdx];
                if (Math.random() > 0.12) {
                    this.arp.triggerAttackRelease(note, '16n', time);
                }

                // Subtle clockwork pulse on beats
                if (step % 2 === 0 && (idx === 1 || idx === 3)) {
                    this.kick.triggerAttackRelease('C1', '32n', time);
                }

                step++;
            }, '8n');

            this.initialized = true;
            this.updateLabel();
        } catch (e) {}
    },

    updateLabel() {
        const el = document.getElementById('track-label');
        if (!el) return;
        if (this.trackMode === 'auto') {
            el.textContent = `AUTO:${this.movements[this.currentMovement].name.split(' ')[0].toUpperCase()}`;
        } else {
            const m = this.movements[Number(this.trackMode) % this.movements.length];
            el.textContent = m.name.split(' ')[0].toUpperCase();
        }
    },

    cycleTrack() {
        if (this.trackMode === 'auto') this.trackMode = '0';
        else {
            const next = Number(this.trackMode) + 1;
            this.trackMode = next >= this.movements.length ? 'auto' : String(next);
        }
        this.updateLabel();
        this.playUpgrade();
    },

    startMusic() {
        if (this.musicStarted || this.muted) return;
        this.init();
        try {
            Tone.start();
            Tone.Transport.bpm.value = this.movements[0].bpm;
            if (this.mainLoop) this.mainLoop.start(0);
            Tone.Transport.start();
            this.musicStarted = true;
        } catch (e) {}
    },

    playClick() {
        if (this.muted) return;
        this.startMusic();
        try { this.metal?.triggerAttackRelease('C2', '32n'); } catch (e) {}
    },

    playCash() {
        if (this.muted) return;
        this.startMusic();
        try {
            const now = Tone.now();
            this.synth?.triggerAttackRelease('E5', '16n', now);
            this.synth?.triggerAttackRelease('A5', '16n', now + 0.07);
            this.synth?.triggerAttackRelease('C6', '8n', now + 0.14);
        } catch (e) {}
    },

    playUpgrade() {
        if (this.muted) return;
        this.startMusic();
        try {
            const now = Tone.now();
            this.synth?.triggerAttackRelease('G4', '16n', now);
            this.synth?.triggerAttackRelease('B4', '16n', now + 0.06);
            this.synth?.triggerAttackRelease('D5', '8n', now + 0.12);
        } catch (e) {}
    },

    playError() {
        if (this.muted) return;
        this.startMusic();
        try { this.synth?.triggerAttackRelease('F2', '16n'); } catch (e) {}
    }
};
