/**
 * SlideFlow AI — Interactive Progressive Workspace Studio
 *
 * All 6 workspace modules:
 *  1. generator — Local rule-based prompt-to-slide builder (honest LLM roadmap label)
 *  2. editor    — Full working manual slide editor (undo/redo, text, layouts, themes, local images)
 *  3. video     — Animated slideshow preview player + real PNG / HTML / JSON export (MP4 planned)
 *  4. templates — Filterable starter template gallery with one-click load
 *  5. audio     — Built-in Web Audio ambient chords, local audio upload & SpeechSynthesis preview
 *  6. projects  — localStorage project CRUD + JSON backup import/export
 */

import { store } from '../state/store.js';
import { icon } from '../utils/icons.js';
import { escapeHtml, formatRelativeDate, formatSeconds } from '../utils/helpers.js';
import { LAYOUTS, TEMPLATE_CATEGORIES, TEMPLATES, THEMES, VISUAL_PRESETS } from '../data/templates.js';
import { generateSlidesLocally } from '../services/generator.js';
import { AMBIENT_PRESETS, audioService } from '../services/audio.js';
import { exportProjectJson, exportSlidePng, exportStandaloneHtml } from '../services/exporter.js';
import { renderSlideHtml } from './slideRenderer.js';
import { openConfirmModal, openTemplatePreviewModal } from './modals.js';

const WS_TABS = [
  { id: 'generator', label: 'AI Generator', icon: 'sparkles' },
  { id: 'editor', label: 'Slide Editor', icon: 'edit' },
  { id: 'video', label: 'Video Creator', icon: 'video' },
  { id: 'templates', label: 'Templates', icon: 'layout' },
  { id: 'audio', label: 'Audio Studio', icon: 'music' },
  { id: 'projects', label: 'My Projects', icon: 'folder' },
];

export class WorkspaceController {
  constructor(container, { onBackHome, onToast }) {
    this.container = container;
    this.onBackHome = onBackHome;
    this.onToast = onToast;

    // Video player transient state
    this.playerIndex = 0;
    this.playerPlaying = false;
    this.playerElapsed = 0;
    this.playerTimer = null;

    // Templates tab filter
    this.tplCategory = 'All';

    // Generator draft state
    this.genTopic = '';
    this.genNotes = '';
    this.genTone = 'professional';
    this.genCount = 5;
    this.genTheme = 'royal';
    this.genPreview = null;

    // Audio preview transient state
    this.playingAudioId = 'none';
  }

  stopAllMedia() {
    this.stopVideo();
    audioService.stop();
    audioService.stopSpeech();
    this.playingAudioId = 'none';
  }

  stopVideo() {
    this.playerPlaying = false;
    if (this.playerTimer) {
      clearInterval(this.playerTimer);
      this.playerTimer = null;
    }
  }

  render() {
    const { wsTab, storageWarning } = store.state;
    const project = store.getActiveProject();
    if (!project) return;

    // Ensure player index stays valid when switching projects
    if (this.playerIndex >= project.slides.length) this.playerIndex = 0;

    this.container.innerHTML = `
      <header class="ws-topbar">
        <div class="ws-topbar-left">
          <button type="button" class="btn btn-ghost-light btn-sm" id="ws-home-btn" title="Back to Landing Page">
            ${icon('arrowLeft')}
            <span>Home</span>
          </button>
          <div class="ws-divider" aria-hidden="true"></div>
          <label for="ws-title-input" class="sr-only">Project title</label>
          <input
            id="ws-title-input"
            class="ws-project-title"
            type="text"
            value="${escapeHtml(project.title)}"
            maxlength="80"
            aria-label="Project title"
          />
          <span class="ws-save-indicator" id="ws-save-status">
            ${icon('checkCircle')}
            <span>${storageWarning ? 'Memory only' : 'Saved locally'}</span>
          </span>
        </div>

        <div class="ws-topbar-right">
          <button type="button" class="btn btn-ghost-light btn-sm btn-icon" id="ws-undo-btn" title="Undo (Ctrl+Z)" aria-label="Undo" ${store.canUndo() ? '' : 'disabled'}>
            ${icon('undo')}
          </button>
          <button type="button" class="btn btn-ghost-light btn-sm btn-icon" id="ws-redo-btn" title="Redo (Ctrl+Y)" aria-label="Redo" ${store.canRedo() ? '' : 'disabled'}>
            ${icon('redo')}
          </button>
          <button type="button" class="btn btn-ghost-light btn-sm" id="ws-quick-preview">
            ${icon('play')}
            <span>Preview</span>
          </button>
          <button type="button" class="btn btn-white btn-sm" id="ws-quick-export">
            ${icon('download')}
            <span>Export JSON</span>
          </button>
        </div>
      </header>

      <div class="ws-shell">
        <nav class="ws-sidebar" aria-label="Workspace modules">
          ${WS_TABS.map((t) => `
            <button
              type="button"
              class="ws-nav-btn ${wsTab === t.id ? 'is-active' : ''}"
              data-ws-tab="${t.id}"
              aria-current="${wsTab === t.id ? 'page' : 'false'}"
            >
              <span class="ws-nav-btn-left">${icon(t.icon)}<span>${escapeHtml(t.label)}</span></span>
            </button>
          `).join('')}

          <div class="ws-sidebar-footer">
            <strong>₹0 Local Studio Mode</strong>
            Projects save privately in your browser. Export JSON backups anytime for safekeeping.
          </div>
        </nav>

        <main class="ws-main" id="ws-main-area"></main>
      </div>
    `;

    this.bindTopbarEvents();

    const main = this.container.querySelector('#ws-main-area');
    if (wsTab === 'editor') this.renderEditor(main, project);
    else if (wsTab === 'generator') this.renderGenerator(main);
    else if (wsTab === 'video') this.renderVideo(main, project);
    else if (wsTab === 'templates') this.renderTemplates(main);
    else if (wsTab === 'audio') this.renderAudio(main, project);
    else if (wsTab === 'projects') this.renderProjects(main);
  }

  bindTopbarEvents() {
    this.container.querySelector('#ws-home-btn')?.addEventListener('click', () => {
      this.stopAllMedia();
      this.onBackHome?.();
    });

    const titleInput = this.container.querySelector('#ws-title-input');
    titleInput?.addEventListener('change', (e) => {
      store.updateProjectMeta({ title: e.target.value.trim() || 'Untitled Project' });
      this.onToast?.('Project title updated', 'success');
    });

    this.container.querySelector('#ws-undo-btn')?.addEventListener('click', () => {
      if (store.undo()) {
        this.render();
        this.onToast?.('Undid last change');
      }
    });
    this.container.querySelector('#ws-redo-btn')?.addEventListener('click', () => {
      if (store.redo()) {
        this.render();
        this.onToast?.('Redid change');
      }
    });

    this.container.querySelector('#ws-quick-preview')?.addEventListener('click', () => {
      this.stopVideo();
      store.setWsTab('video');
    });

    this.container.querySelector('#ws-quick-export')?.addEventListener('click', () => {
      const p = store.getActiveProject();
      if (p) {
        exportProjectJson(p);
        this.onToast?.('Exported project JSON backup', 'success');
      }
    });

    this.container.querySelectorAll('[data-ws-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.wsTab;
        if (next !== 'video') this.stopVideo();
        if (next !== 'audio') {
          audioService.stop();
          audioService.stopSpeech();
          this.playingAudioId = 'none';
        }
        store.setWsTab(next);
      });
    });
  }

  // ===== 1. Slide Editor =====
  renderEditor(main, project) {
    const activeIdx = Math.min(store.state.activeSlideIndex, project.slides.length - 1);
    const slide = project.slides[activeIdx];
    const inspectorTab = store.state.inspectorTab || 'content';

    main.innerHTML = `
      <div class="editor-layout">
        <!-- Left Filmstrip -->
        <aside class="editor-filmstrip" aria-label="Slide filmstrip">
          <div class="filmstrip-header">
            <span>Slides (${project.slides.length})</span>
            <button type="button" class="btn btn-soft btn-sm" id="add-slide-btn" style="padding:3px 7px;">
              ${icon('plus')} Add
            </button>
          </div>
          ${project.slides.map((s, i) => `
            <div class="filmstrip-item ${i === activeIdx ? 'is-active' : ''}" data-select-slide="${i}" tabindex="0" role="button" aria-label="Select slide ${i + 1}">
              ${renderSlideHtml(s, { themeId: project.theme, showMeta: false })}
              <div class="filmstrip-meta">
                <span>${i + 1}. ${escapeHtml((s.layout || 'slide').toUpperCase())}</span>
                <span class="filmstrip-mini-actions">
                  <button type="button" class="filmstrip-mini-btn" data-move-up="${i}" title="Move up" aria-label="Move slide up" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button>
                  <button type="button" class="filmstrip-mini-btn" data-move-down="${i}" title="Move down" aria-label="Move slide down" ${i === project.slides.length - 1 ? 'disabled' : ''}>${icon('down')}</button>
                  <button type="button" class="filmstrip-mini-btn" data-dup-slide="${i}" title="Duplicate" aria-label="Duplicate slide">${icon('copy')}</button>
                  <button type="button" class="filmstrip-mini-btn filmstrip-mini-btn--danger" data-del-slide="${i}" title="Delete" aria-label="Delete slide" ${project.slides.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
                </span>
              </div>
            </div>
          `).join('')}
        </aside>

        <!-- Center Stage -->
        <div class="editor-stage">
          <div class="editor-canvas-wrap" id="editor-live-canvas">
            ${renderSlideHtml(slide, {
              themeId: project.theme,
              slideNumber: activeIdx + 1,
              totalSlides: project.slides.length,
              projectTitle: project.title,
            })}
          </div>
          <div class="editor-stage-bar">
            <button type="button" class="btn btn-ghost btn-sm btn-icon" id="stage-prev" aria-label="Previous slide" ${activeIdx === 0 ? 'disabled' : ''}>${icon('prev')}</button>
            <strong style="color:var(--heading);font-variant-numeric:tabular-nums;">Slide ${activeIdx + 1} / ${project.slides.length}</strong>
            <button type="button" class="btn btn-ghost btn-sm btn-icon" id="stage-next" aria-label="Next slide" ${activeIdx === project.slides.length - 1 ? 'disabled' : ''}>${icon('next')}</button>
            <span style="width:1px;height:16px;background:var(--border);"></span>
            <button type="button" class="btn btn-secondary btn-sm" id="stage-export-png">${icon('download')} Export PNG</button>
          </div>
        </div>

        <!-- Right Inspector -->
        <aside class="editor-inspector" aria-label="Slide properties">
          <div class="inspector-tabs" role="tablist">
            <button type="button" class="inspector-tab ${inspectorTab === 'content' ? 'is-active' : ''}" data-insp-tab="content" role="tab">Content</button>
            <button type="button" class="inspector-tab ${inspectorTab === 'design' ? 'is-active' : ''}" data-insp-tab="design" role="tab">Design</button>
            <button type="button" class="inspector-tab ${inspectorTab === 'media' ? 'is-active' : ''}" data-insp-tab="media" role="tab">Media</button>
          </div>

          <div id="inspector-body"></div>
        </aside>
      </div>
    `;

    // Live-update helpers so typing never loses focus
    const refreshStageAndThumb = () => {
      const updatedProject = store.getActiveProject();
      const updatedIdx = store.state.activeSlideIndex;
      const updatedSlide = updatedProject.slides[updatedIdx];
      const canvas = main.querySelector('#editor-live-canvas');
      if (canvas) {
        canvas.innerHTML = renderSlideHtml(updatedSlide, {
          themeId: updatedProject.theme,
          slideNumber: updatedIdx + 1,
          totalSlides: updatedProject.slides.length,
          projectTitle: updatedProject.title,
        });
      }
      const thumb = main.querySelector(`[data-select-slide="${updatedIdx}"] .slide-frame`);
      if (thumb) {
        thumb.outerHTML = renderSlideHtml(updatedSlide, { themeId: updatedProject.theme, showMeta: false });
      }
      const undoBtn = this.container.querySelector('#ws-undo-btn');
      const redoBtn = this.container.querySelector('#ws-redo-btn');
      if (undoBtn) undoBtn.disabled = !store.canUndo();
      if (redoBtn) redoBtn.disabled = !store.canRedo();
    };

    const inspBody = main.querySelector('#inspector-body');

    if (inspectorTab === 'content') {
      const bulletsText = (slide.bullets || []).join('\n');
      inspBody.innerHTML = `
        <div class="inspector-section">
          <div class="field">
            <label class="field-label" for="ed-kicker">Kicker / Eyebrow</label>
            <input id="ed-kicker" class="input" type="text" value="${escapeHtml(slide.kicker || '')}" placeholder="e.g. Overview" />
          </div>
          <div class="field">
            <label class="field-label" for="ed-title">Slide Heading</label>
            <input id="ed-title" class="input" type="text" value="${escapeHtml(slide.title || '')}" placeholder="Slide title" />
          </div>
          <div class="field">
            <label class="field-label" for="ed-subtitle">Supporting Text</label>
            <textarea id="ed-subtitle" class="textarea" rows="3" placeholder="Add supporting description">${escapeHtml(slide.subtitle || '')}</textarea>
          </div>
          ${slide.layout === 'two-col' ? `
            <div class="field">
              <label class="field-label" for="ed-col-l-t">Left Column Heading</label>
              <input id="ed-col-l-t" class="input" type="text" value="${escapeHtml(slide.colLeftTitle || '')}" />
            </div>
            <div class="field">
              <label class="field-label" for="ed-col-l-b">Left Column Body</label>
              <textarea id="ed-col-l-b" class="textarea" rows="2">${escapeHtml(slide.colLeftBody || '')}</textarea>
            </div>
            <div class="field">
              <label class="field-label" for="ed-col-r-t">Right Column Heading</label>
              <input id="ed-col-r-t" class="input" type="text" value="${escapeHtml(slide.colRightTitle || '')}" />
            </div>
            <div class="field">
              <label class="field-label" for="ed-col-r-b">Right Column Body</label>
              <textarea id="ed-col-r-b" class="textarea" rows="2">${escapeHtml(slide.colRightBody || '')}</textarea>
            </div>
          ` : ''}
          ${slide.layout === 'stats' ? `
            <div class="field">
              <span class="field-label">Metrics (3 Boxes)</span>
              ${[0, 1, 2].map((idx) => {
                const st = slide.stats?.[idx] || { value: '', label: '' };
                return `
                  <div style="display:grid;grid-template-columns:84px 1fr;gap:6px;">
                    <input class="input" data-stat-val="${idx}" placeholder="4×" value="${escapeHtml(st.value)}" />
                    <input class="input" data-stat-lbl="${idx}" placeholder="Label" value="${escapeHtml(st.label)}" />
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
          ${slide.layout !== 'stats' && slide.layout !== 'two-col' && slide.layout !== 'quote' ? `
            <div class="field">
              <label class="field-label" for="ed-bullets">Bullet Points (one per line)</label>
              <textarea id="ed-bullets" class="textarea" rows="4" placeholder="Point one&#10;Point two">${escapeHtml(bulletsText)}</textarea>
            </div>
          ` : ''}
          <div class="field">
            <label class="field-label" for="ed-duration">Slide Duration (seconds)</label>
            <input id="ed-duration" class="input" type="number" min="2" max="15" value="${Number(slide.duration) || project.defaultDuration || 4}" />
          </div>
        </div>
      `;

      const bindField = (sel, key) => {
        const el = inspBody.querySelector(sel);
        if (!el) return;
        let recorded = false;
        el.addEventListener('focus', () => { recorded = false; });
        el.addEventListener('input', () => {
          store.updateActiveSlide({ [key]: el.value }, !recorded);
          recorded = true;
          refreshStageAndThumb();
        });
      };

      bindField('#ed-kicker', 'kicker');
      bindField('#ed-title', 'title');
      bindField('#ed-subtitle', 'subtitle');
      bindField('#ed-col-l-t', 'colLeftTitle');
      bindField('#ed-col-l-b', 'colLeftBody');
      bindField('#ed-col-r-t', 'colRightTitle');
      bindField('#ed-col-r-b', 'colRightBody');

      inspBody.querySelector('#ed-bullets')?.addEventListener('input', (e) => {
        const lines = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean);
        store.updateActiveSlide({ bullets: lines }, false);
        refreshStageAndThumb();
      });

      inspBody.querySelectorAll('[data-stat-val], [data-stat-lbl]').forEach((el) => {
        el.addEventListener('input', () => {
          const current = store.getActiveSlide();
          const stats = [0, 1, 2].map((idx) => ({
            value: inspBody.querySelector(`[data-stat-val="${idx}"]`)?.value ?? current.stats?.[idx]?.value ?? '',
            label: inspBody.querySelector(`[data-stat-lbl="${idx}"]`)?.value ?? current.stats?.[idx]?.label ?? '',
          }));
          store.updateActiveSlide({ stats }, false);
          refreshStageAndThumb();
        });
      });

      inspBody.querySelector('#ed-duration')?.addEventListener('change', (e) => {
        const val = Math.max(2, Math.min(15, Number(e.target.value) || 4));
        store.updateActiveSlide({ duration: val }, true);
        e.target.value = val;
      });
    } else if (inspectorTab === 'design') {
      inspBody.innerHTML = `
        <div class="inspector-section">
          <div class="field">
            <span class="field-label">Slide Layout</span>
            <div class="layout-grid">
              ${LAYOUTS.map((l) => `
                <button type="button" class="option-chip ${slide.layout === l.id ? 'is-active' : ''}" data-set-layout="${l.id}">
                  ${escapeHtml(l.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <span class="field-label">Text Alignment</span>
            <div class="layout-grid">
              <button type="button" class="option-chip ${(slide.align || 'left') === 'left' ? 'is-active' : ''}" data-set-align="left">Left</button>
              <button type="button" class="option-chip ${slide.align === 'center' ? 'is-active' : ''}" data-set-align="center">Centered</button>
            </div>
          </div>

          <div class="field">
            <span class="field-label">Deck Colour Theme</span>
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
            <label class="field-label" for="ed-transition">Deck Transition</label>
            <select id="ed-transition" class="select">
              <option value="fade" ${project.transition === 'fade' ? 'selected' : ''}>Smooth Fade</option>
              <option value="slide" ${project.transition === 'slide' ? 'selected' : ''}>Slide Left</option>
              <option value="zoom" ${project.transition === 'zoom' ? 'selected' : ''}>Gentle Zoom</option>
            </select>
          </div>
        </div>
      `;

      inspBody.querySelectorAll('[data-set-layout]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ layout: b.dataset.setLayout }, true);
          this.render();
        });
      });
      inspBody.querySelectorAll('[data-set-align]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateActiveSlide({ align: b.dataset.setAlign }, true);
          this.render();
        });
      });
      inspBody.querySelectorAll('[data-set-theme]').forEach((b) => {
        b.addEventListener('click', () => {
          store.updateProjectMeta({ theme: b.dataset.setTheme }, true);
          this.render();
        });
      });
      inspBody.querySelector('#ed-transition')?.addEventListener('change', (e) => {
        store.updateProjectMeta({ transition: e.target.value }, true);
        this.onToast?.(`Transition set to ${e.target.value}`);
      });
    } else {
      // Media tab
      inspBody.innerHTML = `
        <div class="inspector-section">
          <div class="notice" style="font-size:0.78rem;padding:0.65rem 0.8rem;">
            ${icon('info')}
            <div>Visuals appear on the <strong>Split Visual</strong> layout. Switching visuals automatically switches this slide if needed.</div>
          </div>

          <div class="field">
            <span class="field-label">Built-In SVG Graphics (₹0)</span>
            <div class="visual-preset-grid">
              ${Object.values(VISUAL_PRESETS).map((v) => `
                <button type="button" class="visual-preset-btn ${slide.visual === v.id && !slide.imageUrl ? 'is-active' : ''}" data-set-visual="${v.id}" title="${escapeHtml(v.label)}">
                  ${v.svg || escapeHtml(v.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="ed-upload-img">Upload Local Image</label>
            <input id="ed-upload-img" type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="input" style="padding:0.4rem;" />
            <span class="field-hint">Stored locally in your browser. Tip: keep images under 800 KB for localStorage limits.</span>
          </div>

          ${slide.imageUrl ? `
            <button type="button" class="btn btn-danger btn-sm" id="ed-clear-img">${icon('trash')} Remove Uploaded Image</button>
          ` : ''}
        </div>
      `;

      inspBody.querySelectorAll('[data-set-visual]').forEach((b) => {
        b.addEventListener('click', () => {
          const patch = { visual: b.dataset.setVisual, imageUrl: '' };
          if (b.dataset.setVisual !== 'none' && slide.layout !== 'split') {
            patch.layout = 'split';
          }
          store.updateActiveSlide(patch, true);
          this.render();
        });
      });

      inspBody.querySelector('#ed-upload-img')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          this.onToast?.('Please choose an image smaller than 2 MB.', 'warning');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          store.updateActiveSlide({ imageUrl: reader.result, layout: 'split' }, true);
          this.render();
          this.onToast?.('Image added to slide locally', 'success');
        };
        reader.readAsDataURL(file);
      });

      inspBody.querySelector('#ed-clear-img')?.addEventListener('click', () => {
        store.updateActiveSlide({ imageUrl: '' }, true);
        this.render();
      });
    }

    // Inspector tab switching
    main.querySelectorAll('[data-insp-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        store.setInspectorTab(tab.dataset.inspTab);
      });
    });

    // Filmstrip & Stage controls
    main.querySelector('#add-slide-btn')?.addEventListener('click', () => {
      store.addSlide();
      this.onToast?.('Added new slide', 'success');
    });

    main.querySelectorAll('[data-select-slide]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        store.selectSlide(Number(el.dataset.selectSlide));
      });
    });

    main.querySelectorAll('[data-move-up]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); store.moveSlide(Number(b.dataset.moveUp), -1); });
    });
    main.querySelectorAll('[data-move-down]').forEach((b) => {
      b.addEventListener('click', (e) => { e.stopPropagation(); store.moveSlide(Number(b.dataset.moveDown), 1); });
    });
    main.querySelectorAll('[data-dup-slide]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        store.duplicateSlide(Number(b.dataset.dupSlide));
        this.onToast?.('Slide duplicated');
      });
    });
    main.querySelectorAll('[data-del-slide]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (store.deleteSlide(Number(b.dataset.delSlide))) {
          this.onToast?.('Slide removed');
        }
      });
    });

    main.querySelector('#stage-prev')?.addEventListener('click', () => store.selectSlide(activeIdx - 1));
    main.querySelector('#stage-next')?.addEventListener('click', () => store.selectSlide(activeIdx + 1));
    main.querySelector('#stage-export-png')?.addEventListener('click', async () => {
      const ok = await exportSlidePng(slide, project.theme, project.title, activeIdx + 1);
      if (ok) this.onToast?.('Exported 1280×720 PNG slide frame', 'success');
    });
  }

  // ===== 2. AI Generator (Honest Local Rule-Based Outline Builder) =====
  renderGenerator(main) {
    const samples = [
      { label: 'Product Launch', topic: 'Launch of a Minimal Habit Tracker App', notes: 'Simple daily streaks\nOffline-first privacy\nSmart weekly summaries\nAvailable on mobile and web' },
      { label: 'Study Lesson', topic: 'Basics of Renewable Solar Energy', notes: 'How photovoltaic cells capture sunlight\nBenefits for homes and communities\nStorage and battery progress\nPractical adoption steps' },
      { label: 'Team Pitch', topic: 'Quarterly Roadmap Proposal', notes: 'Current user feedback summary\nThree high-impact priorities\nZero-cost prototyping plan\nExpected launch timeline' },
    ];

    main.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>AI Slide Generator</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Local Rule-Based Builder · LLM API Planned</span>
            </div>
            <p class="ws-panel-subtitle">
              Draft structured multi-slide outlines immediately inside your browser at ₹0. No external AI API is called in Phase 1.
            </p>
          </div>
        </div>

        <div class="generator-grid">
          <div class="card gen-card">
            <div class="notice">
              ${icon('info')}
              <div><strong>Honest MVP Note:</strong> This builder structures your topic and notes using deterministic local templates. Our modular service file (<code>js/services/generator.js</code>) is ready to connect to an LLM API later.</div>
            </div>

            <div class="field">
              <label class="field-label" for="gen-topic">Presentation Topic *</label>
              <input id="gen-topic" class="input" type="text" placeholder="e.g. Introduction to Sustainable Packaging" value="${escapeHtml(this.genTopic)}" />
            </div>

            <div class="field">
              <span class="field-label">Quick Sample Prompts</span>
              <div class="gen-sample-chips">
                ${samples.map((s, i) => `
                  <button type="button" class="btn btn-soft btn-sm" data-sample-idx="${i}">${escapeHtml(s.label)}</button>
                `).join('')}
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="gen-notes">Optional Notes or Bullet Points (one per line)</label>
              <textarea id="gen-notes" class="textarea" rows="5" placeholder="Paste key talking points, outlines, or sections here…">${escapeHtml(this.genNotes)}</textarea>
            </div>

            <div class="gen-row">
              <div class="field">
                <label class="field-label" for="gen-tone">Tone / Structure</label>
                <select id="gen-tone" class="select">
                  <option value="professional" ${this.genTone === 'professional' ? 'selected' : ''}>Professional</option>
                  <option value="educational" ${this.genTone === 'educational' ? 'selected' : ''}>Educational</option>
                  <option value="pitch" ${this.genTone === 'pitch' ? 'selected' : ''}>Startup Pitch</option>
                  <option value="friendly" ${this.genTone === 'friendly' ? 'selected' : ''}>Friendly Story</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="gen-count">Slide Count</label>
                <select id="gen-count" class="select">
                  ${[3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${this.genCount === n ? 'selected' : ''}>${n} Slides</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <span class="field-label">Starter Theme</span>
              <div class="theme-swatches" style="grid-template-columns:repeat(3,1fr);">
                ${Object.values(THEMES).map((t) => `
                  <button type="button" class="theme-btn ${this.genTheme === t.id ? 'is-active' : ''}" data-gen-theme="${t.id}">
                    <span class="theme-dot" style="background:${t.swatch};"></span>
                    <span>${escapeHtml(t.name)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <button type="button" class="btn btn-primary btn-lg" id="gen-run-btn" style="width:100%;">
              ${icon('sparkles')}
              Generate Slide Outline
            </button>
          </div>

          <div class="card gen-card" id="gen-preview-card">
            <h2 style="font-size:1.1rem;color:var(--heading);">Generated Outline Preview</h2>
            ${this.genPreview ? `
              <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;">
                ${renderSlideHtml(this.genPreview.slides[0], {
                  themeId: this.genPreview.theme,
                  slideNumber: 1,
                  totalSlides: this.genPreview.slides.length,
                  projectTitle: this.genPreview.title,
                })}
              </div>
              <div class="gen-outline-list">
                ${this.genPreview.slides.map((s, i) => `
                  <div class="gen-outline-item">
                    <span class="gen-outline-num">${i + 1}</span>
                    <div>
                      <strong style="font-size:0.875rem;color:var(--heading);display:block;">${escapeHtml(s.title)}</strong>
                      <span style="font-size:0.75rem;color:var(--muted);">Layout: ${escapeHtml(s.layout)} · ${escapeHtml(s.kicker || 'Slide')}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
              <button type="button" class="btn btn-primary" id="gen-open-editor-btn" style="width:100%;">
                ${icon('edit')}
                Save as Project &amp; Open in Editor
              </button>
            ` : `
              <div style="padding:36px 20px;text-align:center;border:1px dashed var(--border);border-radius:12px;background:var(--surface-subtle);">
                <div style="width:48px;height:48px;margin:0 auto 12px;border-radius:12px;background:var(--soft-blue);color:var(--royal-blue);display:flex;align-items:center;justify-content:center;">${icon('sparkles')}</div>
                <p style="font-size:0.9rem;color:var(--body);">Enter a topic or pick a sample prompt on the left, then click <strong>Generate Slide Outline</strong> to preview your deck.</p>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    main.querySelector('#gen-topic')?.addEventListener('input', (e) => { this.genTopic = e.target.value; });
    main.querySelector('#gen-notes')?.addEventListener('input', (e) => { this.genNotes = e.target.value; });
    main.querySelector('#gen-tone')?.addEventListener('change', (e) => { this.genTone = e.target.value; });
    main.querySelector('#gen-count')?.addEventListener('change', (e) => { this.genCount = Number(e.target.value); });

    main.querySelectorAll('[data-gen-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        this.genTheme = b.dataset.genTheme;
        if (this.genPreview) this.genPreview.theme = this.genTheme;
        this.render();
      });
    });

    main.querySelectorAll('[data-sample-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = samples[Number(b.dataset.sampleIdx)];
        this.genTopic = s.topic;
        this.genNotes = s.notes;
        this.genPreview = generateSlidesLocally({
          topic: this.genTopic,
          notes: this.genNotes,
          tone: this.genTone,
          slideCount: this.genCount,
          theme: this.genTheme,
        });
        this.render();
        this.onToast?.('Sample outline generated locally');
      });
    });

    main.querySelector('#gen-run-btn')?.addEventListener('click', () => {
      const topic = (main.querySelector('#gen-topic')?.value || '').trim();
      if (!topic) {
        this.onToast?.('Please enter a presentation topic first.', 'warning');
        main.querySelector('#gen-topic')?.focus();
        return;
      }
      this.genTopic = topic;
      this.genNotes = main.querySelector('#gen-notes')?.value || '';
      this.genPreview = generateSlidesLocally({
        topic: this.genTopic,
        notes: this.genNotes,
        tone: this.genTone,
        slideCount: this.genCount,
        theme: this.genTheme,
      });
      this.render();
      this.onToast?.(`Built ${this.genPreview.slides.length}-slide local draft`, 'success');
    });

    main.querySelector('#gen-open-editor-btn')?.addEventListener('click', () => {
      if (!this.genPreview) return;
      store.createProject(this.genPreview);
      this.genPreview = null;
      store.setWsTab('editor');
      this.onToast?.('Project created and opened in Slide Editor', 'success');
    });
  }

  // ===== 3. Video Creator (Preview Player + Real PNG/HTML/JSON Export) =====
  renderVideo(main, project) {
    const slides = project.slides;
    const totalDuration = slides.reduce((sum, s) => sum + (Number(s.duration) || project.defaultDuration || 4), 0);
    const currentSlide = slides[this.playerIndex] || slides[0];
    const animClass = `slide-anim-${project.transition || 'fade'}`;

    const elapsedBefore = slides
      .slice(0, this.playerIndex)
      .reduce((sum, s) => sum + (Number(s.duration) || project.defaultDuration || 4), 0);

    main.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Video Creator &amp; Preview</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Live Preview · MP4 Planned</span>
            </div>
            <p class="ws-panel-subtitle">
              Watch your animated slide sequence with transitions and pacing. Export crisp PNG frames or a standalone HTML slideshow right now.
            </p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="vid-edit-slides">${icon('edit')} Back to Slide Editor</button>
        </div>

        <div class="video-layout">
          <div class="card player-card">
            <div class="player-screen" id="vid-stage">
              ${renderSlideHtml(currentSlide, {
                themeId: project.theme,
                slideNumber: this.playerIndex + 1,
                totalSlides: slides.length,
                projectTitle: project.title,
                animClass,
              })}
            </div>

            <div class="player-progress" aria-hidden="true">
              <div class="player-progress-fill" id="vid-progress" style="width:${Math.min(100, ((elapsedBefore + this.playerElapsed) / totalDuration) * 100)}%"></div>
            </div>

            <div class="player-controls">
              <div class="player-btn-group">
                <button type="button" class="btn btn-secondary btn-sm btn-icon" id="vid-prev" aria-label="Previous slide">${icon('prev')}</button>
                <button type="button" class="btn btn-primary btn-sm" id="vid-play-btn">
                  ${icon(this.playerPlaying ? 'pause' : 'play')}
                  <span>${this.playerPlaying ? 'Pause' : 'Play Preview'}</span>
                </button>
                <button type="button" class="btn btn-secondary btn-sm btn-icon" id="vid-next" aria-label="Next slide">${icon('next')}</button>
                <button type="button" class="btn btn-ghost btn-sm btn-icon" id="vid-reset" aria-label="Restart playback">${icon('reset')}</button>
              </div>
              <span class="player-time" id="vid-time">Slide ${this.playerIndex + 1}/${slides.length} · ${formatSeconds(elapsedBefore + this.playerElapsed)} / ${formatSeconds(totalDuration)}</span>
            </div>

            <div class="timeline-strip" aria-label="Presentation timeline">
              ${slides.map((s, i) => `
                <button type="button" class="timeline-segment ${i === this.playerIndex ? 'is-active' : ''}" data-vid-jump="${i}">
                  <strong>${i + 1}. ${escapeHtml(s.title || 'Slide')}</strong>
                  <span>${Number(s.duration) || project.defaultDuration || 4}s · ${escapeHtml(project.transition || 'fade')}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <aside class="card gen-card" style="padding:20px;">
            <h2 style="font-size:1.05rem;color:var(--heading);">Playback &amp; Export</h2>

            <div class="field">
              <label class="field-label" for="vid-transition">Transition Style</label>
              <select id="vid-transition" class="select">
                <option value="fade" ${project.transition === 'fade' ? 'selected' : ''}>Smooth Fade</option>
                <option value="slide" ${project.transition === 'slide' ? 'selected' : ''}>Slide Left</option>
                <option value="zoom" ${project.transition === 'zoom' ? 'selected' : ''}>Gentle Zoom</option>
              </select>
            </div>

            <div class="field">
              <label class="field-label" for="vid-audio-preset">Optional Preview Music</label>
              <select id="vid-audio-preset" class="select">
                ${AMBIENT_PRESETS.map((a) => `<option value="${a.id}" ${project.audioPreset === a.id ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}
              </select>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:14px;display:flex;flex-direction:column;gap:8px;">
              <span class="field-label">Working Local Exports (₹0)</span>
              <button type="button" class="btn btn-primary btn-sm" id="vid-export-html" style="width:100%;">
                ${icon('download')} Export Standalone HTML Deck
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="vid-export-png" style="width:100%;">
                ${icon('image')} Export Current Slide (PNG)
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="vid-export-json" style="width:100%;">
                ${icon('fileText')} Export Project Backup (JSON)
              </button>
            </div>

            <div class="notice notice-amber" style="font-size:0.78rem;padding:0.7rem 0.85rem;">
              ${icon('film')}
              <div>
                <strong>MP4 Video Export (Planned):</strong> Encoding HD MP4 files with mixed voiceover requires a future server/FFmpeg pipeline. It is intentionally disabled here instead of pretending to render.
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;

    const refreshStageOnly = () => {
      const p = store.getActiveProject();
      const s = p.slides[this.playerIndex] || p.slides[0];
      const stage = main.querySelector('#vid-stage');
      if (stage) {
        stage.innerHTML = renderSlideHtml(s, {
          themeId: p.theme,
          slideNumber: this.playerIndex + 1,
          totalSlides: p.slides.length,
          projectTitle: p.title,
          animClass: `slide-anim-${p.transition || 'fade'}`,
        });
      }
      main.querySelectorAll('[data-vid-jump]').forEach((seg) => {
        seg.classList.toggle('is-active', Number(seg.dataset.vidJump) === this.playerIndex);
      });
    };

    const updateProgressOnly = () => {
      const p = store.getActiveProject();
      const tot = p.slides.reduce((sum, sl) => sum + (Number(sl.duration) || p.defaultDuration || 4), 0);
      const before = p.slides.slice(0, this.playerIndex).reduce((sum, sl) => sum + (Number(sl.duration) || p.defaultDuration || 4), 0);
      const fill = main.querySelector('#vid-progress');
      const time = main.querySelector('#vid-time');
      if (fill) fill.style.width = `${Math.min(100, ((before + this.playerElapsed) / tot) * 100)}%`;
      if (time) time.textContent = `Slide ${this.playerIndex + 1}/${p.slides.length} · ${formatSeconds(before + this.playerElapsed)} / ${formatSeconds(tot)}`;
    };

    const startPlayback = () => {
      if (this.playerPlaying) return;
      this.playerPlaying = true;
      const p = store.getActiveProject();
      if (p.audioPreset && p.audioPreset !== 'none') {
        audioService.playPreset(p.audioPreset, p.audioVolume ?? 0.35);
      }
      const playBtn = main.querySelector('#vid-play-btn');
      if (playBtn) playBtn.innerHTML = `${icon('pause')}<span>Pause</span>`;

      this.playerTimer = setInterval(() => {
        const proj = store.getActiveProject();
        if (!proj) { this.stopVideo(); return; }
        const curDur = Number(proj.slides[this.playerIndex]?.duration) || proj.defaultDuration || 4;
        this.playerElapsed += 0.1;
        if (this.playerElapsed >= curDur) {
          this.playerElapsed = 0;
          if (this.playerIndex < proj.slides.length - 1) {
            this.playerIndex += 1;
            refreshStageOnly();
          } else {
            this.playerIndex = 0;
            this.stopVideo();
            audioService.stop();
            refreshStageOnly();
            const pb = main.querySelector('#vid-play-btn');
            if (pb) pb.innerHTML = `${icon('play')}<span>Play Preview</span>`;
          }
        }
        updateProgressOnly();
      }, 100);
    };

    main.querySelector('#vid-play-btn')?.addEventListener('click', () => {
      if (this.playerPlaying) {
        this.stopVideo();
        audioService.stop();
        const pb = main.querySelector('#vid-play-btn');
        if (pb) pb.innerHTML = `${icon('play')}<span>Play Preview</span>`;
      } else {
        startPlayback();
      }
    });

    main.querySelector('#vid-prev')?.addEventListener('click', () => {
      this.playerIndex = Math.max(0, this.playerIndex - 1);
      this.playerElapsed = 0;
      refreshStageOnly();
      updateProgressOnly();
    });
    main.querySelector('#vid-next')?.addEventListener('click', () => {
      this.playerIndex = Math.min(slides.length - 1, this.playerIndex + 1);
      this.playerElapsed = 0;
      refreshStageOnly();
      updateProgressOnly();
    });
    main.querySelector('#vid-reset')?.addEventListener('click', () => {
      this.stopVideo();
      audioService.stop();
      this.playerIndex = 0;
      this.playerElapsed = 0;
      this.render();
    });
    main.querySelectorAll('[data-vid-jump]').forEach((seg) => {
      seg.addEventListener('click', () => {
        this.playerIndex = Number(seg.dataset.vidJump);
        this.playerElapsed = 0;
        refreshStageOnly();
        updateProgressOnly();
      });
    });

    main.querySelector('#vid-transition')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ transition: e.target.value }, true);
      refreshStageOnly();
    });
    main.querySelector('#vid-audio-preset')?.addEventListener('change', (e) => {
      store.updateProjectMeta({ audioPreset: e.target.value });
      if (this.playerPlaying) {
        if (e.target.value === 'none') audioService.stop();
        else audioService.playPreset(e.target.value, project.audioVolume ?? 0.35);
      }
    });

    main.querySelector('#vid-edit-slides')?.addEventListener('click', () => {
      this.stopVideo();
      audioService.stop();
      store.setWsTab('editor');
    });

    main.querySelector('#vid-export-html')?.addEventListener('click', () => {
      exportStandaloneHtml(store.getActiveProject());
      this.onToast?.('Exported standalone interactive HTML deck', 'success');
    });
    main.querySelector('#vid-export-png')?.addEventListener('click', async () => {
      const ok = await exportSlidePng(currentSlide, project.theme, project.title, this.playerIndex + 1);
      if (ok) this.onToast?.('Exported current slide as 1280×720 PNG', 'success');
    });
    main.querySelector('#vid-export-json')?.addEventListener('click', () => {
      exportProjectJson(store.getActiveProject());
      this.onToast?.('Exported JSON project backup', 'success');
    });
  }

  // ===== 4. Templates Gallery =====
  renderTemplates(main) {
    const filtered = this.tplCategory === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === this.tplCategory);

    main.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Presentation Templates</h1>
              <span class="badge badge-live"><span class="badge-dot"></span>${TEMPLATES.length} Ready to Edit</span>
            </div>
            <p class="ws-panel-subtitle">Preview any deck or click Use Template to create an editable copy in your workspace.</p>
          </div>
        </div>

        <div class="filter-tabs" style="justify-content:flex-start;">
          ${TEMPLATE_CATEGORIES.map((c) => `
            <button type="button" class="filter-tab ${this.tplCategory === c ? 'is-active' : ''}" data-ws-tpl-cat="${c}">${escapeHtml(c)}</button>
          `).join('')}
        </div>

        <div class="templates-grid">
          ${filtered.map((tpl) => `
            <article class="card card-interactive template-card">
              <div class="template-preview">
                ${renderSlideHtml(tpl.slides[0], { themeId: tpl.theme, showMeta: false })}
              </div>
              <div class="template-body">
                <div class="template-meta">
                  <span class="badge badge-blue">${escapeHtml(tpl.category)}</span>
                  <span>${tpl.slides.length} slides</span>
                </div>
                <h3 class="template-title">${escapeHtml(tpl.title)}</h3>
                <p class="template-desc">${escapeHtml(tpl.description)}</p>
                <div class="template-actions">
                  <button type="button" class="btn btn-secondary btn-sm" data-ws-tpl-preview="${tpl.id}">${icon('eye')} Preview</button>
                  <button type="button" class="btn btn-primary btn-sm" data-ws-tpl-use="${tpl.id}" style="flex:1;">Use Template</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    main.querySelectorAll('[data-ws-tpl-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tplCategory = btn.dataset.wsTplCat;
        this.render();
      });
    });

    main.querySelectorAll('[data-ws-tpl-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openTemplatePreviewModal(btn.dataset.wsTplPreview, {
          onUseTemplate: (id) => {
            store.createFromTemplate(id);
            store.setWsTab('editor');
            this.onToast?.('Template opened in Slide Editor', 'success');
          },
        });
      });
    });

    main.querySelectorAll('[data-ws-tpl-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.createFromTemplate(btn.dataset.wsTplUse);
        store.setWsTab('editor');
        this.onToast?.('Template opened in Slide Editor', 'success');
      });
    });
  }

  // ===== 5. Audio Studio (Honest Browser Preview Only) =====
  renderAudio(main, project) {
    const speechOk = audioService.supportsSpeech();
    const activeSlide = store.getActiveSlide();
    const sampleScript = activeSlide
      ? `${activeSlide.title}. ${activeSlide.subtitle || ''}`.trim()
      : 'Welcome to SlideFlow AI.';

    main.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>Audio Studio</h1>
              <span class="badge badge-beta"><span class="badge-dot"></span>Browser Preview · Studio AI Voices Planned</span>
            </div>
            <p class="ws-panel-subtitle">
              Test royalty-free synthesized ambient loops, upload a local audio preview, or try your browser’s built-in text-to-speech.
            </p>
          </div>
        </div>

        <div class="notice" style="margin-bottom:20px;">
          ${icon('info')}
          <div><strong>Honest Status:</strong> Audio previews work live in your browser at ₹0. Studio neural voiceovers and baking mixed audio tracks into exported MP4 videos are planned for Phase 2.</div>
        </div>

        <div class="audio-grid">
          <div class="card audio-card">
            <h2 style="font-size:1.1rem;color:var(--heading);display:flex;align-items:center;gap:8px;">
              ${icon('music')} Background Music Preview
            </h2>
            <div class="audio-track-list">
              ${AMBIENT_PRESETS.map((track) => `
                <div class="audio-track ${project.audioPreset === track.id ? 'is-selected' : ''}">
                  <div style="min-width:0;">
                    <strong style="font-size:0.875rem;color:var(--heading);display:block;">${escapeHtml(track.name)}</strong>
                    <span style="font-size:0.75rem;color:var(--body);">${escapeHtml(track.description)}</span>
                  </div>
                  <div style="display:flex;gap:6px;flex-shrink:0;">
                    ${track.id !== 'none' ? `
                      <button type="button" class="btn btn-secondary btn-sm" data-aud-play="${track.id}">
                        ${icon(this.playingAudioId === track.id ? 'pause' : 'play')}
                        ${this.playingAudioId === track.id ? 'Stop' : 'Test'}
                      </button>
                    ` : ''}
                    <button type="button" class="btn ${project.audioPreset === track.id ? 'btn-primary' : 'btn-soft'} btn-sm" data-aud-select="${track.id}">
                      ${project.audioPreset === track.id ? 'Selected' : 'Use'}
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="field">
              <label class="field-label" for="aud-vol">Preview Volume (${Math.round((project.audioVolume ?? 0.45) * 100)}%)</label>
              <input id="aud-vol" type="range" min="0" max="1" step="0.05" value="${project.audioVolume ?? 0.45}" class="range-input" />
            </div>

            <div class="field" style="padding-top:8px;border-top:1px solid var(--border-subtle);">
              <label class="field-label" for="aud-file">Or Preview Your Own Local Audio File (.mp3 / .wav)</label>
              <input id="aud-file" type="file" accept="audio/*" class="input" style="padding:0.4rem;" />
              ${audioService.localAudioName ? `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">
                  <span style="font-size:0.78rem;color:var(--heading);">${escapeHtml(audioService.localAudioName)}</span>
                  <button type="button" class="btn btn-secondary btn-sm" id="aud-play-local">
                    ${icon(this.playingAudioId === 'local' ? 'pause' : 'play')}
                    ${this.playingAudioId === 'local' ? 'Stop File' : 'Play File'}
                  </button>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="card audio-card">
            <h2 style="font-size:1.1rem;color:var(--heading);display:flex;align-items:center;gap:8px;">
              ${icon('mic')} Voiceover Script Preview
            </h2>
            <p style="font-size:0.84rem;color:var(--body);line-height:1.55;">
              Uses your browser’s native <code>speechSynthesis</code> API for quick narration timing checks. Voice availability depends on your device/browser.
            </p>
            <div class="field">
              <label class="field-label" for="tts-text">Narration Text (prefilled from active slide)</label>
              <textarea id="tts-text" class="textarea" rows="5">${escapeHtml(sampleScript)}</textarea>
            </div>
            <div class="field">
              <label class="field-label" for="tts-rate">Speaking Speed</label>
              <select id="tts-rate" class="select">
                <option value="0.85">0.85× (Relaxed)</option>
                <option value="1" selected>1.0× (Normal)</option>
                <option value="1.15">1.15× (Brisk)</option>
              </select>
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-primary" id="tts-play-btn" ${speechOk ? '' : 'disabled'} style="flex:1;">
                ${icon('volume')} Speak Preview
              </button>
              <button type="button" class="btn btn-secondary" id="tts-stop-btn" ${speechOk ? '' : 'disabled'}>Stop</button>
            </div>
            ${!speechOk ? `<div class="notice notice-amber">${icon('info')}<div>Your browser does not support Web Speech synthesis preview.</div></div>` : ''}
          </div>
        </div>
      </div>
    `;

    main.querySelectorAll('[data-aud-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.audPlay;
        if (this.playingAudioId === id) {
          audioService.stop();
          this.playingAudioId = 'none';
        } else {
          const started = audioService.playPreset(id, project.audioVolume ?? 0.45);
          if (started) this.playingAudioId = id;
          else this.onToast?.('Web Audio preview is unavailable in this browser.', 'warning');
        }
        this.render();
      });
    });

    main.querySelectorAll('[data-aud-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.updateProjectMeta({ audioPreset: btn.dataset.audSelect });
        this.onToast?.('Saved preview audio track selection');
        this.render();
      });
    });

    main.querySelector('#aud-vol')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value);
      audioService.setVolume(vol);
      store.updateProjectMeta({ audioVolume: vol });
      const label = main.querySelector('label[for="aud-vol"]');
      if (label) label.textContent = `Preview Volume (${Math.round(vol * 100)}%)`;
    });

    main.querySelector('#aud-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      audioService.loadLocalFile(file);
      this.onToast?.(`Loaded ${file.name} for local preview`, 'success');
      this.render();
    });

    main.querySelector('#aud-play-local')?.addEventListener('click', () => {
      if (this.playingAudioId === 'local') {
        audioService.stop();
        this.playingAudioId = 'none';
      } else {
        audioService.playPreset('local', project.audioVolume ?? 0.45);
        this.playingAudioId = 'local';
      }
      this.render();
    });

    main.querySelector('#tts-play-btn')?.addEventListener('click', () => {
      const text = main.querySelector('#tts-text')?.value || '';
      const rate = Number(main.querySelector('#tts-rate')?.value) || 1;
      if (!audioService.speakPreview(text, rate)) {
        this.onToast?.('Enter text to preview voiceover.', 'warning');
      }
    });

    main.querySelector('#tts-stop-btn')?.addEventListener('click', () => {
      audioService.stopSpeech();
    });
  }

  // ===== 6. My Projects (localStorage CRUD + JSON Import/Export) =====
  renderProjects(main) {
    const { projects, activeProjectId } = store.state;

    main.innerHTML = `
      <div class="ws-panel">
        <div class="ws-panel-header">
          <div>
            <div class="ws-panel-title-row">
              <h1>My Projects</h1>
              <span class="badge badge-live"><span class="badge-dot"></span>${projects.length} Saved Locally</span>
            </div>
            <p class="ws-panel-subtitle">
              All projects live privately inside your browser’s localStorage (₹0 cost). Cloud sync &amp; user accounts are planned for Phase 2.
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              ${icon('upload')} Import JSON
              <input id="proj-import-input" type="file" accept=".json,application/json" class="sr-only" />
            </label>
            <button type="button" class="btn btn-primary btn-sm" id="proj-new-btn">
              ${icon('plus')} New Blank Project
            </button>
          </div>
        </div>

        <div class="projects-grid">
          ${projects.map((p) => `
            <article class="card card-interactive project-card ${p.id === activeProjectId ? 'project-card--active' : ''}">
              <div class="project-card-preview" data-proj-open="${p.id}">
                ${renderSlideHtml(p.slides[0], { themeId: p.theme, showMeta: false })}
              </div>
              <div class="project-card-body">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <h3 class="project-card-title">${escapeHtml(p.title)}</h3>
                  ${p.id === activeProjectId ? '<span class="badge badge-blue">Active</span>' : ''}
                </div>
                <span class="project-card-meta">${p.slides.length} slides · Updated ${formatRelativeDate(p.updatedAt)}</span>
                <div class="project-card-actions">
                  <button type="button" class="btn btn-primary btn-sm" data-proj-open="${p.id}">Open</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-proj-dup="${p.id}" title="Duplicate">${icon('copy')}</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-proj-exp="${p.id}" title="Export JSON">${icon('download')}</button>
                  <button type="button" class="btn btn-danger btn-sm" data-proj-del="${p.id}" title="Delete" ${projects.length <= 1 ? 'disabled' : ''}>${icon('trash')}</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;

    main.querySelector('#proj-new-btn')?.addEventListener('click', () => {
      store.createProject({ title: 'Untitled Presentation', theme: 'royal', transition: 'fade' });
      store.setWsTab('editor');
      this.onToast?.('Created new blank project', 'success');
    });

    main.querySelector('#proj-import-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          store.importProjectJson(parsed);
          store.setWsTab('editor');
          this.onToast?.('Imported project successfully', 'success');
        } catch (err) {
          this.onToast?.(err.message || 'Could not import JSON file.', 'warning');
        }
      };
      reader.readAsText(file);
    });

    main.querySelectorAll('[data-proj-open]').forEach((el) => {
      el.addEventListener('click', () => {
        store.openProject(el.dataset.projOpen);
        store.setWsTab('editor');
      });
    });

    main.querySelectorAll('[data-proj-dup]').forEach((el) => {
      el.addEventListener('click', () => {
        store.duplicateProject(el.dataset.projDup);
        this.onToast?.('Project duplicated');
      });
    });

    main.querySelectorAll('[data-proj-exp]').forEach((el) => {
      el.addEventListener('click', () => {
        const p = store.state.projects.find((item) => item.id === el.dataset.projExp);
        if (p) {
          exportProjectJson(p);
          this.onToast?.('Exported JSON backup', 'success');
        }
      });
    });

    main.querySelectorAll('[data-proj-del]').forEach((el) => {
      el.addEventListener('click', () => {
        const p = store.state.projects.find((item) => item.id === el.dataset.projDel);
        if (!p) return;
        openConfirmModal({
          title: 'Delete local project?',
          message: `“${p.title}” will be removed from your browser storage. Export a JSON backup first if you want to keep a copy.`,
          confirmLabel: 'Delete Project',
          onConfirm: () => {
            if (store.deleteProject(p.id)) {
              this.onToast?.('Project deleted');
            }
          },
        });
      });
    });
  }
}
