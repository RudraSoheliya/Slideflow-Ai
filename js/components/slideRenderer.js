/**
 * SlideFlow AI — Reusable Slide Visual Renderer
 * Powers Hero Mockup, Template Cards, Editor Stage, Filmstrip Thumbnails & Video Player.
 */

import { THEMES, VISUAL_PRESETS } from '../data/templates.js';
import { escapeHtml, isValidImageDataUrl } from '../utils/helpers.js';

function renderVisualBlock(slide) {
  if (slide.imageUrl && isValidImageDataUrl(slide.imageUrl)) {
    return `<div class="slide-visual-box"><img src="${escapeHtml(slide.imageUrl)}" alt="Slide visual" /></div>`;
  }
  const preset = VISUAL_PRESETS[slide.visual];
  if (preset && preset.svg) {
    return `<div class="slide-visual-box">${preset.svg}</div>`;
  }
  return `<div class="slide-visual-box">${VISUAL_PRESETS.slides.svg}</div>`;
}

export function renderSlideHtml(slide, {
  themeId = 'royal',
  font = 'sans',
  bgStyle = 'orb',
  customAccent = '',
  brandFooter = '',
  aspectRatio = '16:9',
  slideNumber = 1,
  totalSlides = 1,
  projectTitle = 'SlideFlow AI',
  showMeta = true,
  animClass = '',
  motion = '',
  motionSpeed = 'balanced',
  kenBurns = 'none',
  captionText = '',
  showCaptions = false,
} = {}) {
  const ratioStyle = aspectRatio === '1:1'
    ? 'aspect-ratio:1/1;'
    : aspectRatio === '9:16'
      ? 'aspect-ratio:9/16;'
      : 'aspect-ratio:16/9;';
  const motionCls = motion && motion !== 'none' ? `slide-motion-${motion} motion-${motionSpeed || 'balanced'}` : '';
  const kbCls = kenBurns && kenBurns !== 'none' ? `kb-${kenBurns}` : '';
  const footerBrand = brandFooter ? `${brandFooter} · ${projectTitle}` : projectTitle;
  const theme = THEMES[themeId] || THEMES.royal;
  const accent = customAccent || theme.accent;
  const safeSlide = slide || {};
  const layout = safeSlide.layout || 'hero';
  const scaleCls = safeSlide.scale === 'compact' ? 'slide-scale-compact' : safeSlide.scale === 'bold' ? 'slide-scale-bold' : '';
  const bgCls = bgStyle === 'dots' ? 'slide-bg-dots' : bgStyle === 'stripes' ? 'slide-bg-stripes' : bgStyle === 'clean' ? 'slide-bg-clean' : 'slide-canvas--orb';
  const fontCls = `slide-font-${font || 'sans'}`;
  const align = safeSlide.align || (layout === 'center' || layout === 'quote' || layout === 'stats' ? 'center' : 'left');
  const textAlignStyle = align === 'center' ? 'text-align:center;align-items:center;' : 'text-align:left;align-items:flex-start;';
  const bullets = Array.isArray(safeSlide.bullets) ? safeSlide.bullets.filter(Boolean) : [];
  const stats = Array.isArray(safeSlide.stats) && safeSlide.stats.length
    ? safeSlide.stats
    : [
        { value: '4×', label: 'Faster drafts' },
        { value: '₹0', label: 'Starter stack' },
        { value: '100%', label: 'Editable' },
      ];

  const kickerHtml = safeSlide.kicker
    ? `<div class="slide-kicker">${escapeHtml(safeSlide.kicker)}</div>`
    : '';
  const titleHtml = `<h3 class="slide-title">${escapeHtml(safeSlide.title || 'Untitled Slide')}</h3>`;
  const subtitleHtml = safeSlide.subtitle
    ? `<p class="slide-subtitle">${escapeHtml(safeSlide.subtitle)}</p>`
    : '';
  const bulletsHtml = bullets.length
    ? `<ul class="slide-bullets">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
    : '';

  let innerHtml = '';

  if (layout === 'split') {
    innerHtml = `
      <div class="slide-layout-split" style="width:100%;">
        <div style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;">
          <div class="slide-accent-bar"></div>
          ${kickerHtml}
          ${titleHtml}
          ${subtitleHtml}
          ${bulletsHtml}
        </div>
        <div>
          ${renderVisualBlock(safeSlide)}
        </div>
      </div>
    `;
  } else if (layout === 'stats') {
    innerHtml = `
      <div style="width:100%;display:flex;flex-direction:column;align-items:center;text-align:center;">
        ${kickerHtml}
        ${titleHtml}
        ${subtitleHtml}
        <div class="slide-stats-row">
          ${stats.slice(0, 3).map((st) => `
            <div class="slide-stat-box" style="${theme.dark ? 'background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.16);' : ''}">
              <div class="slide-stat-value">${escapeHtml(st.value || '—')}</div>
              <div class="slide-stat-label" style="color:${theme.dark ? '#E2E8F0' : theme.body}">${escapeHtml(st.label || '')}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else if (layout === 'two-col') {
    const cardStyle = theme.dark ? 'background:rgba(255,255,255,0.09);border-color:rgba(255,255,255,0.16);' : '';
    innerHtml = `
      <div style="width:100%;">
        ${kickerHtml}
        ${titleHtml}
        ${subtitleHtml}
        <div class="slide-layout-two-col">
          <div class="slide-col-card" style="${cardStyle}">
            <h4>${escapeHtml(safeSlide.colLeftTitle || 'Column One')}</h4>
            <p>${escapeHtml(safeSlide.colLeftBody || 'Add details for your first comparison point.')}</p>
          </div>
          <div class="slide-col-card" style="${cardStyle}">
            <h4>${escapeHtml(safeSlide.colRightTitle || 'Column Two')}</h4>
            <p>${escapeHtml(safeSlide.colRightBody || 'Add details for your second comparison point.')}</p>
          </div>
        </div>
      </div>
    `;
  } else if (layout === 'quote') {
    innerHtml = `
      <div class="slide-layout-center" style="display:flex;flex-direction:column;width:100%;">
        <div class="slide-quote-mark" aria-hidden="true">“</div>
        ${kickerHtml}
        <h3 class="slide-title" style="max-width:86%;font-weight:700;">${escapeHtml(safeSlide.title || 'Add an inspiring quote or takeaway.')}</h3>
        ${subtitleHtml}
      </div>
    `;
  } else if (layout === 'center') {
    innerHtml = `
      <div class="slide-layout-center" style="display:flex;flex-direction:column;width:100%;">
        <div class="slide-accent-bar"></div>
        ${kickerHtml}
        ${titleHtml}
        ${subtitleHtml}
        ${bulletsHtml}
      </div>
    `;
  } else if (layout === 'bullets') {
    innerHtml = `
      <div style="width:100%;display:flex;flex-direction:column;${textAlignStyle}">
        <div class="slide-accent-bar"></div>
        ${kickerHtml}
        ${titleHtml}
        ${subtitleHtml}
        ${bulletsHtml}
      </div>
    `;
  } else {
    // 'hero'
    innerHtml = `
      <div class="slide-layout-hero" style="width:100%;display:flex;flex-direction:column;${textAlignStyle}">
        <div class="slide-accent-bar"></div>
        ${kickerHtml}
        ${titleHtml}
        ${subtitleHtml}
      </div>
    `;
  }

  const stickerHtml = safeSlide.sticker
    ? `<span class="slide-sticker">${escapeHtml(safeSlide.sticker)}</span>`
    : '';

  const metaHtml = showMeta
    ? `<div class="slide-footer-meta"><span>${escapeHtml(footerBrand)}</span><span>${slideNumber} / ${totalSlides}</span></div>`
    : '';
  const safeCaption = showCaptions && captionText
    ? `<div class="slide-caption-bar">${escapeHtml(captionText.length > 110 ? `${captionText.slice(0, 109)}…` : captionText)}</div>`
    : '';

  return `
    <div class="slide-frame" style="${ratioStyle}">
      <div
        class="slide-canvas ${bgCls} ${fontCls} ${scaleCls} ${animClass} ${motionCls} ${kbCls}"
        style="
          background:${theme.bg};
          color:${theme.heading};
          --slide-heading:${theme.heading};
          --slide-body:${theme.body};
          --slide-accent:${accent};
        "
      >
        ${stickerHtml}
        ${innerHtml}
        ${safeCaption}
        ${metaHtml}
      </div>
    </div>
  `;
}
