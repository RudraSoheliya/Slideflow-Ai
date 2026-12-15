/**
 * SlideFlow AI — Accessible Modal System & Built-In Info Modals
 */

import { escapeHtml } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';
import { TEMPLATES } from '../data/templates.js';
import { ROADMAP_PHASES } from '../data/roadmap.js';
import { renderSlideHtml } from './slideRenderer.js';

let modalRootEl = null;
let lastFocused = null;
let activeKeyHandler = null;

function getRoot() {
  if (!modalRootEl) modalRootEl = document.getElementById('modal-root');
  return modalRootEl;
}

export function closeModal() {
  const root = getRoot();
  if (!root) return;
  root.hidden = true;
  root.innerHTML = '';
  document.body.classList.remove('modal-open');
  if (activeKeyHandler) {
    document.removeEventListener('keydown', activeKeyHandler);
    activeKeyHandler = null;
  }
  if (lastFocused && typeof lastFocused.focus === 'function') {
    lastFocused.focus();
    lastFocused = null;
  }
}

export function openModal({ title, bodyHtml, footerHtml = '', wide = false, onMount = null }) {
  const root = getRoot();
  if (!root) return;
  lastFocused = document.activeElement;

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-close></div>
    <div class="modal-dialog ${wide ? 'modal-dialog--wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="sf-modal-title">
      <div class="modal-header">
        <h2 id="sf-modal-title" class="modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="modal-close" data-modal-close aria-label="Close dialog">
          ${icon('close')}
        </button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>
  `;
  root.hidden = false;
  document.body.classList.add('modal-open');

  root.querySelectorAll('[data-modal-close]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  activeKeyHandler = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  document.addEventListener('keydown', activeKeyHandler);

  const firstClose = root.querySelector('.modal-close');
  if (firstClose) firstClose.focus();

  if (typeof onMount === 'function') onMount(root);
}

export function openSignInModal({ onContinueLocal }) {
  openModal({
    title: 'Sign In to SlideFlow AI',
    bodyHtml: `
      <div class="notice" style="margin-bottom:16px;">
        ${icon('info')}
        <div>
          <strong>Local Workspace Mode (₹0 Early Access)</strong><br />
          User accounts and authentication are planned for Phase 2. Right now, SlideFlow AI runs privately in your browser with no account required. Nothing you type here is sent to any server.
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;opacity:0.75;">
        <div class="field">
          <label class="field-label" for="signin-email">Email (Planned · Disabled)</label>
          <input id="signin-email" class="input" type="email" placeholder="you@example.com" disabled />
        </div>
        <div class="field">
          <label class="field-label" for="signin-pass">Password (Planned · Disabled)</label>
          <input id="signin-pass" class="input" type="password" placeholder="••••••••" disabled />
        </div>
      </div>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="button" class="btn btn-primary" id="modal-continue-local">
        ${icon('sparkles')}
        Continue in Local Workspace
      </button>
    `,
    onMount: (root) => {
      root.querySelector('#modal-continue-local')?.addEventListener('click', () => {
        closeModal();
        onContinueLocal?.();
      });
    },
  });
}

export function openTemplatePreviewModal(templateId, { onUseTemplate }) {
  const tpl = TEMPLATES.find((t) => t.id === templateId);
  if (!tpl) return;
  let currentIndex = 0;

  openModal({
    title: tpl.title,
    wide: true,
    bodyHtml: `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <span class="badge badge-blue">${escapeHtml(tpl.category)}</span>
        <span style="font-size:0.82rem;color:var(--body);">${tpl.slides.length} editable slides · Transition: ${escapeHtml(tpl.transition)}</span>
      </div>
      <div id="tpl-modal-stage" style="border:1px solid var(--border);border-radius:12px;overflow:hidden;box-shadow:var(--shadow-md);"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;">
        <button type="button" class="btn btn-secondary btn-sm" id="tpl-prev">${icon('prev')} Previous</button>
        <span id="tpl-counter" style="font-size:0.85rem;font-weight:600;color:var(--heading);font-variant-numeric:tabular-nums;"></span>
        <button type="button" class="btn btn-secondary btn-sm" id="tpl-next">Next ${icon('next')}</button>
      </div>
      <p style="margin-top:14px;font-size:0.875rem;color:var(--body);">${escapeHtml(tpl.description)}</p>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Close</button>
      <button type="button" class="btn btn-primary" id="tpl-use-btn">${icon('edit')} Use This Template</button>
    `,
    onMount: (root) => {
      const stage = root.querySelector('#tpl-modal-stage');
      const counter = root.querySelector('#tpl-counter');
      const prevBtn = root.querySelector('#tpl-prev');
      const nextBtn = root.querySelector('#tpl-next');

      const update = () => {
        stage.innerHTML = renderSlideHtml(tpl.slides[currentIndex], {
          themeId: tpl.theme,
          slideNumber: currentIndex + 1,
          totalSlides: tpl.slides.length,
          projectTitle: tpl.title,
        });
        counter.textContent = `Slide ${currentIndex + 1} of ${tpl.slides.length}`;
        prevBtn.disabled = currentIndex === 0;
        nextBtn.disabled = currentIndex === tpl.slides.length - 1;
      };

      prevBtn.addEventListener('click', () => { if (currentIndex > 0) { currentIndex--; update(); } });
      nextBtn.addEventListener('click', () => { if (currentIndex < tpl.slides.length - 1) { currentIndex++; update(); } });
      root.querySelector('#tpl-use-btn').addEventListener('click', () => {
        closeModal();
        onUseTemplate?.(tpl.id);
      });
      update();
    },
  });
}

export function openRoadmapModal() {
  openModal({
    title: 'SlideFlow AI — Free Forever Roadmap',
    wide: true,
    bodyHtml: `
      <p style="font-size:0.92rem;color:var(--body);margin-bottom:18px;">
        SlideFlow AI has <strong>no paid or premium tiers</strong>. Every studio feature built locally stays completely free forever—with optional open or free-tier cloud extensions documented transparently below.
      </p>
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${ROADMAP_PHASES.map((phase) => `
          <div style="padding:16px;border:1px solid var(--border);border-radius:12px;background:var(--surface-subtle);">
            <span class="badge ${phase.badge}">${escapeHtml(phase.label)}</span>
            <h3 style="font-size:1rem;color:var(--heading);margin:8px 0 4px;">${escapeHtml(phase.title)}</h3>
            <p style="font-size:0.875rem;color:var(--body);line-height:1.55;">${escapeHtml(phase.text)}</p>
          </div>
        `).join('')}
      </div>
    `,
    footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Got It</button>`,
  });
}

export function openInfoModal(type) {
  const map = {
    about: {
      title: 'About SlideFlow AI',
      html: `
        <p style="font-size:0.92rem;color:var(--body);line-height:1.65;margin-bottom:12px;">
          <strong>SlideFlow AI</strong> is an evolving, creator-first platform for turning structured slide presentations into clear, engaging slide-based videos.
        </p>
        <p style="font-size:0.92rem;color:var(--body);line-height:1.65;margin-bottom:12px;">
          This initial version is built cleanly with HTML, CSS, and JavaScript and is <strong>100% free forever</strong>—no premium tiers, subscriptions, or watermarks. Everything in the workspace—editing slides, applying Brand Kits, animating keyframes, multi-track timelines, captions, review notes, and exporting MP4/WebM/SRT/PNG/Markdown/JSON—runs privately in your browser.
        </p>
        <div class="notice">${icon('checkCircle')}<div>We clearly badge every capability so you always know what works live today versus what is planned for future cloud phases.</div></div>
      `,
    },
    contact: {
      title: 'Contact SlideFlow AI',
      html: `
        <p style="font-size:0.92rem;color:var(--body);line-height:1.6;margin-bottom:14px;">
          SlideFlow AI is currently in its local early-access phase without a live backend mail server.
        </p>
        <div style="padding:14px;border:1px solid var(--border);border-radius:12px;background:var(--ice-blue);margin-bottom:14px;">
          <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--royal-blue);margin-bottom:4px;">Draft Support Email (Placeholder)</div>
          <div style="font-size:0.95rem;font-weight:600;color:var(--heading);">hello@slideflow-ai.example</div>
          <div style="font-size:0.78rem;color:var(--body);margin-top:4px;">Replace with your live support email when deploying publicly.</div>
        </div>
        <div class="notice notice-amber">${icon('info')}<div>No contact form submission is wired yet (₹0 static build). You can save project feedback locally or wire a free form handler (e.g., Formspree/Web3Forms) upon launch.</div></div>
      `,
    },
    privacy: {
      title: 'Privacy Policy (Early Access)',
      html: `
        <p style="font-size:0.9rem;color:var(--body);line-height:1.65;margin-bottom:10px;">
          <strong>Local-first storage:</strong> SlideFlow AI currently has no backend database, no analytics trackers, and no third-party cookies. Your slides, uploaded images, and project names are stored exclusively inside your own browser’s <code>localStorage</code>.
        </p>
        <p style="font-size:0.9rem;color:var(--body);line-height:1.65;margin-bottom:10px;">
          <strong>No hidden uploads:</strong> Images or audio files you preview remain on your device inside browser memory or local storage. Clearing your browser site data will remove local projects unless you export a JSON backup first.
        </p>
        <p style="font-size:0.85rem;color:var(--muted);">Updated for SlideFlow AI Local MVP · 2026.</p>
      `,
    },
    terms: {
      title: 'Terms of Service (Early Access)',
      html: `
        <p style="font-size:0.9rem;color:var(--body);line-height:1.65;margin-bottom:10px;">
          SlideFlow AI is provided as an early-access, free local web workspace for drafting, editing, and previewing slide-based presentations.
        </p>
        <p style="font-size:0.9rem;color:var(--body);line-height:1.65;margin-bottom:10px;">
          You retain full ownership of any text, images, templates you customize, and exported files you create inside the workspace. Because projects are saved locally in your browser during Phase 1, please export JSON backups of important work.
        </p>
        <p style="font-size:0.85rem;color:var(--muted);">These placeholder terms should be reviewed before launching any optional cloud sync features.</p>
      `,
    },
  };

  const entry = map[type] || map.about;
  openModal({
    title: entry.title,
    bodyHtml: entry.html,
    footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Close</button>`,
  });
}

export function openConfirmModal({ title, message, confirmLabel = 'Delete', onConfirm }) {
  openModal({
    title,
    bodyHtml: `<p style="font-size:0.95rem;color:var(--body);line-height:1.6;">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="button" class="btn btn-danger" id="confirm-action-btn">${escapeHtml(confirmLabel)}</button>
    `,
    onMount: (root) => {
      root.querySelector('#confirm-action-btn')?.addEventListener('click', () => {
        closeModal();
        onConfirm?.();
      });
    },
  });
}

export function openCommandPalette(commands = []) {
  openModal({
    title: 'Command Palette',
    bodyHtml: `
      <div class="cmd-input-wrap">
        ${icon('command')}
        <input type="text" id="cmd-search-input" class="cmd-input" placeholder="Search actions, modules, templates, or exports…" autocomplete="off" />
      </div>
      <div class="cmd-list" id="cmd-list"></div>
    `,
    onMount: (root) => {
      const input = root.querySelector('#cmd-search-input');
      const listEl = root.querySelector('#cmd-list');
      const renderList = (query = '') => {
        const q = query.trim().toLowerCase();
        const filtered = commands.filter((c) => !q || c.label.toLowerCase().includes(q) || (c.group || '').toLowerCase().includes(q));
        if (!filtered.length) {
          listEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted);font-size:0.85rem;">No matching commands.</div>`;
          return;
        }
        listEl.innerHTML = filtered.map((c, idx) => `
          <button type="button" class="cmd-item" data-cmd-idx="${idx}">
            <span class="cmd-item-left">${icon(c.icon || 'arrowRight')}<span>${escapeHtml(c.label)}</span></span>
            ${c.shortcut ? `<span class="cmd-kbd">${escapeHtml(c.shortcut)}</span>` : `<span style="font-size:0.72rem;color:var(--muted);">${escapeHtml(c.group || '')}</span>`}
          </button>
        `).join('');
        listEl.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const cmd = filtered[Number(btn.dataset.cmdIdx)];
            closeModal();
            cmd?.run?.();
          });
        });
      };
      renderList('');
      input?.addEventListener('input', (e) => renderList(e.target.value));
      input?.focus();
    },
  });
}

export function openShortcutsModal(shortcuts = []) {
  openModal({
    title: 'Keyboard Shortcuts',
    bodyHtml: `
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${shortcuts.map((s) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);">
            <span style="font-size:0.88rem;color:var(--heading);">${escapeHtml(s.desc || s.action || '')}</span>
            <span class="cmd-kbd">${escapeHtml(s.keys)}</span>
          </div>
        `).join('')}
      </div>
    `,
    footerHtml: `<button type="button" class="btn btn-primary" data-modal-close>Done</button>`,
  });
}
