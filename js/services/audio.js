/**
 * SlideFlow AI — Local Audio & Narration Preview Service (₹0 Budget)
 *
 * Uses native browser Web Audio API for gentle royalty-free ambient pads,
 * File object URLs for local audio preview, and Web Speech API for optional
 * voiceover preview. Cloud AI TTS & mixed audio/video rendering are planned.
 */

export const AMBIENT_PRESETS = [
  {
    id: 'none',
    name: 'No Background Audio',
    description: 'Silent slide preview.',
    notes: [],
  },
  {
    id: 'calm-blue',
    name: 'Calm Horizon (Synth Pad)',
    description: 'Gentle major-7th ambient chord loop synthesized in your browser.',
    notes: [261.63, 329.63, 392.0, 493.88], // Cmaj7
  },
  {
    id: 'warm-focus',
    name: 'Studio Focus (Soft Pulse)',
    description: 'Relaxed low-register harmonic pad ideal for product walkthroughs.',
    notes: [220.0, 261.63, 329.63, 392.0], // Am7
  },
  {
    id: 'bright-intro',
    name: 'Fresh Start (Airy Chime)',
    description: 'Light, uplifting ambient bed suitable for tutorials and intros.',
    notes: [293.66, 369.99, 440.0, 554.37], // Dmaj7
  },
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
    filter.frequency.value = 620;
    filter.connect(this.masterGain);

    this.oscillators = preset.notes.map((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = idx % 2 === 0 ? -4 : 4;
      gain.gain.value = 0.14 / preset.notes.length;
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      return osc;
    });

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.exponentialRampToValueAtTime(Math.max(0.01, volume * 0.45), now + 0.6);

    this.currentPreset = presetId;
    return true;
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.localAudioEl) {
      this.localAudioEl.volume = this.volume;
    }
    if (this.ctx && this.masterGain && this.currentPreset !== 'none' && this.currentPreset !== 'local') {
      this.masterGain.gain.setTargetAtTime(Math.max(0.001, this.volume * 0.45), this.ctx.currentTime, 0.08);
    }
  }

  loadLocalFile(file) {
    if (this.localAudioUrl) {
      URL.revokeObjectURL(this.localAudioUrl);
    }
    this.localAudioUrl = URL.createObjectURL(file);
    this.localAudioName = file.name;
    this.localAudioEl = new Audio(this.localAudioUrl);
    this.localAudioEl.loop = true;
    this.localAudioEl.volume = this.volume;
    return { name: file.name, url: this.localAudioUrl };
  }

  stop() {
    if (this.localAudioEl) {
      this.localAudioEl.pause();
    }
    if (this.oscillators.length && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
      const old = this.oscillators;
      this.oscillators = [];
      setTimeout(() => {
        old.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // already stopped
          }
        });
      }, 180);
    }
    this.currentPreset = 'none';
  }

  supportsSpeech() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  speakPreview(text, rate = 1) {
    if (!this.supportsSpeech()) return false;
    window.speechSynthesis.cancel();
    const clean = (text || '').trim();
    if (!clean) return false;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = Math.max(0.7, Math.min(1.4, rate));
    utter.lang = 'en-US';
    window.speechSynthesis.speak(utter);
    return true;
  }

  stopSpeech() {
    if (this.supportsSpeech()) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioService = new AudioStudioService();
