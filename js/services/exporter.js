/**
 * SlideFlow AI — Client-Side Export Service
 *
 * Supported exports:
 *   1. WebM Video (Beta) via HTML5 Canvas + MediaRecorder + optional ambient synth mix
 *   2. Standalone Interactive HTML Deck (with Speaker Notes & Print styles)
 *   3. Printable Multi-Page Handout / PDF View (via browser window.print)
 *   4. 1280×720 / Aspect-Aware PNG Slide Frame
 *   5. Markdown Narration Script (.md)
 *   6. JSON Project Backup
 *
 * Note: Server-rendered 1080p MP4 with neural AI voiceovers is planned for Phase 2.
 */

import { THEMES } from '../data/templates.js';
import { ASPECT_RATIOS } from './studio.js';
import { downloadBlob, escapeHtml, slugify } from '../utils/helpers.js';
import { audioService } from './audio.js';

const FONT_MAP = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", serif',
  geometric: '"Avenir Next", "Century Gothic", "Trebuchet MS", system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

export function supportsWebMExport() {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  );
}

export function exportProjectJson(project) {
  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  downloadBlob(blob, `${slugify(project.title)}.slideflow.json`);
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

export async function exportWebMVideo(project, { onProgress } = {}) {
  if (!supportsWebMExport()) {
    throw new Error('WebM recording is not supported in this browser.');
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
    renderedSlides.push({ canvas: off, duration: Math.max(1.5, Number(s.duration) || project.defaultDuration || 3) });
  }

  const videoStream = canvas.captureStream(fps);
  let audioMix = null;
  const combinedTracks = [...videoStream.getVideoTracks()];

  if (project.audioPreset && project.audioPreset !== 'none' && project.audioPreset !== 'local') {
    audioMix = audioService.createExportAudioTrack(project.audioPreset, project.audioVolume ?? 0.35);
    if (audioMix) combinedTracks.push(...audioMix.stream.getAudioTracks());
  }

  const combinedStream = new MediaStream(combinedTracks);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 2_800_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => {
      audioMix?.cleanup();
      const blob = new Blob(chunks, { type: 'video/webm' });
      downloadBlob(blob, `${slugify(project.title)}.webm`);
      resolve(true);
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
      ctx.clearRect(0, 0, width, height);

      if (prev && t < transDur) {
        const p = Math.min(1, t / transDur);
        const eased = 1 - Math.pow(1 - p, 3);
        ctx.drawImage(prev.canvas, 0, 0);
        ctx.save();
        if (transition === 'slide') {
          ctx.drawImage(cur.canvas, width * (1 - eased), 0);
        } else if (transition === 'wipe') {
          ctx.beginPath(); ctx.rect(0, 0, width * eased, height); ctx.clip();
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
        ctx.drawImage(cur.canvas, 0, 0);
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

export function exportPrintableHandoutHtml(project) {
  const theme = THEMES[project.theme] || THEMES.royal;
  const accent = project.customAccent || theme.accent;
  const slidesHtml = project.slides.map((s, i) => `
    <section class="page">
      <div class="slide" style="background:${theme.bg};color:${theme.heading};">
        ${s.sticker ? `<span class="tag" style="background:${accent};">${escapeHtml(s.sticker)}</span>` : ''}
        ${s.kicker ? `<div class="kicker" style="color:${accent};">${escapeHtml(s.kicker)}</div>` : ''}
        <h2>${escapeHtml(s.title)}</h2>
        ${s.subtitle ? `<p style="color:${theme.body};">${escapeHtml(s.subtitle)}</p>` : ''}
        ${s.bullets?.length ? `<ul style="color:${theme.body};">${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
        <div class="meta">${escapeHtml(project.title)} · Slide ${i + 1} / ${project.slides.length}</div>
      </div>
      ${s.notes ? `<div class="notes"><strong>Speaker Notes:</strong> ${escapeHtml(s.notes)}</div>` : ''}
    </section>
  `).join('');

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${escapeHtml(project.title)} — Handout</title>
  <style>
    *{box-sizing:border-box}body{margin:0;padding:24px;font-family:${FONT_MAP[project.font] || FONT_MAP.sans};background:#F1F5F9;color:#1E293B}
    .bar{max-width:960px;margin:0 auto 20px;display:flex;justify-content:space-between;align-items:center}
    button{padding:9px 18px;border:none;border-radius:8px;background:#2563EB;color:#fff;font-weight:600;cursor:pointer}
    .page{max-width:960px;margin:0 auto 28px;page-break-after:always}
    .slide{aspect-ratio:16/9;padding:48px 56px;border-radius:14px;border:1px solid #CBD5E1;display:flex;flex-direction:column;justify-content:center;position:relative;overflow:hidden}
    .tag{position:absolute;top:24px;right:24px;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:99px;letter-spacing:.05em}
    .kicker{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
    h2{font-size:32px;margin:0 0 10px;line-height:1.15}p{font-size:17px;margin:0;line-height:1.5;max-width:720px}
    ul{margin:14px 0 0;padding-left:20px;font-size:15px;line-height:1.6}
    .meta{position:absolute;bottom:20px;left:56px;right:56px;font-size:12px;opacity:.6}
    .notes{margin-top:10px;padding:12px 16px;background:#fff;border:1px solid #E2E8F0;border-radius:10px;font-size:13px;line-height:1.5;color:#475569}
    @media print{body{background:#fff;padding:0}.bar{display:none}.slide{border-radius:0;border:none}}
  </style></head><body>
  <div class="bar"><strong>${escapeHtml(project.title)} · Printable Deck Handout</strong><button onclick="window.print()">Print / Save as PDF</button></div>
  ${slidesHtml}
  </body></html>`;

  downloadBlob(new Blob([html], { type: 'text/html' }), `${slugify(project.title)}-handout.html`);
}

export function exportStandaloneHtml(project) {
  const theme = THEMES[project.theme] || THEMES.royal;
  const accent = project.customAccent || theme.accent;
  const serialized = JSON.stringify(project.slides).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(project.title)} — SlideFlow AI</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;font-family:${FONT_MAP[project.font] || FONT_MAP.sans};background:#0F172A;color:#FFF}
  .stage{width:min(100%,1040px);aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:${theme.bg};color:${theme.heading};padding:7% 8%;display:flex;flex-direction:column;justify-content:center;box-shadow:0 24px 60px rgba(0,0,0,.4);position:relative}
  .tag{position:absolute;top:24px;right:24px;padding:5px 12px;border-radius:99px;background:${accent};color:#fff;font-weight:700;font-size:11px;letter-spacing:.05em}
  .kicker{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:${accent};margin-bottom:10px}
  h1{font-size:clamp(22px,4vw,46px);margin:0 0 14px;line-height:1.12;color:${theme.heading}}
  p{font-size:clamp(14px,2vw,22px);margin:0;line-height:1.5;color:${theme.body};max-width:780px}
  ul{margin:18px 0 0;padding-left:20px;font-size:clamp(13px,1.7vw,19px);color:${theme.body};line-height:1.6}
  .cols{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px}
  .box{padding:18px;border-radius:12px;background:rgba(255,255,255,.78);color:#1F2937}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:22px}
  .stat{padding:18px;border-radius:12px;background:rgba(255,255,255,.82);text-align:center}
  .stat strong{display:block;font-size:clamp(20px,3vw,34px);color:${accent}}
  .stat span{font-size:13px;color:#4B5563}
  .notes{max-width:1040px;width:100%;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,.08);font-size:13px;color:#CBD5E1;display:none}
  .controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center}
  button{padding:9px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:#2563EB;color:#fff;font-weight:600;cursor:pointer}
  button:disabled{opacity:.45;cursor:not-allowed}
</style>
</head>
<body>
  <div id="stage" class="stage"></div>
  <div id="notes" class="notes"></div>
  <div class="controls">
    <button id="prev">Previous</button>
    <button id="play">Auto-Play</button>
    <span id="counter">1 / ${project.slides.length}</span>
    <button id="next">Next</button>
    <button id="toggleNotes" style="background:#334155;">Speaker Notes</button>
  </div>
<script>
const slides = ${serialized};
let idx = 0, timer = null, showNotes = false;
const stage = document.getElementById('stage');
const notesEl = document.getElementById('notes');
const counter = document.getElementById('counter');
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const play = document.getElementById('play');
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function render(){
  const s = slides[idx];
  let html = s.sticker ? '<div class="tag">'+esc(s.sticker)+'</div>' : '';
  if(s.kicker) html += '<div class="kicker">'+esc(s.kicker)+'</div>';
  html += '<h1>'+esc(s.title)+'</h1>';
  if(s.subtitle) html += '<p>'+esc(s.subtitle)+'</p>';
  if(s.layout==='stats' && s.stats?.length){
    html += '<div class="stats">'+s.stats.map(st=>'<div class="stat"><strong>'+esc(st.value)+'</strong><span>'+esc(st.label)+'</span></div>').join('')+'</div>';
  } else if(s.layout==='two-col'){
    html += '<div class="cols"><div class="box"><strong>'+esc(s.colLeftTitle)+'</strong><p>'+esc(s.colLeftBody)+'</p></div><div class="box"><strong>'+esc(s.colRightTitle)+'</strong><p>'+esc(s.colRightBody)+'</p></div></div>';
  } else if(s.bullets?.length){
    html += '<ul>'+s.bullets.map(b=>'<li>'+esc(b)+'</li>').join('')+'</ul>';
  }
  stage.innerHTML = html;
  stage.style.textAlign = (s.align==='center'||s.layout==='center'||s.layout==='quote')?'center':'left';
  stage.style.alignItems = (s.align==='center'||s.layout==='center'||s.layout==='quote')?'center':'flex-start';
  notesEl.textContent = s.notes ? 'Speaker Notes: ' + s.notes : 'No speaker notes for this slide.';
  notesEl.style.display = showNotes ? 'block' : 'none';
  counter.textContent = (idx+1)+' / '+slides.length;
  prev.disabled = idx === 0;
  next.disabled = idx === slides.length - 1;
}
prev.onclick=()=>{if(idx>0){idx--;render();}};
next.onclick=()=>{if(idx<slides.length-1){idx++;render();}};
document.getElementById('toggleNotes').onclick=()=>{showNotes=!showNotes;render();};
play.onclick=()=>{
  if(timer){clearInterval(timer);timer=null;play.textContent='Auto-Play';return;}
  play.textContent='Pause';
  timer=setInterval(()=>{idx=(idx+1)%slides.length;render();}, ${(project.defaultDuration || 4) * 1000});
};
document.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'&&idx<slides.length-1){idx++;render();}
  if(e.key==='ArrowLeft'&&idx>0){idx--;render();}
});
render();
</script>
</body>
</html>`;

  downloadBlob(new Blob([html], { type: 'text/html' }), `${slugify(project.title)}.html`);
}
