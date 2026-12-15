/**
 * SlideFlow AI — Professional Studio Workspace
 *
 * Modules:
 *  1. generator — Local rule-based outline builder (5 pro tones, 4 presets, speaker notes)
 *  2. editor    — Stage & Grid Slide Sorter, drag-and-drop reorder, themes, typography, patterns, tags, notes & local images
 *  3. video     — Animated player, Presenter Mode, aspect ratios (16:9 / 1:1 / 9:16), MP4/WebM/PNG/Markdown/JSON exports
 *  4. templates — 9 structured decks across Business, Product, Education, Engineering & Creative
 *  5. audio     — 4 ambient beds, 4 subtle studio cues, local audio preview & SpeechSynthesis voiceover
 *  6. projects  — Deck Health & Analytics, localStorage CRUD & JSON backup/restore
 */

import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatRelativeDate, formatSeconds } from '../utils/helpers.js';
import { LAYOUTS, TEMPLATE_CATEGORIES, TEMPLATES, THEMES, VISUAL_PRESETS } from '../data/templates.js';
import { OUTLINE_PRESETS, generateSlidesLocally } from '../services/generator.js';
import { AMBIENT_PRESETS, AUDIO_CUES, audioService } from '../services/audio.js';
import {
  exportBrandKitJson,
  exportMarkdownScript,
  exportMp4Video,
  exportProjectJson,
  exportReviewPackJson,
  exportSlidePng,
  exportSrtCaptions,
  exportWebMVideo,
  supportsMp4Export,
  supportsWebMExport,
} from '../services/exporter.js';
import {
  ASPECT_RATIOS,
  BG_STYLES,
  CUE_SELECT_OPTIONS,
  FONT_OPTIONS,
  KEN_BURNS_OPTIONS,
  MOTION_PRESETS,
  MOTION_SPEEDS,
  SHORTCUTS,
  TAG_PRESETS,
  TRANSITION_OPTIONS,
  analyzeDeck,
  countWords,
  estimateReadingSeconds,
  getSlideCaptionText,
} from '../services/studio.js';
import { renderSlideHtml } from './slideRenderer.js';
import { openConfirmModal, openShortcutsModal, openTemplatePreviewModal } from './modals.js';

const WS_TABS = [
  { id: 'generator', label: 'AI Generator', icon: 'sparkles' },
  { id: 'editor', label: 'Slide Editor', icon: 'edit' },
  { id: 'video', label: 'Video Creator', icon: 'video' },
  { id: 'brands', label: 'Brand Kits', icon: 'palette' },
  { id: 'templates', label: 'Templates', icon: 'layout' },
  { id: 'audio', label: 'Audio Studio', icon: 'music' },
  { id: 'projects', label: 'My Projects', icon: 'folder' },
];

function getStageMaxWidth(ratioId) {
  if (ratioId === '1:1') return '520px';
  if (ratioId === '9:16') return '310px';
  return '780px';
}

export class WorkspaceController {
  constructor(container, { onBackHome, onToast, onOpenPalette }) {
    this.container = container;
    this.onBackHome = onBackHome;
    this.onToast = onToast;
    this.onOpenPalette = onOpenPalette;

    this.playerIndex = 0;
    this.playerPlaying = false;
    this.playerElapsed = 0;
    this.playerTimer = null;
    this.recordingFormat = null; // null | 'mp4' | 'webm'
    this.exportProgress = 0;

    this.tplCategory = 'All';

    this.genTopic = '';
    this.genNotes = '';
    this.genTone = 'executive';
    this.genCount = 5;
    this.genTheme = 'royal';
    this.genPreviewSlides = null;

    this.audioPreviewing = null;
    this.selectedVoice = '';
    this.speechRate = 1.0;

    this.reviewOpen = false;
    this.reviewerName = 'Team Member';
    this.bkName = '';
    this.bkTheme = 'royal';
    this.bkAccent = '#2563EB';
    this.bkFont = 'sans';
    this.bkBg = 'orb';
    this.bkFooter = '';

    this.presenterEl = null;
    this.presenterIndex = 0;
    this.presenterElapsed = 0;
    this.presenterClock = null;
    this.presenterKeyFn = null;
  }

  getAspect(project) {
    return ASPECT_RATIOS.find((a) => a.id === (project?.aspectRatio || '16:9')) || ASPECT_RATIOS[0];
  }

  stopAllMedia() {
    this.stopPlayer();
    this.closePresenter();
    audioService.stop();
    audioService.stopSpeech();
    this.audioPreviewing = null;
  }

  stopPlayer() {
    this.playerPlaying = false;
    if (this.playerTimer) {
      clearInterval(this.playerTimer);
      this.playerTimer = null;
    }
    audioService.stop();
  }

  render() {
    const project = store.getActiveProject();
    if (!project) return;
    const { wsTab } = store.state;
    const savedTime = new Date(store.state.lastSavedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    this.container.innerHTML = `
      <div class="workspace-view">
        <header class="ws-topbar">
          <div class="ws-topbar-left">
            <button type="button" class="btn btn-ghost-light btn-sm" id="ws-home-btn" title="Back to Landing Page">
              ${icon('arrowLeft')}
              <span class="ws-hide-mobile">Home</span>
            </button>
            <span class="ws-divider" aria-hidden="true"></span>
            <input
              type="text"
              id="ws-project-title"
              class="ws-project-title"
              value="${escapeHtml(project.title)}"
              aria-label="Project title"
              title="Click to rename project"
            />
            <span class="ws-save-indicator" id="ws-saved-indicator">
              ${icon('checkCircle')}
              <span>${store.state.storageWarning ? 'Storage full' : `Saved ${savedTime}`}</span>
            </span>
          </div>

          <div class="ws-topbar-right">
            <button type="button" class="btn btn-ghost-light btn-sm ws-hide-mobile" id="ws-palette-btn" title="Command Palette (Ctrl+K)" aria-label="Command Palette">
              ${icon('command')}
              <span>Search</span>
            </button>
            <button type="button" class="btn btn-ghost-light btn-sm btn-icon ws-hide-mobile" id="ws-shortcuts-btn" title="Keyboard Shortcuts" aria-label="Keyboard Shortcuts">
              ${icon('keyboard')}
            </button>
            <button type="button" class="btn btn-ghost-light btn-sm btn-icon" id="ws-undo-btn" title="Undo (Ctrl+Z)" ${store.canUndo() ? '' : 'disabled'} aria-label="Undo">
              ${icon('undo')}
            </button>
            <button type="button" class="btn btn-ghost-light btn-sm btn-icon" id="ws-redo-btn" title="Redo (Ctrl+Shift+Z)" ${store.canRedo() ? '' : 'disabled'} aria-label="Redo">
              ${icon('redo')}
            </button>
            <button type="button" class="btn btn-white btn-sm" id="ws-quick-present" title="Open Fullscreen Presenter Mode">
              ${icon('play')}
              <span>Present</span>
            </button>
          </div>
        </header>

        <div class="ws-shell">
          <aside class="ws-sidebar" aria-label="Workspace modules">
            ${WS_TABS.map((t) => `
              <button
                type="button"
                class="ws-nav-btn ${wsTab === t.id ? 'is-active' : ''}"
                data-ws-tab="${t.id}"
                aria-current="${wsTab === t.id ? 'page' : 'false'}"
              >
                <span class="ws-nav-btn-left">
                  ${icon(t.icon)}
                  <span>${t.label}</span>
                </span>
              </button>
            `).join('')}

            <div class="ws-sidebar-footer">
              <strong>Local Studio · ₹0</strong>
              All decks save privately in your browser. Press <kbd style="font-family:var(--font-mono);background:#fff;padding:0 4px;border:1px solid #CBD5E1;border-radius:4px;">Ctrl+K</kbd> anytime for Quick Actions.
            </div>
          </aside>

          <main class="ws-main" id="ws-body"></main>
        </div>
      </div>
    `;

    this.bindTopbar(project);
    const body = this.container.querySelector('#ws-body');

    if (wsTab === 'editor') this.renderEditor(body, project);
    else if (wsTab === 'generator') this.renderGenerator(body);
    else if (wsTab === 'video') this.renderVideo(body, project);
    else if (wsTab === 'brands') this.renderBrands(body, project);
    else if (wsTab === 'templates') this.renderTemplates(body);
    else if (wsTab === 'audio') this.renderAudio(body, project);
    else if (wsTab === 'projects') this.renderProjects(body);
  }

  bindTopbar(project) {
    this.container.querySelector('#ws-home-btn')?.addEventListener('click', () => {
      this.stopAllMedia();
      this.onBackHome?.();
    });

    this.container.querySelector('#ws-palette-btn')?.addEventListener('click', () => {
      this.onOpenPalette?.();
    });

    this.container.querySelector('#ws-shortcuts-btn')?.addEventListener('click', () => {
      openShortcutsModal(SHORTCUTS);
    });

    const titleInput = this.container.querySelector('#ws-project-title');
    titleInput?.addEventListener('input', (e) => {
      store.renameProject(project.id, e.target.value);
      this.flashSaved();
    });
    titleInput?.addEventListener('blur', (e) => {
      if (!e.target.value.trim()) {
        e.target.value = 'Untitled Presentation';
        store.renameProject(project.id, 'Untitled Presentation');
      }
    });

    this.container.querySelectorAll('[data-ws-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.wsTab;
        if (nextTab !== 'video') this.stopPlayer();
        window.location.hash = `#workspace/${nextTab}`;
        store.setWsTab(nextTab);
      });
    });

    this.container.querySelector('#ws-undo-btn')?.addEventListener('click', () => {
      if (store.undo()) this.onToast?.('Undid last change');
    });

    this.container.querySelector('#ws-redo-btn')?.addEventListener('click', () => {
      if (store.redo()) this.onToast?.('Redid change');
    });

    this.container.querySelector('#ws-quick-present')?.addEventListener('click', () => {
      this.openPresenter(store.state.activeSlideIndex);
    });
  }

  flashSaved() {
    const el = this.container.querySelector('#ws-saved-indicator');
    if (!el) return;
    const savedTime = new Date(store.state.lastSavedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    el.innerHTML = `${icon('checkCircle')}<span>${store.state.storageWarning ? 'Storage full' : `Saved ${savedTime}`}</span>`;
  }

  /* =========================================================
     1. SLIDE EDITOR (Stage + Grid Slide Sorter + Inspector)
     ========================================================= */
  renderEditor(body, project) {
    const idx = Math.min(store.state.activeSlideIndex, project.slides.length - 1);
    const slide = project.slides[idx] || project.slides[0];
    const ratio = project.aspectRatio || '16:9';
    const editorView = store.state.editorView || 'stage';
    const inspectorTab = store.state.inspectorTab || 'content';

    if (editorView === 'grid') {
      body.innerHTML = `
        <div class="ws-panel">
          <div class="ws-panel-header">
            <div>
              <div class="ws-panel-title-row">
                <h1>Slide Sorter Overview</h1>
                <span class="badge badge-blue">${project.slides.length} slides</span>
              </div>
              <p class="ws-panel-subtitle">Scan pacing across your entire deck. Click any slide to open it in the editor.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" id="sorter-back-stage">${icon('edit')} Stage View</button>
              <button type="button" class="btn btn-primary btn-sm" id="sorter-add-slide">${icon('plus')} Add Slide</button>
            </div>
          </div>
          <div class="sorter-grid" style="padding:0;">
            ${project.slides.map((s, i) => `
              <div class="sorter-card ${i === idx ? 'is-active' : ''}" data-sorter-idx="${i}" draggable="true">
                ${renderSlideHtml(s, {
                  themeId: project.theme,
                  font: project.font,
                  bgStyle: project.bgStyle,
                  customAccent: project.customAccent,
                  aspectRatio: ratio,
                  slideNumber: i + 1,
                  totalSlides: project.slides.length,
                  projectTitle: project.title,
                  showMeta: false,
                })}
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.78rem;">
                  <strong style="color:var(--heading);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${i + 1}. ${escapeHtml(s.title || 'Untitled')}</strong>
                  <span style="color:var(--muted);flex-shrink:0;">${s.duration || 4}s</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.72rem;color:var(--muted);">
                  <span>${s.notes?.trim() ? 'Notes ready' : 'No notes'}</span>
                  <div class="filmstrip-mini-actions">
                    <button type="button" class="filmstrip-mini-btn" data-sorter-dup="${i}" title="Duplicate">${icon('copy')}</button>
                    <button type="button" class="filmstrip-mini-btn filmstrip-mini-btn--danger" data-sorter-del="${i}" title="Delete" ${project.slides.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      body.querySelector('#sorter-back-stage')?.addEventListener('click', () => store.setEditorView('stage'));
      body.querySelector('#sorter-add-slide')?.addEventListener('click', () => {
        store.addSlide();
        this.onToast?.('Slide added', 'success');
      });

      let dragSrc = null;
      body.querySelectorAll('[data-sorter-idx]').forEach((card) => {
        const i = Number(card.dataset.sorterIdx);
        card.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          store.selectSlide(i);
          store.setEditorView('stage');
        });
        card.addEventListener('dragstart', (e) => {
          dragSrc = i;
          card.classList.add('is-dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('is-dragging');
          body.querySelectorAll('.is-drag-over').forEach((n) => n.classList.remove('is-drag-over'));
        });
        card.addEventListener('dragover', (e) => {
          e.preventDefault();
          card.classList.add('is-drag-over');
        });
        card.addEventListener('dragleave', () => card.classList.remove('is-drag-over'));
        card.addEventListener('drop', (e) => {
          e.preventDefault();
          card.classList.remove('is-drag-over');
          if (dragSrc !== null && dragSrc !== i) {
            store.reorderSlide(dragSrc, i);
            this.onToast?.(`Moved slide ${dragSrc + 1} → ${i + 1}`);
          }
          dragSrc = null;
        });
      });

      body.querySelectorAll('[data-sorter-dup]').forEach((btn) => {
        btn.addEventListener('click', () => {
          store.duplicateSlide(Number(btn.dataset.sorterDup));
          this.onToast?.('Slide duplicated', 'success');
        });
      });
      body.querySelectorAll('[data-sorter-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (store.deleteSlide(Number(btn.dataset.sorterDel))) this.onToast?.('Slide deleted');
        });
      });
      return;
    }

    const totalSec = project.slides.reduce((acc, s) => acc + (Number(s.duration) || 4), 0);

    const openCmtCount = Array.isArray(slide.comments) ? slide.comments.filter((c) => !c.resolved).length : 0;
    const captionPreview = getSlideCaptionText(slide, project.captionsFromNotes !== false);

    body.innerHTML = `
      <div class="editor-layout">
        <!-- Left Filmstrip -->
        <aside class="editor-filmstrip" aria-label="Slide filmstrip">
          <div class="filmstrip-header">
            <span>Slides (${project.slides.length})</span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="btn btn-ghost btn-sm btn-icon" id="btn-grid-view" title="Grid Slide Sorter">${icon('grid')}</button>
              <button type="button" class="btn btn-soft btn-sm btn-icon" id="btn-add-slide" title="Add Slide">${icon('plus')}</button>
            </div>
          </div>
          ${project.slides.map((s, i) => `
            <div class="filmstrip-item ${i === idx ? 'is-active' : ''}" data-slide-select="${i}" draggable="true" role="button" tabindex="0" aria-label="Select slide ${i + 1}">
              ${renderSlideHtml(s, {
                themeId: project.theme,
                font: project.font,
                bgStyle: project.bgStyle,
                customAccent: project.customAccent,
                brandFooter: project.brandFooter,
                aspectRatio: ratio,
                showMeta: false,
              })}
              <div class="filmstrip-meta">
                <span>${i + 1} · ${s.duration || 4}s${s.comments?.filter((c) => !c.resolved).length ? ` · ${s.comments.filter((c) => !c.resolved).length} note` : ''}</span>
                <div class="filmstrip-mini-actions">
                  <button type="button" class="filmstrip-mini-btn" data-move-up="${i}" title="Move up" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button>
                  <button type="button" class="filmstrip-mini-btn" data-move-down="${i}" title="Move down" ${i === project.slides.length - 1 ? 'disabled' : ''}>${icon('down')}</button>
                  <button type="button" class="filmstrip-mini-btn" data-dup-slide="${i}" title="Duplicate">${icon('copy')}</button>
                  <button type="button" class="filmstrip-mini-btn filmstrip-mini-btn--danger" data-del-slide="${i}" title="Delete" ${project.slides.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
                </div>
              </div>
            </div>
          `).join('')}
        </aside>

        <!-- Center Stage -->
        <section class="editor-stage" aria-label="Slide editing stage">
          <div class="editor-canvas-wrap" id="editor-stage-wrap" style="max-width:${getStageMaxWidth(ratio)};">
            ${renderSlideHtml(slide, {
              themeId: project.theme,
              font: project.font,
              bgStyle: project.bgStyle,
              customAccent: project.customAccent,
              brandFooter: project.brandFooter,
              aspectRatio: ratio,
              slideNumber: idx + 1,
              totalSlides: project.slides.length,
              projectTitle: project.title,
              captionText: captionPreview,
              showCaptions: Boolean(project.showCaptions),
            })}
          </div>

          <div class="editor-stage-bar">
            <button type="button" class="btn btn-ghost btn-sm btn-icon" id="stage-prev" ${idx === 0 ? 'disabled' : ''} aria-label="Previous slide">${icon('prev')}</button>
            <strong style="color:var(--heading);font-variant-numeric:tabular-nums;">Slide ${idx + 1} / ${project.slides.length}</strong>
            <button type="button" class="btn btn-ghost btn-sm btn-icon" id="stage-next" ${idx >= project.slides.length - 1 ? 'disabled' : ''} aria-label="Next slide">${icon('next')}</button>
            <span style="color:var(--border-strong);">|</span>
            <span>${ratio} · ${formatSeconds(totalSec)}</span>
            <span style="color:var(--border-strong);">|</span>
            <button type="button" class="btn btn-ghost btn-sm" id="stage-replay-motion" title="Preview Slide Entrance Keyframes">${icon('play')} Motion</button>
            <button type="button" class="btn btn-ghost btn-sm" id="stage-review-btn" title="Slide Review Notes">${icon('messageSquare')} Review (${openCmtCount})</button>
            <button type="button" class="btn btn-ghost btn-sm" id="stage-grid-btn">${icon('grid')} Sorter</button>
            <button type="button" class="btn btn-ghost btn-sm" id="stage-export-png">${icon('download')} PNG</button>
            <button type="button" class="btn btn-soft btn-sm" id="stage-open-video">${icon('video')} Video</button>
          </div>

          ${this.reviewOpen ? `
            <div class="review-drawer" id="review-drawer">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <strong style="font-size:0.85rem;color:var(--heading);">Review Comments · Slide ${idx + 1}</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" id="review-export-btn">${icon('download')} Export .review.json</button>
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    ${icon('upload')} Import
                    <input id="review-import-input" type="file" accept=".json,application/json" hidden />
                  </label>
                </div>
              </div>
              <div class="review-list">
                ${(slide.comments || []).length ? (slide.comments || []).map((c) => `
                  <div class="review-item ${c.resolved ? 'is-resolved' : ''}">
                    <div>
                      <strong>${escapeHtml(c.author)}:</strong> ${escapeHtml(c.text)}
                      <div style="color:var(--muted);margin-top:2px;">${escapeHtml(formatRelativeDate(c.createdAt))} · ${c.resolved ? 'Resolved' : 'Open'}</div>
                    </div>
                    <div style="display:flex;gap:4px;flex-shrink:0;">
                      <button type="button" class="btn btn-ghost btn-sm" data-cmt-toggle="${c.id}">${c.resolved ? 'Reopen' : 'Resolve'}</button>
                      <button type="button" class="btn btn-ghost btn-sm btn-icon" data-cmt-del="${c.id}" aria-label="Delete comment">${icon('trash')}</button>
                    </div>
                  </div>
                `).join('') : `<div style="font-size:0.78rem;color:var(--muted);padding:8px 0;">No review notes on this slide yet. Export .review.json to share feedback freely.</div>`}
              </div>
              <div class="review-form">
                <input id="review-author" class="input" type="text" value="${escapeHtml(this.reviewerName)}" placeholder="Your name" />
                <input id="review-text" class="input" type="text" placeholder="Add feedback or change request for this slide…" />
                <button type="button" class="btn btn-primary btn-sm" id="review-add-btn">Post Note</button>
              </div>
            </div>
          ` : ''}
        </section>

        <!-- Right Inspector -->
        <aside class="editor-inspector" aria-label="Slide inspector">
          <div class="inspector-tabs" role="tablist">
            <button type="button" class="inspector-tab ${inspectorTab === 'content' ? 'is-active' : ''}" data-inspector-tab="content" role="tab">Content</button>
            <button type="button" class="inspector-tab ${inspectorTab === 'design' ? 'is-active' : ''}" data-inspector-tab="design" role="tab">Design</button>
            <button type="button" class="inspector-tab ${inspectorTab === 'media' ? 'is-active' : ''}" data-inspector-tab="media" role="tab">Media</button>
          </div>
          <div id="inspector-content-area"></div>
        </aside>
      </div>
    `;

    this.renderInspector(body.querySelector('#inspector-content-area'), project, slide, idx, inspectorTab);
    this.bindEditorEvents(body, project, slide, idx);
  }

  replayStageMotion() {
    const project = store.getActiveProject();
    const slide = store.getActiveSlide();
    const idx = store.state.activeSlideIndex;
    const wrap = this.container.querySelector('#editor-stage-wrap');
    if (!wrap || !slide || !project) return;
    wrap.innerHTML = renderSlideHtml(slide, {
      themeId: project.theme,
      font: project.font,
      bgStyle: project.bgStyle,
      customAccent: project.customAccent,
      brandFooter: project.brandFooter,
      aspectRatio: project.aspectRatio || '16:9',
      slideNumber: idx + 1,
      totalSlides: project.slides.length,
      projectTitle: project.title,
      motion: slide.motion || 'stagger',
      motionSpeed: slide.motionSpeed || 'balanced',
      kenBurns: slide.kenBurns || 'none',
      captionText: getSlideCaptionText(slide, project.captionsFromNotes !== false),
      showCaptions: Boolean(project.showCaptions),
    });
  }

  refreshStageLive(project, slide, idx) {
    const wrap = this.container.querySelector('#editor-stage-wrap');
    if (wrap) {
      wrap.style.maxWidth = getStageMaxWidth(project.aspectRatio || '16:9');
      wrap.innerHTML = renderSlideHtml(slide, {
        themeId: project.theme,
        font: project.font,
        bgStyle: project.bgStyle,
        customAccent: project.customAccent,
        aspectRatio: project.aspectRatio || '16:9',
        slideNumber: idx + 1,
        totalSlides: project.slides.length,
        projectTitle: project.title,
      });
    }
    const activeThumb = this.container.querySelector(`.filmstrip-item[data-slide-select="${idx}"]`);
    if (activeThumb) {
      const frame = activeThumb.querySelector('.slide-frame');
      if (frame) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderSlideHtml(slide, {
          themeId: project.theme,
          font: project.font,
          bgStyle: project.bgStyle,
          customAccent: project.customAccent,
          aspectRatio: project.aspectRatio || '16:9',
          showMeta: false,
        });
        frame.replaceWith(tmp.firstElementChild);
      }
      const metaSpan = activeThumb.querySelector('.filmstrip-meta > span');
      if (metaSpan) metaSpan.textContent = `${idx + 1} · ${slide.duration || 4}s`;
    }
    this.flashSaved();
  }

  renderInspector(container, project, slide, idx, tab) {
    if (tab === 'content') {
      const noteWords = countWords(slide.notes);
      const noteSec = estimateReadingSeconds(slide.notes);
      const stats = slide.stats?.length
        ? slide.stats
        : [
            { value: '10×', label: 'Metric 1' },
            { value: '24/7', label: 'Metric 2' },
            { value: '100%', label: 'Metric 3' },
          ];

      container.innerHTML = `
        <div class="inspector-section">
          <div class="field">
            <label class="field-label" for="ins-kicker">Eyebrow / Kicker</label>
            <input id="ins-kicker" class="input" type="text" value="${escapeHtml(slide.kicker || '')}" placeholder="e.g. Executive Summary" />
          </div>
          <div class="field">
            <label class="field-label" for="ins-title">Slide Heading</label>
            <input id="ins-title" class="input" type="text" value="${escapeHtml(slide.title || '')}" placeholder="Main headline" />
          </div>
          <div class="field">
            <label class="field-label" for="ins-subtitle">Subtitle / Body</label>
            <textarea id="ins-subtitle" class="textarea" rows="3" placeholder="Supporting copy">${escapeHtml(slide.subtitle || '')}</textarea>
          </div>
          ${['bullets', 'split', 'center'].includes(slide.layout) ? `
            <div class="field">
              <label class="field-label" for="ins-bullets">Bullet Points (one per line)</label>
              <textarea id="ins-bullets" class="textarea" rows="4" placeholder="Point one&#10;Point two">${escapeHtml((slide.bullets || []).join('\n'))}</textarea>
            </div>
          ` : ''}
          ${slide.layout === 'stats' ? `
            <div class="field">
              <span class="field-label">Metrics Row</span>
              ${stats.slice(0, 3).map((st, sIdx) => `
                <div style="display:grid;grid-template-columns:86px 1fr;gap:6px;margin-bottom:6px;">
                  <input class="input" type="text" data-stat-val="${sIdx}" value="${escapeHtml(st.value || '')}" placeholder="Value" />
                  <input class="input" type="text" data-stat-lbl="${sIdx}" value="${escapeHtml(st.label || '')}" placeholder="Label" />
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${slide.layout === 'two-col' ? `
            <div class="field">
              <label class="field-label" for="ins-col-lt">Left Column Title</label>
              <input id="ins-col-lt" class="input" type="text" value="${escapeHtml(slide.colLeftTitle || '')}" />
              <textarea id="ins-col-lb" class="textarea" rows="2" placeholder="Left column body" style="margin-top:6px;">${escapeHtml(slide.colLeftBody || '')}</textarea>
            </div>
            <div class="field">
              <label class="field-label" for="ins-col-rt">Right Column Title</label>
              <input id="ins-col-rt" class="input" type="text" value="${escapeHtml(slide.colRightTitle || '')}" />
              <textarea id="ins-col-rb" class="textarea" rows="2" placeholder="Right column body" style="margin-top:6px;">${escapeHtml(slide.colRightBody || '')}</textarea>
            </div>
          ` : ''}
          <div class="field">
            <label class="field-label" for="ins-sticker">Slide Tag Label</label>
            <select id="ins-sticker" class="select">
              ${TAG_PRESETS.map((t) => `<option value="${escapeHtml(t.id)}" ${(slide.sticker || '') === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <label class="field-label" for="ins-notes" style="margin:0;">Speaker Notes</label>
              <span id="notes-metrics" style="font-size:0.7rem;color:var(--muted);font-variant-numeric:tabular-nums;">${noteWords} words · ~${noteSec}s</span>
            </div>
            <textarea id="ins-notes" class="textarea" rows="3" placeholder="Private narration cues shown in Presenter Mode and Markdown script exports.">${escapeHtml(slide.notes || '')}</textarea>
          </div>
          <div class="field">
            <label class="field-label" for="ins-caption">Subtitle / Caption Override (.SRT &amp; Video)</label>
            <textarea id="ins-caption" class="textarea" rows="2" placeholder="Optional short subtitle shown on video. Leave empty to reuse speaker notes.">${escapeHtml(slide.caption || '')}</textarea>
          </div>
          <div class="field">
            <div style="display:flex;justify-content:space-between;">
              <label class="field-label" for="ins-duration">Slide Duration</label>
              <span id="ins-dur-val" style="font-size:0.78rem;font-weight:700;color:var(--royal-blue);">${slide.duration || 4}s</span>
            </div>
            <input id="ins-duration" class="range-input" type="range" min="2" max="15" step="1" value="${slide.duration || 4}" />
          </div>
        </div>
      `;

      const bindField = (id, key) => {
        container.querySelector(id)?.addEventListener('input', (e) => {
          store.updateActiveSlide({ [key]: e.target.value });
          if (key === 'notes') {
            const w = countWords(e.target.value);
            const sec = estimateReadingSeconds(e.target.value);
            const m = container.querySelector('#notes-metrics');
            if (m) m.textContent = `${w} words · ~${sec}s`;
          }
          this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
        });
      };
      bindField('#ins-kicker', 'kicker');
      bindField('#ins-title', 'title');
      bindField('#ins-subtitle', 'subtitle');
      bindField('#ins-col-lt', 'colLeftTitle');
      bindField('#ins-col-lb', 'colLeftBody');
      bindField('#ins-col-rt', 'colRightTitle');
      bindField('#ins-col-rb', 'colRightBody');
      bindField('#ins-notes', 'notes');
      bindField('#ins-caption', 'caption');

      container.querySelector('#ins-bullets')?.addEventListener('input', (e) => {
        const list = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean);
        store.updateActiveSlide({ bullets: list });
        this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
      });

      container.querySelector('#ins-sticker')?.addEventListener('change', (e) => {
        store.updateActiveSlide({ sticker: e.target.value });
        this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
      });

      container.querySelectorAll('[data-stat-val],[data-stat-lbl]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const next = [0, 1, 2].map((i) => ({
            value: container.querySelector(`[data-stat-val="${i}"]`)?.value || '',
            label: container.querySelector(`[data-stat-lbl="${i}"]`)?.value || '',
          }));
          store.updateActiveSlide({ stats: next });
          this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
        });
      });

      container.querySelector('#ins-duration')?.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        container.querySelector('#ins-dur-val').textContent = `${val}s`;
        store.updateActiveSlide({ duration: val });
        this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
      });
    } else if (tab === 'design') {
      container.innerHTML = `
        <div class="inspector-section">
          <div class="field">
            <span class="field-label">Slide Layout</span>
            <div class="layout-grid">
              ${LAYOUTS.map((l) => `
                <button type="button" class="option-chip ${slide.layout === l.id ? 'is-active' : ''}" data-set-layout="${l.id}">${escapeHtml(l.label)}</button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <span class="field-label">Aspect Ratio (All Slides)</span>
            <div class="layout-grid" style="grid-template-columns:repeat(3,1fr);">
              ${ASPECT_RATIOS.map((a) => `
                <button type="button" class="option-chip ${(project.aspectRatio || '16:9') === a.id ? 'is-active' : ''}" data-set-ratio="${a.id}">${a.id}</button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <span class="field-label">Deck Theme Palette</span>
            <div class="theme-swatches">
              ${Object.values(THEMES).map((t) => `
                <button type="button" class="theme-btn ${project.theme === t.id ? 'is-active' : ''}" data-set-theme="${t.id}">
                  <span class="theme-dot" style="background:${t.swatch};"></span>
                  <span>${escapeHtml(t.name)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="ins-accent">Custom Accent Colour</label>
            <div style="display:flex;gap:8px;align-items:center;">
              <input id="ins-accent" type="color" value="${escapeHtml(project.customAccent || THEMES[project.theme]?.accent || '#2563EB')}" style="width:42px;height:36px;padding:2px;border:1px solid var(--border);border-radius:8px;cursor:pointer;" />
              <button type="button" class="btn btn-secondary btn-sm" id="ins-accent-reset" style="flex:1;">Reset Theme Accent</button>
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="ins-font">Typography</label>
            <select id="ins-font" class="select">
              ${FONT_OPTIONS.map((f) => `<option value="${f.id}" ${(project.font || 'sans') === f.id ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="ins-bg">Background Texture</label>
            <select id="ins-bg" class="select">
              ${BG_STYLES.map((b) => `<option value="${b.id}" ${(project.bgStyle || 'orb') === b.id ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <span class="field-label">Heading Scale</span>
            <div class="layout-grid" style="grid-template-columns:repeat(3,1fr);">
              ${['compact', 'normal', 'bold'].map((sc) => `
                <button type="button" class="option-chip ${(slide.scale || 'normal') === sc ? 'is-active' : ''}" data-set-scale="${sc}">${sc.charAt(0).toUpperCase() + sc.slice(1)}</button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <span class="field-label">Alignment</span>
            <div class="layout-grid">
              <button type="button" class="option-chip ${(slide.align || 'left') === 'left' ? 'is-active' : ''}" data-set-align="left">Left</button>
              <button type="button" class="option-chip ${slide.align === 'center' ? 'is-active' : ''}" data-set-align="center">Center</button>
            </div>
          </div>

          <hr style="border:none;border-top:1px solid var(--border);margin:4px 0;" />
          <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--royal-blue);">Phase 3 · Motion &amp; Brand</div>

          <div class="field">
            <label class="field-label" for="ins-motion">Entrance Keyframe Motion</label>
            <select id="ins-motion" class="select">
              ${MOTION_PRESETS.map((m) => `<option value="${m.id}" ${(slide.motion || 'stagger') === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="ins-motion-speed">Motion Speed</label>
            <select id="ins-motion-speed" class="select">
              ${MOTION_SPEEDS.map((sp) => `<option value="${sp.id}" ${(slide.motionSpeed || 'balanced') === sp.id ? 'selected' : ''}>${escapeHtml(sp.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="ins-kb">Camera Drift (Ken Burns)</label>
            <select id="ins-kb" class="select">
              ${KEN_BURNS_OPTIONS.map((k) => `<option value="${k.id}" ${(slide.kenBurns || 'none') === k.id ? 'selected' : ''}>${escapeHtml(k.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="ins-cue">Slide Audio Cue</label>
            <select id="ins-cue" class="select">
              ${CUE_SELECT_OPTIONS.map((c) => `<option value="${c.id}" ${(slide.cue || 'none') === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
            </select>
          </div>

          <div class="field">
            <label class="field-label" for="ins-brand-footer">Deck Footer Brand Label</label>
            <input id="ins-brand-footer" class="input" type="text" value="${escapeHtml(project.brandFooter || '')}" placeholder="e.g. Acme Studio" />
          </div>
        </div>
      `;

      container.querySelectorAll('[data-set-layout]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ layout: b.dataset.setLayout });
          this.render();
        });
      });
      container.querySelectorAll('[data-set-ratio]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateProjectMeta({ aspectRatio: b.dataset.setRatio });
          this.onToast?.(`Canvas set to ${b.dataset.setRatio}`);
          this.render();
        });
      });
      container.querySelectorAll('[data-set-theme]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateProjectMeta({ theme: b.dataset.setTheme });
          this.render();
        });
      });
      container.querySelector('#ins-accent')?.addEventListener('input', (e) => {
        store.updateProjectMeta({ customAccent: e.target.value });
        this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
      });
      container.querySelector('#ins-accent-reset')?.addEventListener('click', () => {
        store.updateProjectMeta({ customAccent: '' });
        this.render();
      });
      container.querySelector('#ins-font')?.addEventListener('change', (e) => {
        store.updateProjectMeta({ font: e.target.value });
        this.render();
      });
      container.querySelector('#ins-bg')?.addEventListener('change', (e) => {
        store.updateProjectMeta({ bgStyle: e.target.value });
        this.render();
      });
      container.querySelectorAll('[data-set-scale]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ scale: b.dataset.setScale });
          this.render();
        });
      });
      container.querySelectorAll('[data-set-align]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ align: b.dataset.setAlign });
          this.render();
        });
      });
      container.querySelector('#ins-motion')?.addEventListener('change', (e) => {
        store.updateActiveSlide({ motion: e.target.value });
        this.replayStageMotion();
      });
      container.querySelector('#ins-motion-speed')?.addEventListener('change', (e) => {
        store.updateActiveSlide({ motionSpeed: e.target.value });
        this.replayStageMotion();
      });
      container.querySelector('#ins-kb')?.addEventListener('change', (e) => {
        store.updateActiveSlide({ kenBurns: e.target.value });
        this.replayStageMotion();
      });
      container.querySelector('#ins-cue')?.addEventListener('change', (e) => {
        store.updateActiveSlide({ cue: e.target.value });
        if (e.target.value !== 'none') audioService.playCue(e.target.value);
      });
      container.querySelector('#ins-brand-footer')?.addEventListener('input', (e) => {
        store.updateProjectMeta({ brandFooter: e.target.value });
        this.refreshStageLive(store.getActiveProject(), store.getActiveSlide(), idx);
      });
    } else {
      container.innerHTML = `
        <div class="inspector-section">
          <div class="notice">${icon('info')}<div>Upload images locally (max 2 MB, stored privately in browser storage) or choose a built-in vector graphic.</div></div>
          <div class="field">
            <label class="field-label" for="ins-upload-img">Upload Local Image</label>
            <input id="ins-upload-img" class="input" type="file" accept="image/*" />
            ${slide.imageUrl ? `<button type="button" class="btn btn-secondary btn-sm" id="ins-remove-img" style="margin-top:8px;">${icon('trash')} Remove Uploaded Image</button>` : ''}
          </div>
          <div class="field">
            <span class="field-label">Vector Graphic Preset</span>
            <div class="visual-preset-grid">
              ${Object.entries(VISUAL_PRESETS).map(([key, v]) => `
                <button type="button" class="visual-preset-btn ${slide.visual === key && !slide.imageUrl ? 'is-active' : ''}" data-set-visual="${key}" title="${escapeHtml(v.label)}">
                  ${v.svg || `<span>None</span>`}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      container.querySelector('#ins-upload-img')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          this.onToast?.('Please choose an image under 2 MB for browser storage.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          store.updateActiveSlide({ imageUrl: String(reader.result), layout: 'split' });
          this.onToast?.('Image added locally', 'success');
          this.render();
        };
        reader.readAsDataURL(file);
      });

      container.querySelector('#ins-remove-img')?.addEventListener('click', () => {
        store.updateActiveSlide({ imageUrl: '' });
        this.onToast?.('Uploaded image removed');
        this.render();
      });

      container.querySelectorAll('[data-set-visual]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ visual: b.dataset.setVisual, imageUrl: '' });
          if (slide.layout !== 'split') store.updateActiveSlide({ layout: 'split' });
          this.render();
        });
      });
    }
  }

  bindEditorEvents(body, project, slide, idx) {
    body.querySelector('#btn-grid-view')?.addEventListener('click', () => store.setEditorView('grid'));
    body.querySelector('#stage-grid-btn')?.addEventListener('click', () => store.setEditorView('grid'));
    body.querySelector('#stage-replay-motion')?.addEventListener('click', () => this.replayStageMotion());
    body.querySelector('#stage-review-btn')?.addEventListener('click', () => {
      this.reviewOpen = !this.reviewOpen;
      this.render();
    });
    body.querySelector('#review-author')?.addEventListener('input', (e) => { this.reviewerName = e.target.value; });
    body.querySelector('#review-add-btn')?.addEventListener('click', () => {
      const txtEl = body.querySelector('#review-text');
      const val = txtEl?.value?.trim() || '';
      if (!val) { this.onToast?.('Enter a review note first.'); return; }
      store.addSlideComment(idx, this.reviewerName, val);
      this.onToast?.('Review note posted', 'success');
      this.render();
    });
    body.querySelectorAll('[data-cmt-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        store.toggleCommentResolved(idx, b.dataset.cmtToggle);
        this.render();
      });
    });
    body.querySelectorAll('[data-cmt-del]').forEach((b) => {
      b.addEventListener('click', () => {
        store.deleteSlideComment(idx, b.dataset.cmtDel);
        this.render();
      });
    });
    body.querySelector('#review-export-btn')?.addEventListener('click', () => {
      exportReviewPackJson(store.getActiveProject());
      store.bumpMetric('exportsCount');
      this.onToast?.('Review pack (.review.json) exported', 'success');
    });
    body.querySelector('#review-import-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const count = store.importReviewPack(parsed);
          this.onToast?.(`Imported ${count} review note${count === 1 ? '' : 's'}`, 'success');
          this.render();
        } catch (err) {
          this.onToast?.(err.message || 'Invalid review pack file.');
        }
      };
      reader.readAsText(file);
    });
    body.querySelector('#btn-add-slide')?.addEventListener('click', () => {
      store.addSlide();
      this.onToast?.('New slide added', 'success');
    });

    let dragIndex = null;
    body.querySelectorAll('[data-slide-select]').forEach((el) => {
      const i = Number(el.dataset.slideSelect);
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        store.selectSlide(i);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          store.selectSlide(i);
        }
      });
      el.addEventListener('dragstart', (e) => {
        dragIndex = i;
        el.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      el.addEventListener('dragend', () => {
        el.classList.remove('is-dragging');
        body.querySelectorAll('.is-drag-over').forEach((n) => n.classList.remove('is-drag-over'));
      });
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.classList.add('is-drag-over');
      });
      el.addEventListener('dragleave', () => el.classList.remove('is-drag-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('is-drag-over');
        if (dragIndex !== null && dragIndex !== i) {
          store.reorderSlide(dragIndex, i);
          this.onToast?.(`Moved slide ${dragIndex + 1} → ${i + 1}`);
        }
        dragIndex = null;
      });
    });

    body.querySelectorAll('[data-move-up]').forEach((b) => b.addEventListener('click', () => store.moveSlide(Number(b.dataset.moveUp), -1)));
    body.querySelectorAll('[data-move-down]').forEach((b) => b.addEventListener('click', () => store.moveSlide(Number(b.dataset.moveDown), 1)));
    body.querySelectorAll('[data-dup-slide]').forEach((b) => b.addEventListener('click', () => {
      store.duplicateSlide(Number(b.dataset.dupSlide));
      this.onToast?.('Slide duplicated', 'success');
    }));
    body.querySelectorAll('[data-del-slide]').forEach((b) => b.addEventListener('click', () => {
      if (store.deleteSlide(Number(b.dataset.delSlide))) this.onToast?.('Slide removed');
    }));

    body.querySelector('#stage-prev')?.addEventListener('click', () => { if (idx > 0) store.selectSlide(idx - 1); });
    body.querySelector('#stage-next')?.addEventListener('click', () => { if (idx < project.slides.length - 1) store.selectSlide(idx + 1); });
    body.querySelector('#stage-export-png')?.addEventListener('click', async () => {
      await exportSlidePng(slide, project, idx + 1);
      store.bumpMetric('exportsCount');
      this.onToast?.('PNG frame exported', 'success');
    });
    body.querySelector('#stage-open-video')?.addEventListener('click', () => {
      window.location.hash = '#workspace/video';
      store.setWsTab('video');
    });
    body.querySelectorAll('[data-inspector-tab]').forEach((b) => {
      b.addEventListener('click', () => store.setInspectorTab(b.dataset.inspectorTab));
    });
  }

  /* =========================================================
     2. AI SLIDE GENERATOR (Local Rule-Based Outline Engine)
     ========================================================= */
  renderGenerator(body) {
    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>AI Slide Generator</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Local Outline Engine</span>
            </div>
            <p class="ws-panel-subtitle">Structured keyword-aware deck generation with speaker notes. Ready to connect to a cloud LLM API in Phase 2.</p>
          </div>
        </div>

        <div class="generator-grid">
          <div class="card gen-card">
            <div class="field">
              <span class="field-label">Quick Presets</span>
              <div class="gen-sample-chips">
                ${OUTLINE_PRESETS.map((p, i) => `
                  <button type="button" class="btn btn-secondary btn-sm" data-gen-preset="${i}">${escapeHtml(p.label)}</button>
                `).join('')}
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="gen-topic">Presentation Topic</label>
              <input id="gen-topic" class="input" type="text" value="${escapeHtml(this.genTopic)}" placeholder="e.g. Q4 Product Strategy & Priorities" />
            </div>

            <div class="field">
              <label class="field-label" for="gen-notes">Key Points / Outline (Optional, one per line)</label>
              <textarea id="gen-notes" class="textarea" rows="4" placeholder="Paste rough bullets or talking points…">${escapeHtml(this.genNotes)}</textarea>
            </div>

            <div class="gen-row">
              <div class="field">
                <label class="field-label" for="gen-tone">Presentation Tone</label>
                <select id="gen-tone" class="select">
                  <option value="executive" ${this.genTone === 'executive' ? 'selected' : ''}>Executive Brief</option>
                  <option value="pitch" ${this.genTone === 'pitch' ? 'selected' : ''}>Product Pitch</option>
                  <option value="educational" ${this.genTone === 'educational' ? 'selected' : ''}>Educational Lesson</option>
                  <option value="sales" ${this.genTone === 'sales' ? 'selected' : ''}>Sales Walkthrough</option>
                  <option value="technical" ${this.genTone === 'technical' ? 'selected' : ''}>Technical Overview</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="gen-count">Target Slide Count</label>
                <select id="gen-count" class="select">
                  ${[4, 5, 6, 7].map((c) => `<option value="${c}" ${Number(this.genCount) === c ? 'selected' : ''}>${c} slides</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="gen-theme">Default Theme</label>
              <select id="gen-theme" class="select">
                ${Object.values(THEMES).map((t) => `<option value="${t.id}" ${this.genTheme === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
              </select>
            </div>

            <button type="button" class="btn btn-primary btn-lg" id="gen-run-btn" style="width:100%;">
              ${icon('sparkles')}
              Generate Slide Outline
            </button>
          </div>

          <div class="card gen-card" id="gen-output-card">
            ${this.genPreviewSlides ? `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <h2 style="font-size:1.05rem;color:var(--heading);">Generated Outline (${this.genPreviewSlides.length} slides)</h2>
                <button type="button" class="btn btn-primary btn-sm" id="gen-open-deck">${icon('edit')} Open in Editor</button>
              </div>
              <div class="gen-outline-list">
                ${this.genPreviewSlides.map((s, i) => `
                  <div class="gen-outline-item">
                    <span class="gen-outline-num">${i + 1}</span>
                    <div>
                      <strong style="font-size:0.88rem;color:var(--heading);display:block;">${escapeHtml(s.title)}</strong>
                      <span style="font-size:0.78rem;color:var(--body);">${escapeHtml(s.layout)} · ${escapeHtml(s.kicker || 'Slide')}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div style="text-align:center;padding:42px 20px;color:var(--body);">
                <div style="width:48px;height:48px;border-radius:14px;background:var(--ice-blue);color:var(--royal-blue);display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">${icon('layers')}</div>
                <h2 style="font-size:1rem;color:var(--heading);margin-bottom:6px;">Your Outline Will Appear Here</h2>
                <p style="font-size:0.85rem;">Choose a quick preset or enter your own topic and key points on the left.</p>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-gen-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = OUTLINE_PRESETS[Number(btn.dataset.genPreset)];
        if (!p) return;
        this.genTopic = p.topic;
        this.genNotes = p.notes;
        this.genTone = p.tone;
        this.renderGenerator(body);
      });
    });

    body.querySelector('#gen-topic')?.addEventListener('input', (e) => { this.genTopic = e.target.value; });
    body.querySelector('#gen-notes')?.addEventListener('input', (e) => { this.genNotes = e.target.value; });
    body.querySelector('#gen-tone')?.addEventListener('change', (e) => { this.genTone = e.target.value; });
    body.querySelector('#gen-count')?.addEventListener('change', (e) => { this.genCount = Number(e.target.value); });
    body.querySelector('#gen-theme')?.addEventListener('change', (e) => { this.genTheme = e.target.value; });

    body.querySelector('#gen-run-btn')?.addEventListener('click', () => {
      const topic = this.genTopic.trim() || 'New Presentation Overview';
      const generated = generateSlidesLocally({
        topic,
        notes: this.genNotes,
        tone: this.genTone,
        slideCount: this.genCount,
        theme: this.genTheme,
      });
      this.genPreviewSlides = generated.slides || [];
      this.onToast?.(`Generated ${this.genPreviewSlides.length} slides with speaker notes`, 'success');
      this.renderGenerator(body);
    });

    body.querySelector('#gen-open-deck')?.addEventListener('click', () => {
      if (!this.genPreviewSlides?.length) return;
      store.createProject({
        title: this.genTopic.trim() || 'Generated Deck',
        theme: this.genTheme,
        slides: this.genPreviewSlides,
        transition: 'fade',
      });
      this.onToast?.('Project created and opened in Slide Editor', 'success');
      window.location.hash = '#workspace/editor';
      store.setWsTab('editor');
    });
  }

  /* =========================================================
     3. VIDEO CREATOR & FULL EXPORT SUITE
     ========================================================= */
  renderVideo(body, project) {
    if (this.playerIndex >= project.slides.length) this.playerIndex = 0;
    const totalSec = project.slides.reduce((acc, s) => acc + (Number(s.duration) || 4), 0);
    const ratio = project.aspectRatio || '16:9';
    const mp4Ok = supportsMp4Export();
    const webmOk = supportsWebMExport();
    const isRecording = Boolean(this.recordingFormat);

    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Video Creator &amp; Export Suite</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Client-Side MP4 &amp; WebM Export</span>
            </div>
            <p class="ws-panel-subtitle">Preview transitions, frame for landscape/square/vertical channels, and export MP4 or WebM video directly from your browser.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="vid-present-btn">${icon('play')} Fullscreen Presenter</button>
        </div>

        <div class="video-layout">
          <div class="card player-card">
            <div class="player-screen" id="video-player-screen" style="max-width:${getStageMaxWidth(ratio)};margin:0 auto;width:100%;"></div>

            <div class="player-progress"><div class="player-progress-fill" id="video-progress-fill" style="width:0%;"></div></div>

            <div class="player-controls">
              <div class="player-btn-group">
                <button type="button" class="btn btn-secondary btn-sm btn-icon" id="vid-prev" aria-label="Previous slide">${icon('prev')}</button>
                <button type="button" class="btn btn-primary btn-sm" id="vid-play-btn">${icon(this.playerPlaying ? 'pause' : 'play')}<span>${this.playerPlaying ? 'Pause' : 'Play'}</span></button>
                <button type="button" class="btn btn-secondary btn-sm btn-icon" id="vid-next" aria-label="Next slide">${icon('next')}</button>
                <button type="button" class="btn btn-ghost btn-sm btn-icon" id="vid-reset" title="Restart" aria-label="Restart">${icon('reset')}</button>
              </div>
              <span class="player-time" id="vid-time-label">${formatSeconds(this.playerElapsed)} / ${formatSeconds(totalSec)} · Slide ${this.playerIndex + 1}/${project.slides.length}</span>
            </div>

            <div class="mt-timeline" id="vid-timeline" aria-label="Multi-track timeline">
              <div class="mt-row">
                <div class="mt-track-label">${icon('video')}<span>Slides</span></div>
                <div class="mt-clips">
                  ${project.slides.map((s, i) => {
                    const dur = Math.max(2, Number(s.duration) || 4);
                    return `
                      <div class="mt-clip ${i === this.playerIndex ? 'is-active' : ''}" data-vid-jump="${i}" style="flex:${dur};">
                        <span class="mt-clip-title">${i + 1}. ${escapeHtml(s.title || 'Slide')}</span>
                        <div class="mt-clip-controls">
                          <button type="button" class="mt-nudge-btn" data-dur-nudge="${i}:-1" title="Decrease duration" aria-label="Shorten slide ${i + 1}">−</button>
                          <span>${dur}s</span>
                          <button type="button" class="mt-nudge-btn" data-dur-nudge="${i}:1" title="Increase duration" aria-label="Lengthen slide ${i + 1}">+</button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="mt-row">
                <div class="mt-track-label">${icon('music')}<span>Audio</span></div>
                <div class="mt-clips">
                  ${project.slides.map((s, i) => {
                    const dur = Math.max(2, Number(s.duration) || 4);
                    const cue = s.cue && s.cue !== 'none' ? s.cue : '';
                    const cueLabel = cue ? (CUE_SELECT_OPTIONS.find((c) => c.id === cue)?.label || cue) : '';
                    return `
                      <button type="button" class="mt-audio-cell ${cue ? '' : 'mt-audio-cell--silent'}" style="flex:${dur};" data-mt-cue="${cue}" title="${cue ? `Preview cue: ${cueLabel}` : 'Assign cues in Slide Editor → Design'}">
                        <span>${cue ? escapeHtml(cueLabel) : (project.audioPreset && project.audioPreset !== 'none' ? 'Ambient bed' : 'Silent')}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="mt-row">
                <div class="mt-track-label">${icon('captions')}<span>Captions</span></div>
                <div class="mt-clips">
                  ${project.slides.map((s, i) => {
                    const dur = Math.max(2, Number(s.duration) || 4);
                    const cap = getSlideCaptionText(s, project.captionsFromNotes !== false);
                    return `
                      <button type="button" class="mt-caption-cell ${cap ? '' : 'mt-caption-cell--empty'}" style="flex:${dur};" data-vid-jump="${i}" title="${escapeHtml(cap || 'No caption yet')}">
                        ${escapeHtml(cap ? cap.slice(0, 28) : '—')}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>

          <aside class="card gen-card" style="gap:16px;">
            <div class="field">
              <label class="field-label" for="vid-transition">Slide Transition</label>
              <select id="vid-transition" class="select">
                ${TRANSITION_OPTIONS.map((tr) => `<option value="${tr.id}" ${(project.transition || 'fade') === tr.id ? 'selected' : ''}>${escapeHtml(tr.label)}</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label class="field-label" for="vid-aspect">Video Aspect Ratio</label>
              <select id="vid-aspect" class="select">
                ${ASPECT_RATIOS.map((a) => `<option value="${a.id}" ${ratio === a.id ? 'selected' : ''}>${escapeHtml(a.label)} (${a.width}×${a.height})</option>`).join('')}
              </select>
            </div>

            <div class="field">
              <label class="field-label" for="vid-audio">Background Audio Mix</label>
              <select id="vid-audio" class="select">
                ${AMBIENT_PRESETS.map((p) => `<option value="${p.id}" ${(project.audioPreset || 'none') === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
              </select>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-subtle);">
              <label style="display:flex;align-items:center;gap:8px;font-size:0.8rem;font-weight:600;color:var(--heading);cursor:pointer;">
                <input type="checkbox" id="vid-captions-toggle" ${project.showCaptions ? 'checked' : ''} />
                <span>Burn captions into video</span>
              </label>
              <label style="display:flex;align-items:center;gap:8px;font-size:0.75rem;color:var(--body);cursor:pointer;">
                <input type="checkbox" id="vid-captions-notes" ${project.captionsFromNotes !== false ? 'checked' : ''} />
                <span>Use speaker notes if caption blank</span>
              </label>
            </div>

            <hr style="border:none;border-top:1px solid var(--border);" />

            <div style="display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="btn btn-primary" id="export-mp4-btn" ${mp4Ok && !isRecording ? '' : 'disabled'}>
                ${icon('film')}
                <span>${this.recordingFormat === 'mp4' ? `Recording MP4 ${this.exportProgress}%…` : 'Export MP4 Video (Beta)'}</span>
              </button>
              <button type="button" class="btn btn-secondary" id="export-webm-btn" ${webmOk && !isRecording ? '' : 'disabled'}>
                ${icon('video')}
                <span>${this.recordingFormat === 'webm' ? `Recording WebM ${this.exportProgress}%…` : 'Export WebM Video (Beta)'}</span>
              </button>
              <button type="button" class="btn btn-secondary" id="export-srt-btn">${icon('captions')} Subtitles (.srt)</button>
              <button type="button" class="btn btn-secondary" id="export-png-btn">${icon('image')} Current Slide PNG</button>
              <button type="button" class="btn btn-secondary" id="export-md-btn">${icon('fileText')} Narration Script (.md)</button>
              <button type="button" class="btn btn-ghost" id="export-json-btn">${icon('download')} Project Backup (.json)</button>
            </div>

            <div class="notice">
              ${icon('info')}
              <div>${mp4Ok ? 'MP4 and WebM record directly in your browser using HTML5 Canvas + MediaRecorder with optional ambient audio. Server-rendered 1080p MP4 with neural voices is planned for Phase 2.' : webmOk ? 'Native MP4 recording is unavailable in this browser — use Chrome, Edge, or Safari for MP4, or export WebM below.' : 'MediaRecorder is unavailable in this browser. Use PNG, Markdown script, or JSON exports.'}</div>
            </div>
          </aside>
        </div>
      </div>
    `;

    this.drawPlayerFrame(project);

    body.querySelector('#vid-present-btn')?.addEventListener('click', () => this.openPresenter(this.playerIndex));
    body.querySelector('#vid-transition')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ transition: e.target.value });
      this.drawPlayerFrame(store.getActiveProject(), true);
    });
    body.querySelector('#vid-aspect')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ aspectRatio: e.target.value });
      this.renderVideo(body, store.getActiveProject());
    });
    body.querySelector('#vid-audio')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ audioPreset: e.target.value });
    });

    body.querySelector('#vid-prev')?.addEventListener('click', () => {
      this.stopPlayer();
      this.playerIndex = Math.max(0, this.playerIndex - 1);
      this.playerElapsed = this.getElapsedBefore(project, this.playerIndex);
      this.renderVideo(body, project);
    });
    body.querySelector('#vid-next')?.addEventListener('click', () => {
      this.stopPlayer();
      this.playerIndex = Math.min(project.slides.length - 1, this.playerIndex + 1);
      this.playerElapsed = this.getElapsedBefore(project, this.playerIndex);
      this.renderVideo(body, project);
    });
    body.querySelector('#vid-reset')?.addEventListener('click', () => {
      this.stopPlayer();
      this.playerIndex = 0;
      this.playerElapsed = 0;
      this.renderVideo(body, project);
    });
    body.querySelector('#vid-play-btn')?.addEventListener('click', () => {
      if (this.playerPlaying) {
        this.stopPlayer();
        this.renderVideo(body, project);
      } else {
        this.startPlayer(body, project);
      }
    });
    body.querySelectorAll('[data-vid-jump]').forEach((b) => {
      b.addEventListener('click', (e) => {
        if (e.target.closest('[data-dur-nudge]')) return;
        this.stopPlayer();
        this.playerIndex = Number(b.dataset.vidJump);
        this.playerElapsed = this.getElapsedBefore(project, this.playerIndex);
        this.renderVideo(body, project);
      });
    });

    body.querySelectorAll('[data-dur-nudge]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const [iStr, deltaStr] = btn.dataset.durNudge.split(':');
        const sIdx = Number(iStr);
        const delta = Number(deltaStr);
        const target = project.slides[sIdx];
        if (!target) return;
        const nextDur = Math.max(2, Math.min(15, (Number(target.duration) || 4) + delta));
        store.selectSlide(sIdx);
        store.updateActiveSlide({ duration: nextDur });
        this.render();
      });
    });

    body.querySelectorAll('[data-mt-cue]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.mtCue;
        if (c) audioService.playCue(c);
        else this.onToast?.('Set per-slide audio cues inside Slide Editor → Design.');
      });
    });

    body.querySelector('#vid-captions-toggle')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ showCaptions: e.target.checked });
      this.drawPlayerFrame(store.getActiveProject(), false);
    });
    body.querySelector('#vid-captions-notes')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ captionsFromNotes: e.target.checked });
      this.renderVideo(body, store.getActiveProject());
    });
    body.querySelector('#export-srt-btn')?.addEventListener('click', () => {
      exportSrtCaptions(store.getActiveProject());
      store.bumpMetric('exportsCount');
      this.onToast?.('.srt subtitles exported', 'success');
    });

    const runVideoExport = async (format) => {
      if (this.recordingFormat) return;
      this.stopPlayer();
      this.recordingFormat = format;
      this.exportProgress = 0;
      this.renderVideo(body, project);
      const label = format.toUpperCase();
      try {
        const fn = format === 'mp4' ? exportMp4Video : exportWebMVideo;
        await fn(project, {
          onProgress: (pct) => {
            this.exportProgress = pct;
            const span = body.querySelector(`#export-${format}-btn span`);
            if (span) span.textContent = `Recording ${label} ${pct}%…`;
          },
        });
        store.bumpMetric('exportsCount');
        this.onToast?.(`${label} video exported successfully`, 'success');
      } catch (err) {
        this.onToast?.(err?.message || `${label} export failed in this browser.`);
      } finally {
        this.recordingFormat = null;
        this.exportProgress = 0;
        this.renderVideo(body, store.getActiveProject());
      }
    };

    body.querySelector('#export-mp4-btn')?.addEventListener('click', () => runVideoExport('mp4'));
    body.querySelector('#export-webm-btn')?.addEventListener('click', () => runVideoExport('webm'));
    body.querySelector('#export-png-btn')?.addEventListener('click', async () => {
      await exportSlidePng(project.slides[this.playerIndex], project, this.playerIndex + 1);
      store.bumpMetric('exportsCount');
      this.onToast?.('PNG frame downloaded', 'success');
    });
    body.querySelector('#export-md-btn')?.addEventListener('click', () => {
      exportMarkdownScript(project);
      store.bumpMetric('exportsCount');
      this.onToast?.('Markdown narration script downloaded', 'success');
    });
    body.querySelector('#export-json-btn')?.addEventListener('click', () => {
      exportProjectJson(project);
      store.bumpMetric('exportsCount');
      this.onToast?.('JSON project backup downloaded', 'success');
    });
  }

  getElapsedBefore(project, slideIndex) {
    let sum = 0;
    for (let i = 0; i < slideIndex; i += 1) {
      sum += Number(project.slides[i]?.duration) || 4;
    }
    return sum;
  }

  drawPlayerFrame(project, animate = false) {
    const screen = this.container.querySelector('#video-player-screen');
    if (!screen) return;
    const s = project.slides[this.playerIndex];
    const animClass = animate ? `slide-anim-${project.transition || 'fade'}` : '';
    screen.innerHTML = renderSlideHtml(s, {
      themeId: project.theme,
      font: project.font,
      bgStyle: project.bgStyle,
      customAccent: project.customAccent,
      brandFooter: project.brandFooter,
      aspectRatio: project.aspectRatio || '16:9',
      slideNumber: this.playerIndex + 1,
      totalSlides: project.slides.length,
      projectTitle: project.title,
      animClass,
      motion: animate ? (s.motion || 'stagger') : '',
      motionSpeed: s.motionSpeed || 'balanced',
      kenBurns: this.playerPlaying ? (s.kenBurns || 'none') : 'none',
      captionText: getSlideCaptionText(s, project.captionsFromNotes !== false),
      showCaptions: Boolean(project.showCaptions),
    });
    const totalSec = project.slides.reduce((acc, sl) => acc + (Number(sl.duration) || 4), 0) || 1;
    const fill = this.container.querySelector('#video-progress-fill');
    if (fill) fill.style.width = `${Math.min(100, (this.playerElapsed / totalSec) * 100)}%`;
    const timeLabel = this.container.querySelector('#vid-time-label');
    if (timeLabel) timeLabel.textContent = `${formatSeconds(this.playerElapsed)} / ${formatSeconds(totalSec)} · Slide ${this.playerIndex + 1}/${project.slides.length}`;
    this.container.querySelectorAll('.mt-clip[data-vid-jump]').forEach((seg, i) => seg.classList.toggle('is-active', i === this.playerIndex));
  }

  startPlayer(body, project) {
    const totalSec = project.slides.reduce((acc, s) => acc + (Number(s.duration) || 4), 0);
    if (this.playerElapsed >= totalSec) {
      this.playerIndex = 0;
      this.playerElapsed = 0;
    }
    this.playerPlaying = true;
    const playBtn = body.querySelector('#vid-play-btn');
    if (playBtn) playBtn.innerHTML = `${icon('pause')}<span>Pause</span>`;
    if (project.audioPreset && project.audioPreset !== 'none') {
      audioService.playPreset(project.audioPreset, project.audioVolume || 0.35);
    }
    this.drawPlayerFrame(project, true);

    this.playerTimer = setInterval(() => {
      this.playerElapsed += 0.2;
      let acc = 0;
      let nextIdx = 0;
      for (let i = 0; i < project.slides.length; i += 1) {
        acc += Number(project.slides[i].duration) || 4;
        if (this.playerElapsed < acc) {
          nextIdx = i;
          break;
        }
        nextIdx = project.slides.length - 1;
      }
      if (this.playerElapsed >= totalSec) {
        this.playerElapsed = totalSec;
        this.stopPlayer();
        this.drawPlayerFrame(project, false);
        const btn = body.querySelector('#vid-play-btn');
        if (btn) btn.innerHTML = `${icon('play')}<span>Play</span>`;
        return;
      }
      const changed = nextIdx !== this.playerIndex;
      this.playerIndex = nextIdx;
      if (changed) {
        const nextCue = project.slides[nextIdx]?.cue;
        if (nextCue && nextCue !== 'none') audioService.playCue(nextCue);
      }
      this.drawPlayerFrame(project, changed);
    }, 200);
  }

  /* =========================================================
     3B. BRAND KITS (Phase 3 Reusable & Shareable Presets)
     ========================================================= */
  renderBrands(body, project) {
    const kits = store.state.brandKits || [];
    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Brand Kits</h1>
              <span class="badge badge-live"><span class="badge-dot"></span>Free Forever · Shareable JSON</span>
            </div>
            <p class="ws-panel-subtitle">Save reusable palettes, typography, textures, and footer labels. Apply in one click or share .brandkit.json files freely.</p>
          </div>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            ${icon('upload')} Import .brandkit.json
            <input id="bk-import-input" type="file" accept=".json,application/json" hidden />
          </label>
        </div>

        <div class="card gen-card" style="margin-bottom:24px;">
          <h2 style="font-size:1rem;color:var(--heading);">Create Custom Brand Kit</h2>
          <div class="bk-form-row">
            <div class="field">
              <label class="field-label" for="bk-name">Kit Name</label>
              <input id="bk-name" class="input" type="text" value="${escapeHtml(this.bkName)}" placeholder="e.g. Q4 Product Brand" />
            </div>
            <div class="field">
              <label class="field-label" for="bk-footer">Footer Brand Label</label>
              <input id="bk-footer" class="input" type="text" value="${escapeHtml(this.bkFooter)}" placeholder="e.g. Acme Labs" />
            </div>
            <div class="field">
              <label class="field-label" for="bk-accent">Accent Colour</label>
              <input id="bk-accent" type="color" value="${escapeHtml(this.bkAccent)}" style="width:100%;height:38px;padding:2px;border:1px solid var(--border);border-radius:8px;cursor:pointer;" />
            </div>
          </div>
          <div class="bk-form-row">
            <div class="field">
              <label class="field-label" for="bk-theme">Base Theme</label>
              <select id="bk-theme" class="select">
                ${Object.values(THEMES).map((t) => `<option value="${t.id}" ${this.bkTheme === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label" for="bk-font">Typography</label>
              <select id="bk-font" class="select">
                ${FONT_OPTIONS.map((f) => `<option value="${f.id}" ${this.bkFont === f.id ? 'selected' : ''}>${escapeHtml(f.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label class="field-label" for="bk-bg">Background Texture</label>
              <select id="bk-bg" class="select">
                ${BG_STYLES.map((b) => `<option value="${b.id}" ${this.bkBg === b.id ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="bk-save-btn">${icon('plus')} Save Brand Kit</button>
            <button type="button" class="btn btn-secondary btn-sm" id="bk-from-deck-btn">Copy From Current Deck</button>
          </div>
        </div>

        <div class="brandkit-grid">
          ${kits.map((kit) => {
            const theme = THEMES[kit.theme] || THEMES.royal;
            const acc = kit.customAccent || theme.accent;
            return `
              <article class="card brandkit-card">
                <div class="brandkit-preview" style="background:${theme.bg};color:${theme.heading};">
                  <div>
                    <div style="font-size:0.95rem;font-weight:700;">${escapeHtml(kit.name)}</div>
                    <div style="font-size:0.72rem;opacity:0.75;">${escapeHtml(kit.footerLabel || 'No footer label')}</div>
                  </div>
                  <span class="brandkit-swatch" style="background:${escapeHtml(acc)};"></span>
                </div>
                <div style="font-size:0.76rem;color:var(--body);">Theme: ${escapeHtml(theme.name)} · Font: ${escapeHtml(kit.font)} · Texture: ${escapeHtml(kit.bgStyle)}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;">
                  <button type="button" class="btn btn-primary btn-sm" data-bk-apply="${kit.id}">Apply to Deck</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-bk-export="${kit.id}" title="Export JSON">${icon('download')}</button>
                  ${kit.builtIn ? '' : `<button type="button" class="btn btn-ghost btn-sm" data-bk-del="${kit.id}" title="Delete">${icon('trash')}</button>`}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;

    body.querySelector('#bk-name')?.addEventListener('input', (e) => { this.bkName = e.target.value; });
    body.querySelector('#bk-footer')?.addEventListener('input', (e) => { this.bkFooter = e.target.value; });
    body.querySelector('#bk-accent')?.addEventListener('input', (e) => { this.bkAccent = e.target.value; });
    body.querySelector('#bk-theme')?.addEventListener('change', (e) => { this.bkTheme = e.target.value; });
    body.querySelector('#bk-font')?.addEventListener('change', (e) => { this.bkFont = e.target.value; });
    body.querySelector('#bk-bg')?.addEventListener('change', (e) => { this.bkBg = e.target.value; });

    body.querySelector('#bk-from-deck-btn')?.addEventListener('click', () => {
      this.bkName = `${project.title} Style`;
      this.bkTheme = project.theme;
      this.bkAccent = project.customAccent || THEMES[project.theme]?.accent || '#2563EB';
      this.bkFont = project.font || 'sans';
      this.bkBg = project.bgStyle || 'orb';
      this.bkFooter = project.brandFooter || '';
      this.renderBrands(body, project);
    });

    body.querySelector('#bk-save-btn')?.addEventListener('click', () => {
      if (!this.bkName.trim()) {
        this.onToast?.('Enter a name for your Brand Kit.');
        return;
      }
      store.saveBrandKit({
        name: this.bkName.trim(),
        theme: this.bkTheme,
        customAccent: this.bkAccent,
        font: this.bkFont,
        bgStyle: this.bkBg,
        footerLabel: this.bkFooter.trim(),
      });
      this.bkName = '';
      this.onToast?.('Brand Kit saved locally', 'success');
    });

    body.querySelector('#bk-import-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const kit = parsed?.kit || parsed;
          if (!kit || !kit.name) throw new Error('Invalid Brand Kit JSON.');
          store.saveBrandKit({ ...kit, id: undefined });
          this.onToast?.(`Imported "${kit.name}"`, 'success');
        } catch (err) {
          this.onToast?.(err.message || 'Could not import Brand Kit.');
        }
      };
      reader.readAsText(file);
    });

    body.querySelectorAll('[data-bk-apply]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const applied = store.applyBrandKit(btn.dataset.bkApply);
        if (applied) {
          this.onToast?.(`Applied "${applied.name}" to ${project.title}`, 'success');
        }
      });
    });
    body.querySelectorAll('[data-bk-export]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kit = store.state.brandKits.find((k) => k.id === btn.dataset.bkExport);
        if (kit) {
          exportBrandKitJson(kit);
          this.onToast?.('Brand Kit JSON downloaded', 'success');
        }
      });
    });
    body.querySelectorAll('[data-bk-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.deleteBrandKit(btn.dataset.bkDel);
        this.onToast?.('Brand Kit removed');
      });
    });
  }

  /* =========================================================
     4. TEMPLATES LIBRARY
     ========================================================= */
  renderTemplates(body) {
    const filtered = this.tplCategory === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === this.tplCategory);

    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Starter Templates</h1>
              <span class="badge badge-live"><span class="badge-dot"></span>${TEMPLATES.length} Ready Decks</span>
            </div>
            <p class="ws-panel-subtitle">Choose a structured template to start editing immediately.</p>
          </div>
        </div>

        <div class="filter-tabs" style="justify-content:flex-start;margin-bottom:24px;">
          ${TEMPLATE_CATEGORIES.map((cat) => `
            <button type="button" class="filter-tab ${this.tplCategory === cat ? 'is-active' : ''}" data-ws-tpl-cat="${cat}">${escapeHtml(cat)}</button>
          `).join('')}
        </div>

        <div class="templates-grid">
          ${filtered.map((t) => `
            <article class="card card-interactive template-card">
              <div class="template-thumb" data-ws-tpl-prev="${t.id}">
                ${renderSlideHtml(t.slides[0], { themeId: t.theme, showMeta: false })}
                <span class="template-cat-badge">${escapeHtml(t.category)}</span>
              </div>
              <div class="template-body">
                <h3>${escapeHtml(t.title)}</h3>
                <p>${escapeHtml(t.description)}</p>
                <div class="template-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-ws-tpl-prev="${t.id}">${icon('eye')} Preview</button>
                  <button type="button" class="btn btn-primary btn-sm" data-ws-tpl-use="${t.id}">${icon('edit')} Use Template</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    body.querySelectorAll('[data-ws-tpl-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        this.tplCategory = b.dataset.wsTplCat;
        this.renderTemplates(body);
      });
    });
    body.querySelectorAll('[data-ws-tpl-prev]').forEach((b) => {
      b.addEventListener('click', () => {
        openTemplatePreviewModal(b.dataset.wsTplPrev, {
          onUseTemplate: (id) => {
            store.createFromTemplate(id);
            this.onToast?.('Template loaded into Slide Editor', 'success');
            window.location.hash = '#workspace/editor';
            store.setWsTab('editor');
          },
        });
      });
    });
    body.querySelectorAll('[data-ws-tpl-use]').forEach((b) => {
      b.addEventListener('click', () => {
        store.createFromTemplate(b.dataset.wsTplUse);
        this.onToast?.('Template loaded into Slide Editor', 'success');
        window.location.hash = '#workspace/editor';
        store.setWsTab('editor');
      });
    });
  }

  /* =========================================================
     5. AUDIO STUDIO (Ambient Beds, Subtle Cues & TTS Voiceover)
     ========================================================= */
  renderAudio(body, project) {
    const activeSlide = project.slides[store.state.activeSlideIndex] || project.slides[0];
    const voices = audioService.getVoices();
    const defaultScript = activeSlide?.notes?.trim()
      ? activeSlide.notes.trim()
      : `${activeSlide?.title || ''}. ${activeSlide?.subtitle || ''}`.trim();
    const fullDeckScript = project.slides
      .map((s, i) => `Slide ${i + 1}: ${s.notes?.trim() || `${s.title}. ${s.subtitle || ''}`}`)
      .join(' ');

    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Audio Studio</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Web Audio + SpeechSynthesis</span>
            </div>
            <p class="ws-panel-subtitle">Select ambient background music, preview understated studio cues, or test narration pacing.</p>
          </div>
        </div>

        <div class="audio-grid">
          <div class="card audio-card">
            <h2 style="font-size:1.05rem;display:flex;align-items:center;gap:8px;color:var(--heading);">${icon('music')} Background Music Beds</h2>
            <div class="audio-track-list">
              ${AMBIENT_PRESETS.map((p) => `
                <div class="audio-track ${(project.audioPreset || 'none') === p.id ? 'is-selected' : ''}">
                  <div>
                    <strong style="font-size:0.88rem;color:var(--heading);display:block;">${escapeHtml(p.name)}</strong>
                    <span style="font-size:0.78rem;color:var(--body);">${escapeHtml(p.description)}</span>
                  </div>
                  <div style="display:flex;gap:6px;">
                    ${p.id !== 'none' ? `
                      <button type="button" class="btn btn-ghost btn-sm" data-aud-prev="${p.id}">
                        ${this.audioPreviewing === p.id ? `${icon('pause')} Stop` : `${icon('play')} Preview`}
                      </button>
                    ` : ''}
                    <button type="button" class="btn ${(project.audioPreset || 'none') === p.id ? 'btn-primary' : 'btn-secondary'} btn-sm" data-aud-select="${p.id}">
                      ${(project.audioPreset || 'none') === p.id ? 'Selected' : 'Use'}
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="field">
              <div style="display:flex;justify-content:space-between;">
                <label class="field-label" for="aud-vol">Master Volume</label>
                <span id="aud-vol-lbl" style="font-size:0.78rem;font-weight:700;color:var(--royal-blue);">${Math.round((project.audioVolume ?? 0.4) * 100)}%</span>
              </div>
              <input id="aud-vol" class="range-input" type="range" min="0" max="1" step="0.05" value="${project.audioVolume ?? 0.4}" />
            </div>

            <div class="field">
              <label class="field-label" for="aud-upload">Load Local Audio File (Session Only)</label>
              <input id="aud-upload" class="input" type="file" accept="audio/*" />
              ${audioService.localAudioName ? `<span style="font-size:0.78rem;color:var(--royal-blue);margin-top:4px;">Loaded: ${escapeHtml(audioService.localAudioName)}</span>` : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:24px;">
            <div class="card audio-card">
              <h2 style="font-size:1.05rem;display:flex;align-items:center;gap:8px;color:var(--heading);">${icon('mic')} Voiceover Script Preview</h2>
              <div class="field">
                <label class="field-label" for="tts-voice">Browser Voice</label>
                <select id="tts-voice" class="select">
                  <option value="">System Default Voice</option>
                  ${voices.slice(0, 24).map((v) => `<option value="${escapeHtml(v.name)}" ${this.selectedVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <div style="display:flex;justify-content:space-between;">
                  <label class="field-label" for="tts-rate">Speaking Rate</label>
                  <span id="tts-rate-lbl" style="font-size:0.78rem;font-weight:700;color:var(--royal-blue);">${this.speechRate.toFixed(1)}×</span>
                </div>
                <input id="tts-rate" class="range-input" type="range" min="0.7" max="1.4" step="0.1" value="${this.speechRate}" />
              </div>
              <div class="field">
                <label class="field-label" for="tts-text">Narration Text</label>
                <textarea id="tts-text" class="textarea" rows="3">${escapeHtml(defaultScript)}</textarea>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-primary btn-sm" id="tts-speak-btn">${icon('volume')} Read Script</button>
                <button type="button" class="btn btn-secondary btn-sm" id="tts-deck-btn">${icon('play')} Preview Full Deck</button>
                <button type="button" class="btn btn-ghost btn-sm" id="tts-stop-btn">Stop</button>
              </div>
              <div style="font-size:0.78rem;color:var(--muted);">Estimated full-deck narration: ~${formatSeconds(estimateReadingSeconds(fullDeckScript))} at 140 wpm.</div>
            </div>

            <div class="card audio-card">
              <h2 style="font-size:1.05rem;display:flex;align-items:center;gap:8px;color:var(--heading);">${icon('volume')} Presentation Cues</h2>
              <div class="cue-grid">
                ${AUDIO_CUES.map((c) => `
                  <button type="button" class="cue-btn" data-cue-play="${c.id}">
                    <div><strong>${escapeHtml(c.label)}</strong><span>${escapeHtml(c.desc)}</span></div>
                    ${icon('play')}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-aud-prev]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.audPrev;
        if (this.audioPreviewing === id) {
          audioService.stop();
          this.audioPreviewing = null;
        } else {
          audioService.playPreset(id, project.audioVolume ?? 0.4);
          this.audioPreviewing = id;
        }
        this.renderAudio(body, project);
      });
    });

    body.querySelectorAll('[data-aud-select]').forEach((b) => {
      b.addEventListener('click', () => {
        store.updateProjectMeta({ audioPreset: b.dataset.audSelect });
        this.onToast?.('Background audio preference saved', 'success');
        this.renderAudio(body, store.getActiveProject());
      });
    });

    body.querySelector('#aud-vol')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value);
      body.querySelector('#aud-vol-lbl').textContent = `${Math.round(vol * 100)}%`;
      store.updateProjectMeta({ audioVolume: vol });
      audioService.setVolume(vol);
    });

    body.querySelector('#aud-upload')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      audioService.loadLocalFile(file);
      store.updateProjectMeta({ audioPreset: 'local' });
      this.onToast?.(`Loaded ${file.name} for session preview`, 'success');
      this.renderAudio(body, store.getActiveProject());
    });

    body.querySelector('#tts-voice')?.addEventListener('change', (e) => { this.selectedVoice = e.target.value; });
    body.querySelector('#tts-rate')?.addEventListener('input', (e) => {
      this.speechRate = Number(e.target.value);
      body.querySelector('#tts-rate-lbl').textContent = `${this.speechRate.toFixed(1)}×`;
    });
    body.querySelector('#tts-speak-btn')?.addEventListener('click', () => {
      const txt = body.querySelector('#tts-text')?.value || '';
      if (!audioService.supportsSpeech()) return this.onToast?.('Speech synthesis unavailable in this browser.');
      audioService.speakPreview(txt, this.speechRate, this.selectedVoice);
    });
    body.querySelector('#tts-deck-btn')?.addEventListener('click', () => {
      if (!audioService.supportsSpeech()) return this.onToast?.('Speech synthesis unavailable in this browser.');
      audioService.speakPreview(fullDeckScript, this.speechRate, this.selectedVoice);
      this.onToast?.('Previewing full deck narration');
    });
    body.querySelector('#tts-stop-btn')?.addEventListener('click', () => audioService.stopSpeech());

    body.querySelectorAll('[data-cue-play]').forEach((b) => {
      b.addEventListener('click', () => audioService.playCue(b.dataset.cuePlay));
    });
  }

  /* =========================================================
     6. MY PROJECTS & DECK HEALTH ANALYTICS
     ========================================================= */
  renderProjects(body) {
    const active = store.getActiveProject();
    const health = analyzeDeck(active);

    body.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>My Projects</h1>
              <span class="badge badge-live"><span class="badge-dot"></span>${store.state.projects.length} Saved Locally</span>
            </div>
            <p class="ws-panel-subtitle">Private localStorage workspace with JSON backup and active deck readiness analytics.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" id="proj-review-exp">${icon('messageSquare')} Export Review Pack</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              ${icon('upload')} Import JSON
              <input id="proj-import-input" type="file" accept=".json,application/json" hidden />
            </label>
            <button type="button" class="btn btn-primary btn-sm" id="proj-new-btn">${icon('plus')} New Blank Deck</button>
          </div>
        </div>

        <div class="analytics-bar">
          <div class="analytics-stat"><strong>${health.slideCount}</strong><span>Active Deck Slides</span></div>
          <div class="analytics-stat"><strong>${formatSeconds(health.totalDuration)}</strong><span>Estimated Runtime</span></div>
          <div class="analytics-stat"><strong>${health.captionedSlides}/${health.slideCount}</strong><span>Captioned Slides</span></div>
          <div class="analytics-stat"><strong>${health.openComments}</strong><span>Open Review Notes</span></div>
        </div>

        <div class="readiness-panel">
          <strong>${icon('barChart')} Readiness Check (${escapeHtml(active.title)}):</strong>
          ${health.tips.map((tip) => `<span class="readiness-chip">${escapeHtml(tip)}</span>`).join('')}
        </div>

        <div class="projects-grid">
          ${store.state.projects.map((p) => `
            <article class="card project-card ${p.id === active.id ? 'project-card--active' : ''}">
              <div class="project-card-preview" data-proj-open="${p.id}">
                ${renderSlideHtml(p.slides[0], {
                  themeId: p.theme,
                  font: p.font,
                  bgStyle: p.bgStyle,
                  customAccent: p.customAccent,
                  showMeta: false,
                })}
              </div>
              <div class="project-card-body">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <h3 class="project-card-title">${escapeHtml(p.title)}</h3>
                  ${p.id === active.id ? `<span class="badge badge-blue">Active</span>` : ''}
                </div>
                <div class="project-card-meta">${p.slides.length} slides · ${escapeHtml(p.aspectRatio || '16:9')} · Updated ${escapeHtml(formatRelativeDate(p.updatedAt))}</div>
                <div class="project-card-actions">
                  <button type="button" class="btn btn-primary btn-sm" data-proj-open="${p.id}">Open</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-proj-dup="${p.id}" title="Duplicate">${icon('copy')}</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-proj-exp="${p.id}" title="Export JSON">${icon('download')}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-proj-del="${p.id}" title="Delete" ${store.state.projects.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    body.querySelector('#proj-review-exp')?.addEventListener('click', () => {
      exportReviewPackJson(active);
      store.bumpMetric('exportsCount');
      this.onToast?.('Review pack (.review.json) exported', 'success');
    });

    body.querySelector('#proj-new-btn')?.addEventListener('click', () => {
      store.createProject({ title: 'Untitled Presentation' });
      this.onToast?.('Created new blank deck', 'success');
      window.location.hash = '#workspace/editor';
      store.setWsTab('editor');
    });

    body.querySelector('#proj-import-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !Array.isArray(parsed.slides) || !parsed.slides.length) {
            throw new Error('Invalid SlideFlow JSON format.');
          }
          store.importProjectJson(parsed);
          this.onToast?.(`Imported "${parsed.title || 'Project'}"`, 'success');
        } catch (err) {
          this.onToast?.(err.message || 'Could not parse JSON backup.');
        }
      };
      reader.readAsText(file);
    });

    body.querySelectorAll('[data-proj-open]').forEach((el) => {
      el.addEventListener('click', () => {
        store.openProject(el.dataset.projOpen);
        window.location.hash = '#workspace/editor';
        store.setWsTab('editor');
      });
    });
    body.querySelectorAll('[data-proj-dup]').forEach((el) => {
      el.addEventListener('click', () => {
        store.duplicateProject(el.dataset.projDup);
        this.onToast?.('Project duplicated', 'success');
      });
    });
    body.querySelectorAll('[data-proj-exp]').forEach((el) => {
      el.addEventListener('click', () => {
        const proj = store.state.projects.find((p) => p.id === el.dataset.projExp);
        if (proj) {
          exportProjectJson(proj);
          store.bumpMetric('exportsCount');
          this.onToast?.('JSON backup exported', 'success');
        }
      });
    });
    body.querySelectorAll('[data-proj-del]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.projDel;
        const proj = store.state.projects.find((p) => p.id === id);
        if (!proj) return;
        openConfirmModal({
          title: 'Delete Presentation?',
          message: `Remove "${proj.title}" from your local browser workspace? Export a JSON backup first if you want to keep it.`,
          confirmLabel: 'Delete Deck',
          onConfirm: () => {
            store.deleteProject(id);
            this.onToast?.('Project removed');
          },
        });
      });
    });
  }

  /* =========================================================
     FULLSCREEN PRESENTER MODE (Clean, Speaker Notes + Timer)
     ========================================================= */
  openPresenter(startIndex = 0) {
    this.stopPlayer();
    const project = store.getActiveProject();
    if (!project) return;
    store.bumpMetric('presentationsRun');
    this.presenterIndex = Math.min(Math.max(0, startIndex), project.slides.length - 1);
    this.presenterElapsed = 0;

    const el = document.createElement('div');
    el.className = 'presenter-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="presenter-top">
        <div style="display:flex;align-items:center;gap:12px;">
          <strong>${escapeHtml(project.title)}</strong>
          <span id="pres-counter" style="opacity:0.75;font-size:0.85rem;"></span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span id="pres-timer" style="font-family:var(--font-mono);font-size:0.85rem;opacity:0.85;">0:00</span>
          <button type="button" class="btn btn-ghost-light btn-sm" id="pres-cue-btn">${icon('volume')} Cue</button>
          <button type="button" class="btn btn-white btn-sm" id="pres-close-btn">${icon('close')} Exit</button>
        </div>
      </div>
      <div class="presenter-stage-wrap">
        <div class="presenter-stage" id="pres-stage" style="max-width:${project.aspectRatio === '9:16' ? '380px' : project.aspectRatio === '1:1' ? '620px' : '960px'};"></div>
      </div>
      <div class="presenter-notes" id="pres-notes"></div>
      <div class="presenter-controls">
        <button type="button" class="btn btn-ghost-light btn-sm" id="pres-prev">${icon('prev')} Prev</button>
        <button type="button" class="btn btn-ghost-light btn-sm" id="pres-next">Next ${icon('next')}</button>
      </div>
    `;
    document.body.appendChild(el);
    this.presenterEl = el;

    const paint = () => {
      const s = project.slides[this.presenterIndex];
      if (s.cue && s.cue !== 'none') audioService.playCue(s.cue);
      el.querySelector('#pres-stage').innerHTML = renderSlideHtml(s, {
        themeId: project.theme,
        font: project.font,
        bgStyle: project.bgStyle,
        customAccent: project.customAccent,
        brandFooter: project.brandFooter,
        aspectRatio: project.aspectRatio || '16:9',
        slideNumber: this.presenterIndex + 1,
        totalSlides: project.slides.length,
        projectTitle: project.title,
        animClass: `slide-anim-${project.transition || 'fade'}`,
        motion: s.motion || 'stagger',
        motionSpeed: s.motionSpeed || 'balanced',
        kenBurns: s.kenBurns || 'none',
        captionText: getSlideCaptionText(s, project.captionsFromNotes !== false),
        showCaptions: Boolean(project.showCaptions),
      });
      el.querySelector('#pres-counter').textContent = `Slide ${this.presenterIndex + 1} of ${project.slides.length}`;
      el.querySelector('#pres-notes').textContent = s.notes?.trim() ? `Notes: ${s.notes}` : 'No speaker notes for this slide.';
      el.querySelector('#pres-prev').disabled = this.presenterIndex === 0;
      el.querySelector('#pres-next').disabled = this.presenterIndex === project.slides.length - 1;
    };

    const next = () => { if (this.presenterIndex < project.slides.length - 1) { this.presenterIndex++; paint(); } };
    const prev = () => { if (this.presenterIndex > 0) { this.presenterIndex--; paint(); } };

    el.querySelector('#pres-prev').addEventListener('click', prev);
    el.querySelector('#pres-next').addEventListener('click', next);
    el.querySelector('#pres-cue-btn').addEventListener('click', () => audioService.playCue('chime'));
    el.querySelector('#pres-close-btn').addEventListener('click', () => this.closePresenter());

    this.presenterKeyFn = (e) => {
      if (e.key === 'Escape') this.closePresenter();
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') prev();
    };
    document.addEventListener('keydown', this.presenterKeyFn);

    this.presenterClock = setInterval(() => {
      this.presenterElapsed += 1;
      const t = el.querySelector('#pres-timer');
      if (t) t.textContent = formatSeconds(this.presenterElapsed);
    }, 1000);

    paint();
  }

  closePresenter() {
    if (this.presenterClock) {
      clearInterval(this.presenterClock);
      this.presenterClock = null;
    }
    if (this.presenterKeyFn) {
      document.removeEventListener('keydown', this.presenterKeyFn);
      this.presenterKeyFn = null;
    }
    if (this.presenterEl) {
      this.presenterEl.remove();
      this.presenterEl = null;
    }
  }
}
