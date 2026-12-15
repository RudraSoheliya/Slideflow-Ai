/**
 * SlideFlow AI — Client-Side Export Service
 *
 * Supported exports:
 *   1. MP4 Video (Beta) via HTML5 Canvas + MediaRecorder (H.264/MP4 where supported by browser)
 *   2. WebM Video (Beta) via HTML5 Canvas + MediaRecorder + optional ambient synth mix
 *   3. Aspect-Aware PNG Slide Frame (1280×720 / 1080×1080 / 720×1280)
 *   4. Markdown Narration Script (.md)
 *   5. JSON Project Backup
 *
 * Note: Server-rendered 1080p MP4 with neural AI voiceovers is planned for Phase 2.
 */

import { THEMES } from '../data/templates.js';
import { ASPECT_RATIOS, formatSrtTime, getSlideCaptionText } from './studio.js';
import { downloadBlob, slugify } from '../utils/helpers.js';
import { audioService } from './audio.js';

const FONT_MAP = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", serif',
  geometric: '"Avenir Next", "Century Gothic", "Trebuchet MS", system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

function canRecordCanvas() {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  );
}

export function pickBestMp4Mime(withAudio = false) {
  if (!canRecordCanvas() || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  const candidates = withAudio
    ? [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1.42001f,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4;codecs=avc1.42E01E,opus',
        'video/mp4;codecs=avc1,opus',
        'video/mp4;codecs=vp9,opus',
        'video/mp4',
      ]
    : [
        'video/mp4;codecs=avc1.42E01E',
        'video/mp4;codecs=avc1.42001f',
        'video/mp4;codecs=avc1',
        'video/mp4',
      ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

export function pickBestWebMMime() {
  if (!canRecordCanvas() || typeof MediaRecorder.isTypeSupported !== 'function') return 'video/webm';
  return MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';
}

export function supportsMp4Export() {
  return Boolean(pickBestMp4Mime(false));
}

export function supportsWebMExport() {
  return canRecordCanvas();
}

export function exportProjectJson(project) {
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  downloadBlob(blob, `${slugify(project.title)}.slideflow.json`);
}

export function exportBrandKitJson(kit) {
  const payload = JSON.stringify({
    type: 'slideflow-brand-kit',
    version: 1,
    kit: {
      name: kit.name,
      theme: kit.theme,
      customAccent: kit.customAccent || '',
      font: kit.font || 'sans',
      bgStyle: kit.bgStyle || 'orb',
      footerLabel: kit.footerLabel || '',
    },
  }, null, 2);
  downloadBlob(new Blob([payload], { type: 'application/json' }), `${slugify(kit.name || 'brand-kit')}.brandkit.json`);
}

export function exportReviewPackJson(project) {
  const slides = (project.slides || [])
    .map((s, idx) => ({
      slideIndex: idx,
      slideTitle: s.title || `Slide ${idx + 1}`,
      comments: Array.isArray(s.comments) ? s.comments : [],
    }))
    .filter((s) => s.comments.length > 0);
  const payload = JSON.stringify({
    type: 'slideflow-review-pack',
    version: 1,
    projectTitle: project.title,
    exportedAt: new Date().toISOString(),
    slides,
  }, null, 2);
  downloadBlob(new Blob([payload], { type: 'application/json' }), `${slugify(project.title)}.review.json`);
}

export function exportSrtCaptions(project) {
  let cursor = 0;
  const blocks = [];
  let cueIndex = 1;
  (project.slides || []).forEach((s) => {
    const dur = Math.max(1.5, Number(s.duration) || project.defaultDuration || 4);
    const caption = getSlideCaptionText(s, project.captionsFromNotes !== false);
    if (caption) {
      blocks.push(`${cueIndex}\n${formatSrtTime(cursor)} --> ${formatSrtTime(cursor + dur)}\n${caption}\n`);
      cueIndex += 1;
    }
    cursor += dur;
  });
  if (!blocks.length) {
    blocks.push(`1\n00:00:00,000 --> 00:00:04,000\nAdd captions or speaker notes to slides to populate subtitles.\n`);
  }
  const blob = new Blob([blocks.join('\n')], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, `${slugify(project.title)}.srt`);
}

export function exportMarkdownScript(project) {
  const lines = [
    `# ${project.title}`,
    '',
    `> Exported from SlideFlow AI · ${project.slides.length} slides`,
    '',
  ];
  project.slides.forEach((s, i) => {
    lines.push(`## Slide ${i + 1}: ${s.title || 'Untitled'}`);
    if (s.kicker) lines.push(`*${s.kicker}*`);
    if (s.subtitle) lines.push('', s.subtitle);
    if (s.bullets && s.bullets.length) {
      lines.push('');
      s.bullets.forEach((b) => lines.push(`- ${b}`));
    }
    if (s.layout === 'stats' && s.stats?.length) {
      lines.push('');
      s.stats.forEach((st) => lines.push(`- **${st.value}** — ${st.label}`));
    }
    if (s.layout === 'two-col') {
      lines.push('', `**${s.colLeftTitle}:** ${s.colLeftBody}`);
      lines.push(`**${s.colRightTitle}:** ${s.colRightBody}`);
    }
    if (s.notes && s.notes.trim()) {
      lines.push('', `**Speaker Notes:** ${s.notes.trim()}`);
    }
    lines.push('', '---', '');
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `${slugify(project.title)}-script.md`);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        const rest = words.slice(i + 1).join(' ');
        if (rest) line = `${line.slice(0, 46)}…`;
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function drawCanvasVisualPreset(ctx, preset, x, y, w, h, accent) {
  ctx.save();
  ctx.fillStyle = '#EFF6FF';
  ctx.strokeStyle = 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  if (preset === 'chart') {
    const bars = [0.32, 0.5, 0.65, 0.85];
    bars.forEach((pct, i) => {
      const bw = w * 0.12;
      const bx = x + w * (0.16 + i * 0.19);
      const bh = h * 0.62 * pct;
      ctx.fillStyle = i === 3 ? accent : '#93C5FD';
      ctx.beginPath();
      ctx.roundRect(bx, y + h * 0.82 - bh, bw, bh, 8);
      ctx.fill();
    });
  } else if (preset === 'wave') {
    const hs = [0.28, 0.55, 0.82, 0.45, 0.9, 0.62, 0.38, 0.72, 0.3];
    hs.forEach((pct, i) => {
      const bx = x + w * (0.14 + i * 0.086);
      const bh = h * 0.68 * pct;
      ctx.fillStyle = i % 2 === 0 ? accent : '#60A5FA';
      ctx.beginPath();
      ctx.roundRect(bx, y + (h - bh) / 2, w * 0.045, bh, 6);
      ctx.fill();
    });
  } else if (preset === 'spark') {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.fillStyle = '#DBEAFE';
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.24);
    ctx.lineTo(cx + h * 0.07, cy - h * 0.07);
    ctx.lineTo(cx + h * 0.24, cy);
    ctx.lineTo(cx + h * 0.07, cy + h * 0.07);
    ctx.lineTo(cx, cy + h * 0.24);
    ctx.lineTo(cx - h * 0.07, cy + h * 0.07);
    ctx.lineTo(cx - h * 0.24, cy);
    ctx.lineTo(cx - h * 0.07, cy - h * 0.07);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#BFDBFE';
    ctx.beginPath(); ctx.roundRect(x + w * 0.16, y + h * 0.2, w * 0.56, h * 0.48, 12); ctx.fill();
    ctx.fillStyle = '#60A5FA';
    ctx.beginPath(); ctx.roundRect(x + w * 0.23, y + h * 0.28, w * 0.56, h * 0.48, 12); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(x + w * 0.3, y + h * 0.36, w * 0.56, h * 0.48, 12); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.roundRect(x + w * 0.37, y + h * 0.46, w * 0.24, h * 0.06, 5); ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.roundRect(x + w * 0.37, y + h * 0.57, w * 0.38, h * 0.04, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + w * 0.37, y + h * 0.65, w * 0.3, h * 0.04, 4); ctx.fill();
  }
  ctx.restore();
}

export function drawSlideToCanvas(ctx, slide, project, slideNumber = 1, outW = 1280, outH = 720, loadedImg = null) {
  const theme = THEMES[project.theme] || THEMES.royal;
  const accent = project.customAccent || theme.accent;
  const fontFam = FONT_MAP[project.font] || FONT_MAP.sans;

  // Fill outer frame background cleanly for 1:1 / 9:16 exports
  const bgGrad = ctx.createLinearGradient(0, 0, outW, outH);
  bgGrad.addColorStop(0, theme.bgFlat || '#FFFFFF');
  bgGrad.addColorStop(1, theme.bgFlat2 || '#EFF6FF');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, outW, outH);

  // Fit 1280×720 virtual slide coordinate space proportionally inside output frame
  const baseW = 1280;
  const baseH = 720;
  const scale = Math.min(outW / baseW, outH / baseH);
  const offsetX = (outW - baseW * scale) / 2;
  const offsetY = (outH - baseH * scale) / 2;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  const width = baseW;
  const height = baseH;

  const bgStyle = project.bgStyle || 'orb';
  if (bgStyle === 'orb') {
    ctx.save();
    ctx.globalAlpha = 0.11;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(width * 0.94, height * 0.08, 280, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (bgStyle === 'dots') {
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = accent;
    for (let dx = 28; dx < width; dx += 44) {
      for (let dy = 28; dy < height; dy += 44) {
        ctx.beginPath(); ctx.arc(dx, dy, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Optional Professional Tag Pill
  if (slide.sticker) {
    ctx.save();
    ctx.font = `700 15px ${fontFam}`;
    const tw = Math.max(110, ctx.measureText(slide.sticker).width + 36);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(width - 96 - tw, 56, tw, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slide.sticker, width - 96 - tw / 2, 74);
    ctx.restore();
  }

  const isSplit = slide.layout === 'split';
  const centered = !isSplit && (slide.align === 'center' || slide.layout === 'center' || slide.layout === 'quote' || slide.layout === 'stats');
  const startX = centered ? width / 2 : 96;
  const maxWidth = isSplit ? 610 : centered ? 920 : 1040;
  ctx.textAlign = centered ? 'center' : 'left';
  ctx.textBaseline = 'top';

  let cursorY = 128;
  ctx.fillStyle = accent;
  const barX = centered ? width / 2 - 28 : 96;
  ctx.beginPath();
  ctx.roundRect(barX, cursorY, 56, 6, 3);
  ctx.fill();
  cursorY += 30;

  if (slide.kicker) {
    ctx.fillStyle = accent;
    ctx.font = `700 21px ${fontFam}`;
    ctx.fillText(slide.kicker.toUpperCase(), startX, cursorY);
    cursorY += 44;
  }

  ctx.fillStyle = theme.heading;
  const titleSize = slide.scale === 'compact' ? 44 : slide.scale === 'bold' ? 60 : (isSplit ? 48 : 54);
  ctx.font = `800 ${titleSize}px ${fontFam}`;
  cursorY = wrapCanvasText(ctx, slide.title || 'Untitled Slide', startX, cursorY, maxWidth, titleSize * 1.18, 3);
  cursorY += 14;

  if (slide.subtitle) {
    ctx.fillStyle = theme.body;
    ctx.font = `400 ${isSplit ? 25 : 27}px ${fontFam}`;
    cursorY = wrapCanvasText(ctx, slide.subtitle, startX, cursorY, maxWidth, 38, 3);
    cursorY += 18;
  }

  if (slide.bullets && slide.bullets.length && slide.layout !== 'stats' && slide.layout !== 'two-col') {
    ctx.textAlign = 'left';
    ctx.font = `500 ${isSplit ? 23 : 25}px ${fontFam}`;
    slide.bullets.slice(0, 4).forEach((b) => {
      const bx = centered ? 220 : 96;
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(bx + 8, cursorY + 13, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = theme.body;
      cursorY = wrapCanvasText(ctx, b, bx + 28, cursorY, isSplit ? 580 : 920, 34, 2) + 8;
    });
  }

  if (isSplit) {
    const vx = 760, vy = 190, vw = 424, vh = 320;
    if (loadedImg) {
      ctx.save();
      ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, 20); ctx.clip();
      ctx.drawImage(loadedImg, vx, vy, vw, vh);
      ctx.restore();
    } else {
      drawCanvasVisualPreset(ctx, slide.visual || 'slides', vx, vy, vw, vh, accent);
    }
  }

  if (slide.layout === 'stats' && Array.isArray(slide.stats) && slide.stats.length) {
    const gap = 28, cardW = (1088 - gap * 2) / 3, cardY = Math.max(cursorY + 20, 415);
    slide.stats.slice(0, 3).forEach((st, idx) => {
      const x = 96 + idx * (cardW + gap);
      ctx.fillStyle = theme.dark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, cardY, cardW, 152, 18); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `800 44px ${fontFam}`;
      ctx.fillText(String(st.value || '—'), x + cardW / 2, cardY + 34);
      ctx.fillStyle = theme.dark ? '#E2E8F0' : theme.body;
      ctx.font = `500 20px ${fontFam}`;
      ctx.fillText(String(st.label || ''), x + cardW / 2, cardY + 96);
    });
  }

  if (slide.layout === 'two-col') {
    const gap = 36, cardW = (1088 - gap) / 2, cardY = Math.max(cursorY + 12, 385);
    [
      { t: slide.colLeftTitle || 'Column 1', b: slide.colLeftBody || '' },
      { t: slide.colRightTitle || 'Column 2', b: slide.colRightBody || '' },
    ].forEach((col, idx) => {
      const x = 96 + idx * (cardW + gap);
      ctx.fillStyle = theme.dark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.88)';
      ctx.beginPath(); ctx.roundRect(x, cardY, cardW, 200, 18); ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = theme.heading;
      ctx.font = `700 26px ${fontFam}`;
      ctx.fillText(col.t, x + 28, cardY + 30);
      ctx.fillStyle = theme.dark ? '#CBD5E1' : theme.body;
      ctx.font = `400 21px ${fontFam}`;
      wrapCanvasText(ctx, col.b, x + 28, cardY + 76, cardW - 56, 30, 4);
    });
  }

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.body;
  ctx.globalAlpha = 0.65;
  ctx.font = `500 18px ${fontFam}`;
  ctx.fillText(`${project.title} · SlideFlow AI`, 96, height - 54);
  ctx.textAlign = 'right';
  ctx.fillText(`Slide ${slideNumber} / ${project.slides.length}`, width - 96, height - 54);
  ctx.restore();

  ctx.restore();
}

function loadImageIfPresent(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getDimensions(project) {
  const ratio = ASPECT_RATIOS.find((r) => r.id === project.aspectRatio) || ASPECT_RATIOS[0];
  return { width: ratio.width, height: ratio.height };
}

export async function exportSlidePng(slide, project, slideNumber = 1) {
  const proj = typeof project === 'string'
    ? { theme: project, title: 'Slide', slides: [slide], aspectRatio: '16:9' }
    : project;
  const { width, height } = getDimensions(proj);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = await loadImageIfPresent(slide.imageUrl);
  drawSlideToCanvas(ctx, slide, proj, slideNumber, width, height, img);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `${slugify(proj.title)}-slide-${slideNumber}.png`);
        resolve(true);
      } else {
        resolve(false);
      }
    }, 'image/png');
  });
}

function drawKenBurnsFrame(ctx, srcCanvas, width, height, mode, progress) {
  if (!mode || mode === 'none') {
    ctx.drawImage(srcCanvas, 0, 0);
    return;
  }
  const p = Math.max(0, Math.min(1, progress));
  ctx.save();
  if (mode === 'zoom-in') {
    const scale = 1 + p * 0.08;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(srcCanvas, -width / 2, -height / 2);
  } else if (mode === 'zoom-out') {
    const scale = 1.08 - p * 0.08;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(srcCanvas, -width / 2, -height / 2);
  } else if (mode === 'pan-right') {
    const scale = 1.06;
    const dx = -width * 0.03 + p * (width * 0.06);
    ctx.translate(width / 2 + dx, height / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(srcCanvas, -width / 2, -height / 2);
  } else {
    ctx.drawImage(srcCanvas, 0, 0);
  }
  ctx.restore();
}

function drawCaptionOverlay(ctx, text, width, height) {
  if (!text) return;
  const maxChars = width < 800 ? 52 : 84;
  const clipped = text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
  const fontSize = Math.max(18, Math.round(height * 0.034));
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const textW = Math.min(width - 96, ctx.measureText(clipped).width);
  const boxW = textW + 40;
  const boxH = fontSize + 24;
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - Math.round(height * 0.075);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
  } else {
    ctx.fillRect(boxX, boxY, boxW, boxH);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipped, width / 2, boxY + boxH / 2 + 1, width - 110);
  ctx.restore();
}

async function recordSlidesVideo(project, { format = 'mp4', onProgress } = {}) {
  const isMp4 = format === 'mp4';
  if (isMp4 && !supportsMp4Export()) {
    throw new Error('Native MP4 recording is not supported in this browser. Try Chrome, Edge, Safari, or use WebM export.');
  }
  if (!isMp4 && !supportsWebMExport()) {
    throw new Error('Video recording is not supported in this browser.');
  }

  const { width, height } = getDimensions(project);
  const fps = 25;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const renderedSlides = [];
  for (let i = 0; i < project.slides.length; i += 1) {
    const s = project.slides[i];
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const img = await loadImageIfPresent(s.imageUrl);
    drawSlideToCanvas(off.getContext('2d'), s, project, i + 1, width, height, img);
    const captionText = project.showCaptions ? getSlideCaptionText(s, project.captionsFromNotes !== false) : '';
    renderedSlides.push({
      canvas: off,
      duration: Math.max(1.5, Number(s.duration) || project.defaultDuration || 3),
      kenBurns: s.kenBurns || 'none',
      caption: captionText,
    });
  }

  const videoStream = canvas.captureStream(fps);
  let audioMix = null;
  const combinedTracks = [...videoStream.getVideoTracks()];

  if (project.audioPreset && project.audioPreset !== 'none' && project.audioPreset !== 'local') {
    audioMix = audioService.createExportAudioTrack(project.audioPreset, project.audioVolume ?? 0.35);
    if (audioMix) combinedTracks.push(...audioMix.stream.getAudioTracks());
  }

  const hasAudio = Boolean(audioMix);
  const mimeType = isMp4 ? pickBestMp4Mime(hasAudio) : pickBestWebMMime();
  if (!mimeType) {
    audioMix?.cleanup();
    throw new Error('Your browser could not initialize a compatible MP4 encoder.');
  }

  const combinedStream = new MediaStream(combinedTracks);
  const recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_800_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  const baseType = isMp4 ? 'video/mp4' : 'video/webm';
  const ext = isMp4 ? 'mp4' : 'webm';
  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => {
      audioMix?.cleanup();
      const blob = new Blob(chunks, { type: recorder.mimeType || baseType });
      downloadBlob(blob, `${slugify(project.title)}.${ext}`);
      resolve({ ok: true, mimeType: recorder.mimeType || mimeType, size: blob.size });
    };
  });

  recorder.start();

  const totalSec = renderedSlides.reduce((sum, s) => sum + s.duration, 0);
  const totalFrames = Math.ceil(totalSec * fps);
  const transDur = 0.45;
  const transition = project.transition || 'fade';

  let globalFrame = 0;
  for (let i = 0; i < renderedSlides.length; i += 1) {
    const cur = renderedSlides[i];
    const prev = i > 0 ? renderedSlides[i - 1] : null;
    const frames = Math.ceil(cur.duration * fps);

    for (let f = 0; f < frames; f += 1) {
      const t = f / fps;
      const slideProgress = f / Math.max(1, frames - 1);
      ctx.clearRect(0, 0, width, height);

      if (prev && t < transDur) {
        const p = Math.min(1, t / transDur);
        const eased = 1 - Math.pow(1 - p, 3);
        ctx.drawImage(prev.canvas, 0, 0);
        ctx.save();
        if (transition === 'slide') {
          ctx.drawImage(cur.canvas, width * (1 - eased), 0);
        } else if (transition === 'wipe') {
          ctx.beginPath();
          ctx.rect(0, 0, width * eased, height);
          ctx.clip();
          ctx.drawImage(cur.canvas, 0, 0);
        } else if (transition === 'rise') {
          ctx.globalAlpha = eased;
          ctx.drawImage(cur.canvas, 0, 36 * (1 - eased));
        } else if (transition === 'zoom') {
          const scale = 0.94 + eased * 0.06;
          ctx.globalAlpha = eased;
          ctx.translate(width / 2, height / 2);
          ctx.scale(scale, scale);
          ctx.drawImage(cur.canvas, -width / 2, -height / 2);
        } else {
          ctx.globalAlpha = eased;
          ctx.drawImage(cur.canvas, 0, 0);
        }
        ctx.restore();
      } else {
        drawKenBurnsFrame(ctx, cur.canvas, width, height, cur.kenBurns, slideProgress);
      }

      if (cur.caption) {
        drawCaptionOverlay(ctx, cur.caption, width, height);
      }

      globalFrame += 1;
      if (globalFrame % 4 === 0 || globalFrame === totalFrames) {
        onProgress?.(Math.min(100, Math.round((globalFrame / totalFrames) * 100)), i + 1, renderedSlides.length);
      }
      await new Promise((r) => setTimeout(r, 1000 / fps));
    }
  }

  recorder.stop();
  return donePromise;
}

export async function exportMp4Video(project, { onProgress } = {}) {
  return recordSlidesVideo(project, { format: 'mp4', onProgress });
}

export async function exportWebMVideo(project, { onProgress } = {}) {
  return recordSlidesVideo(project, { format: 'webm', onProgress });
}
