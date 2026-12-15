/**
 * SlideFlow AI — Local Audio & Subtle Studio Cues Service
 * Uses native Web Audio API for ambient music beds & refined presentation cues,
 * local file previews, and Web Speech API narration testing.
 */

export const AMBIENT_PRESETS = [
  {
    id: 'none',
    name: 'No Background Audio',
    description: 'Silent slide playback and video export.',
    notes: [],
  },
  {
    id: 'calm-blue',
    name: 'Calm Horizon',
    description: 'Warm major-7th ambient pad ideal for product overviews.',
    notes: [261.63, 329.63, 392.0, 493.88],
  },
  {
    id: 'warm-focus',
    name: 'Studio Focus',
    description: 'Low-register harmonic bed suited for walkthroughs and training.',
    notes: [220.0, 261.63, 329.63, 392.0],
  },
  {
    id: 'bright-intro',
    name: 'Fresh Start',
    description: 'Clean, airy ambient chord bed for launches and intros.',
    notes: [293.66, 369.99, 440.0, 554.37],
  },
  {
    id: 'executive-min',
    name: 'Executive Minimal',
    description: 'Restrained soft fifths bed for briefings and quarterly reviews.',
    notes: [196.0, 293.66, 392.0],
  },
];

export const AUDIO_CUES = [
  { id: 'chime', label: 'Soft Chime', desc: 'Section transition cue' },
  { id: 'pop', label: 'Subtle Click', desc: 'Clean bullet reveal cue' },
  { id: 'chapter', label: 'Chapter Tone', desc: 'Warm two-note divider' },
  { id: 'resolve', label: 'Closing Chord', desc: 'Balanced outro resolve' },
];

class AudioStudioService {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.oscillators = [];
    this.currentPreset = 'none';
    this.volume = 0.35;
    this.localAudioUrl = null;
    this.localAudioName = '';
    this.localAudioEl = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playPreset(presetId, volume = this.volume) {
    this.stop();
    this.volume = volume;
    if (presetId === 'none') return false;

    if (presetId === 'local' && this.localAudioEl) {
      this.localAudioEl.volume = Math.max(0, Math.min(1, volume));
      this.localAudioEl.currentTime = 0;
      this.localAudioEl.play().catch(() => {});
      this.currentPreset = 'local';
      return true;
    }

    const preset = AMBIENT_PRESETS.find((p) => p.id === presetId);
    if (!preset || !preset.notes.length) return false;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 580;
    filter.connect(this.masterGain);

    this.oscillators = preset.notes.map((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = idx % 2 === 0 ? -3 : 3;
      gain.gain.value = 0.14 / preset.notes.length;
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      return osc;
    });

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.42), now + 0.6);

    this.currentPreset = presetId;
    return true;
  }

  playCue(cueId) {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const now = ctx.currentTime;
    const vol = Math.max(0.05, this.volume * 0.4);

    const tone = (freq, start, dur, type = 'sine', peak = vol) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (cueId === 'chime') {
      tone(880, now, 0.5, 'sine', vol * 0.65);
      tone(1318.5, now, 0.35, 'sine', vol * 0.25);
    } else if (cueId === 'pop') {
      tone(420, now, 0.08, 'triangle', vol * 0.5);
    } else if (cueId === 'chapter') {
      tone(440, now, 0.28, 'sine', vol * 0.5);
      tone(554.37, now + 0.14, 0.42, 'sine', vol * 0.55);
    } else if (cueId === 'resolve') {
      [261.63, 329.63, 392.0, 523.25].forEach((f, i) => {
        tone(f, now + i * 0.05, 0.75, 'sine', vol * 0.36);
      });
    }
    return true;
  }

  createExportAudioTrack(presetId, volume = 0.28) {
    const preset = AMBIENT_PRESETS.find((p) => p.id === presetId);
    if (!preset || !preset.notes.length) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const dest = ctx.createMediaStreamDestination();
      const gainNode = ctx.createGain();
      gainNode.gain.value = Math.max(0.02, volume * 0.26);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 580;
      filter.connect(gainNode);
      gainNode.connect(dest);

      const oscs = preset.notes.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        g.gain.value = 0.2 / preset.notes.length;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        return osc;
      });

      return {
        stream: dest.stream,
        cleanup: () => {
          oscs.forEach((o) => { try { o.stop(); } catch {} });
          ctx.close().catch(() => {});
        },
      };
    } catch {
      return null;
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.localAudioEl) this.localAudioEl.volume = this.volume;
    if (this.ctx && this.masterGain && this.currentPreset !== 'none' && this.currentPreset !== 'local') {
      this.masterGain.gain.setTargetAtTime(Math.max(0.001, this.volume * 0.42), this.ctx.currentTime, 0.08);
    }
  }

  loadLocalFile(file) {
    if (this.localAudioUrl) URL.revokeObjectURL(this.localAudioUrl);
    this.localAudioUrl = URL.createObjectURL(file);
    this.localAudioName = file.name;
    this.localAudioEl = new Audio(this.localAudioUrl);
    this.localAudioEl.loop = true;
    this.localAudioEl.volume = this.volume;
    return { name: file.name, url: this.localAudioUrl };
  }

  stop() {
    if (this.localAudioEl) this.localAudioEl.pause();
    if (this.oscillators.length && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
      const old = this.oscillators;
      this.oscillators = [];
      setTimeout(() => {
        old.forEach((osc) => {
          try { osc.stop(); osc.disconnect(); } catch {}
        });
      }, 180);
    }
    this.currentPreset = 'none';
  }

  supportsSpeech() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getVoices() {
    if (!this.supportsSpeech()) return [];
    return window.speechSynthesis.getVoices().slice(0, 24);
  }

  speakPreview(text, rate = 1, voiceName = '') {
    if (!this.supportsSpeech()) return false;
    window.speechSynthesis.cancel();
    const clean = (text || '').trim();
    if (!clean) return false;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = Math.max(0.7, Math.min(1.4, rate));
    if (voiceName) {
      const match = window.speechSynthesis.getVoices().find((v) => v.name === voiceName);
      if (match) utter.voice = match;
    } else {
      utter.lang = 'en-US';
    }
    window.speechSynthesis.speak(utter);
    return true;
  }

  stopSpeech() {
    if (this.supportsSpeech()) window.speechSynthesis.cancel();
  }
}

export const audioService = new AudioStudioService();
