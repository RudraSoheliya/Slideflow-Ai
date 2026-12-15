/**
 * SlideFlow AI — Studio Configuration, Phase 3 Motion, Brand Kits & Deck Analytics
 * Completely free, local-first studio definitions (no external dependencies).
 */

export const TAG_PRESETS = [
  { id: '', label: 'None' },
  { id: 'KEY INSIGHT', label: 'Key Insight' },
  { id: 'MILESTONE', label: 'Milestone' },
  { id: 'ACTION ITEM', label: 'Action Item' },
  { id: 'NEW RELEASE', label: 'New Release' },
  { id: 'CONFIDENTIAL', label: 'Confidential' },
  { id: 'DRAFT', label: 'Draft' },
];

export const FONT_OPTIONS = [
  { id: 'sans', label: 'Modern Sans' },
  { id: 'serif', label: 'Editorial Serif' },
  { id: 'geometric', label: 'Clean Geometric' },
  { id: 'mono', label: 'Tech Monospace' },
];

export const BG_STYLES = [
  { id: 'orb', label: 'Soft Accent Orb' },
  { id: 'dots', label: 'Subtle Dot Grid' },
  { id: 'stripes', label: 'Fine Diagonal Lines' },
  { id: 'clean', label: 'Minimal Flat' },
];

export const TRANSITION_OPTIONS = [
  { id: 'fade', label: 'Smooth Fade' },
  { id: 'slide', label: 'Slide Left' },
  { id: 'zoom', label: 'Gentle Zoom' },
  { id: 'wipe', label: 'Horizontal Wipe' },
  { id: 'rise', label: 'Soft Rise' },
  { id: 'blur', label: 'Cross Dissolve' },
];

export const MOTION_PRESETS = [
  { id: 'none', label: 'Static (None)' },
  { id: 'stagger', label: 'Staggered Reveal' },
  { id: 'kinetic', label: 'Kinetic Title' },
  { id: 'cascade', label: 'Slide-Up Cascade' },
  { id: 'focus', label: 'Scale Focus' },
];

export const MOTION_SPEEDS = [
  { id: 'fast', label: 'Fast (0.4s)', ms: 400 },
  { id: 'balanced', label: 'Balanced (0.7s)', ms: 700 },
  { id: 'cinematic', label: 'Cinematic (1.1s)', ms: 1100 },
];

export const KEN_BURNS_OPTIONS = [
  { id: 'none', label: 'No Camera Motion' },
  { id: 'zoom-in', label: 'Slow Zoom In' },
  { id: 'zoom-out', label: 'Slow Zoom Out' },
  { id: 'pan-right', label: 'Gentle Pan Right' },
];

export const CUE_SELECT_OPTIONS = [
  { id: 'none', label: 'No Cue' },
  { id: 'chime', label: 'Soft Chime' },
  { id: 'pop', label: 'Subtle Click' },
  { id: 'chapter', label: 'Chapter Tone' },
  { id: 'resolve', label: 'Closing Chord' },
];

export const ASPECT_RATIOS = [
  { id: '16:9', label: '16:9 Landscape', width: 1280, height: 720, css: '16 / 9' },
  { id: '1:1', label: '1:1 Square', width: 1080, height: 1080, css: '1 / 1' },
  { id: '9:16', label: '9:16 Vertical', width: 720, height: 1280, css: '9 / 16' },
];

export const DEFAULT_BRAND_KITS = [
  {
    id: 'bk-royal',
    name: 'SlideFlow Royal',
    theme: 'royal',
    customAccent: '#2563EB',
    font: 'sans',
    bgStyle: 'orb',
    footerLabel: 'SlideFlow Studio',
    builtIn: true,
  },
  {
    id: 'bk-midnight',
    name: 'Executive Navy',
    theme: 'midnight',
    customAccent: '#60A5FA',
    font: 'geometric',
    bgStyle: 'dots',
    footerLabel: 'Executive Briefing',
    builtIn: true,
  },
  {
    id: 'bk-emerald',
    name: 'Studio Teal',
    theme: 'emerald',
    customAccent: '#0D9488',
    font: 'serif',
    bgStyle: 'clean',
    footerLabel: 'Product Team',
    builtIn: true,
  },
];

export const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + K', desc: 'Open Quick Command Palette' },
  { keys: 'Ctrl / Cmd + Z', desc: 'Undo last edit' },
  { keys: 'Ctrl / Cmd + Shift + Z', desc: 'Redo change' },
  { keys: 'Arrow Left / Right', desc: 'Navigate slides in Presenter Mode' },
  { keys: 'Space', desc: 'Advance slide in Presenter Mode' },
  { keys: 'Esc', desc: 'Close modal or exit Presenter Mode' },
];

export function estimateReadingSeconds(text, wpm = 140) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  if (!words) return 0;
  return Math.max(2, Math.round((words / wpm) * 60));
}

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function getSlideCaptionText(slide, fromNotesFallback = true) {
  if (slide?.caption && slide.caption.trim()) return slide.caption.trim();
  if (fromNotesFallback && slide?.notes && slide.notes.trim()) return slide.notes.trim();
  return '';
}

export function formatSrtTime(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

/**
 * Analyzes a presentation deck for pacing, clarity, captions, and review comments.
 */
export function analyzeDeck(project) {
  const slides = project?.slides || [];
  let totalWords = 0;
  let totalDuration = 0;
  let missingNotes = 0;
  let longTitles = 0;
  let hasVisuals = 0;
  let openComments = 0;
  let captionedSlides = 0;

  slides.forEach((s) => {
    const slideText = [
      s.kicker, s.title, s.subtitle,
      ...(s.bullets || []),
      s.colLeftTitle, s.colLeftBody, s.colRightTitle, s.colRightBody,
    ].join(' ');
    totalWords += countWords(slideText);
    totalDuration += Number(s.duration) || project.defaultDuration || 4;
    if (!s.notes || !s.notes.trim()) missingNotes += 1;
    if ((s.title || '').length > 58) longTitles += 1;
    if (s.imageUrl || (s.visual && s.visual !== 'none')) hasVisuals += 1;
    if (getSlideCaptionText(s, Boolean(project?.captionsFromNotes))) captionedSlides += 1;
    if (Array.isArray(s.comments)) {
      openComments += s.comments.filter((c) => !c.resolved).length;
    }
  });

  const avgWords = slides.length ? Math.round(totalWords / slides.length) : 0;
  const tips = [];
  if (openComments > 0) {
    tips.push(`${openComments} open review comment${openComments === 1 ? '' : 's'} to resolve.`);
  }
  if (missingNotes > 0) {
    tips.push(`${missingNotes} slide${missingNotes === 1 ? '' : 's'} missing speaker notes.`);
  }
  if (longTitles > 0) {
    tips.push(`${longTitles} heading${longTitles === 1 ? ' exceeds' : 's exceed'} 58 characters — shorter titles read faster in video.`);
  }
  if (avgWords > 45) {
    tips.push(`Average density is ${avgWords} words/slide. Aim for under 40 for cleaner video pacing.`);
  }
  if (!tips.length) {
    tips.push('Deck pacing, headline length, captions, and speaker notes all look well balanced.');
  }

  return {
    slideCount: slides.length,
    totalWords,
    avgWords,
    totalDuration,
    missingNotes,
    longTitles,
    hasVisuals,
    openComments,
    captionedSlides,
    tips,
  };
}
