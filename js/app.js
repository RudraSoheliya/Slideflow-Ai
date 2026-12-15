/**
 * SlideFlow AI — Application Bootstrapper, Routing & Global Command Palette
 */

import { store } from './state/store.js';
import { icon } from './utils/icons.js';
import { escapeHtml } from './utils/helpers.js';
import { renderNavbar } from './components/navbar.js';
import { renderLanding } from './components/landing.js';
import { WorkspaceController } from './components/workspace.js';
import {
  openCommandPalette,
  openInfoModal,
  openRoadmapModal,
  openShortcutsModal,
  openSignInModal,
  openTemplatePreviewModal,
} from './components/modals.js';
import { SHORTCUTS } from './services/studio.js';
import {
  exportMarkdownScript,
  exportMp4Video,
  exportProjectJson,
  exportReviewPackJson,
  exportSrtCaptions,
  exportWebMVideo,
  supportsMp4Export,
  supportsWebMExport,
} from './services/exporter.js';

function showToast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  while (root.children.length >= 2) {
    root.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  const ic = type === 'success' ? 'checkCircle' : 'info';
  el.innerHTML = `${icon(ic)}<span>${escapeHtml(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 220);
  }, 2900);
}

function init() {
  const navbarRoot = document.getElementById('navbar-root');
  const mainContent = document.getElementById('main-content');
  const landingRoot = document.getElementById('landing-root');
  const workspaceRoot = document.getElementById('workspace-root');
  const footerRoot = document.getElementById('footer-root');

  let cleanupLanding = null;

  const openWorkspaceTab = (tab = 'editor') => {
    if (cleanupLanding) cleanupLanding();
    window.location.hash = `#workspace/${tab}`;
    store.setView('workspace', tab);
    window.scrollTo({ top: 0 });
  };

  let workspace = null;

  const showPalette = () => {
    const project = store.getActiveProject();
    openCommandPalette([
      { label: 'Open AI Slide Generator', group: 'Navigate', icon: 'sparkles', run: () => openWorkspaceTab('generator') },
      { label: 'Open Slide Editor', group: 'Navigate', icon: 'edit', run: () => { store.setEditorView('stage'); openWorkspaceTab('editor'); } },
      { label: 'Open Slide Sorter Grid', group: 'Editor', icon: 'grid', run: () => { store.setEditorView('grid'); openWorkspaceTab('editor'); } },
      { label: 'Open Video Creator & Export', group: 'Navigate', icon: 'video', run: () => openWorkspaceTab('video') },
      { label: 'Open Brand Kits', group: 'Phase 3', icon: 'palette', run: () => openWorkspaceTab('brands') },
      { label: 'Browse Starter Templates', group: 'Navigate', icon: 'layout', run: () => openWorkspaceTab('templates') },
      { label: 'Open Audio Studio', group: 'Navigate', icon: 'music', run: () => openWorkspaceTab('audio') },
      { label: 'Open My Projects & Analytics', group: 'Navigate', icon: 'folder', run: () => openWorkspaceTab('projects') },
      { label: 'Start Fullscreen Presenter', group: 'Present', icon: 'play', run: () => { openWorkspaceTab('video'); workspace?.openPresenter(0); } },
      { label: 'Add New Slide', group: 'Editor', icon: 'plus', run: () => { openWorkspaceTab('editor'); store.addSlide(); showToast('Slide added', 'success'); } },
      { label: 'Export MP4 Video (Beta)', group: 'Export', icon: 'film', run: () => {
        if (!project) return;
        if (!supportsMp4Export()) { showToast('Native MP4 recording is unavailable in this browser — try WebM.'); return; }
        openWorkspaceTab('video');
        showToast('Recording MP4 video…');
        exportMp4Video(project).then(() => { store.bumpMetric('exportsCount'); showToast('MP4 video exported', 'success'); }).catch((e) => showToast(e?.message || 'MP4 export failed'));
      } },
      { label: 'Export WebM Video (Beta)', group: 'Export', icon: 'video', run: () => {
        if (!project) return;
        if (!supportsWebMExport()) { showToast('Video recording is unavailable in this browser.'); return; }
        openWorkspaceTab('video');
        showToast('Recording WebM video…');
        exportWebMVideo(project).then(() => { store.bumpMetric('exportsCount'); showToast('WebM video exported', 'success'); }).catch((e) => showToast(e?.message || 'WebM export failed'));
      } },
      { label: 'Export Subtitles (.srt)', group: 'Export', icon: 'captions', run: () => { if (project) { exportSrtCaptions(project); store.bumpMetric('exportsCount'); showToast('.srt subtitles exported', 'success'); } } },
      { label: 'Export Review Pack (.review.json)', group: 'Export', icon: 'messageSquare', run: () => { if (project) { exportReviewPackJson(project); store.bumpMetric('exportsCount'); showToast('Review pack downloaded', 'success'); } } },
      { label: 'Export Markdown Script (.md)', group: 'Export', icon: 'fileText', run: () => { if (project) { exportMarkdownScript(project); store.bumpMetric('exportsCount'); showToast('Markdown script downloaded', 'success'); } } },
      { label: 'Export JSON Project Backup', group: 'Export', icon: 'download', run: () => { if (project) { exportProjectJson(project); store.bumpMetric('exportsCount'); showToast('JSON backup downloaded', 'success'); } } },
      { label: 'View Keyboard Shortcuts', group: 'Help', icon: 'keyboard', run: () => openShortcutsModal(SHORTCUTS) },
      { label: 'Back to Landing Home', group: 'Navigate', icon: 'home', run: () => { window.location.hash = '#home'; store.setView('landing'); } },
    ]);
  };

  workspace = new WorkspaceController(workspaceRoot, {
    onBackHome: () => {
      window.location.hash = '#home';
      store.setView('landing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onToast: showToast,
    onOpenPalette: showPalette,
  });

  const navigateSection = (sectionId) => {
    if (store.state.view !== 'landing') {
      store.setView('landing');
    }
    requestAnimationFrame(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const handleUseTemplate = (templateId) => {
    store.createFromTemplate(templateId);
    openWorkspaceTab('editor');
    showToast('Template loaded into Slide Editor', 'success');
  };

  const handleSignIn = () => {
    openSignInModal({
      onContinueLocal: () => openWorkspaceTab('editor'),
    });
  };

  renderNavbar(navbarRoot, {
    onNavigateSection: navigateSection,
    onOpenWorkspace: openWorkspaceTab,
    onSignIn: handleSignIn,
    onOpenPalette: showPalette,
  });

  cleanupLanding = renderLanding(landingRoot, footerRoot, {
    onNavigateSection: navigateSection,
    onOpenWorkspace: openWorkspaceTab,
    onPreviewTemplate: (id) => openTemplatePreviewModal(id, { onUseTemplate: handleUseTemplate }),
    onUseTemplate: handleUseTemplate,
    onOpenRoadmap: openRoadmapModal,
    onOpenInfo: openInfoModal,
  });

  const syncView = (reason) => {
    const isWs = store.state.view === 'workspace';
    navbarRoot.hidden = isWs;
    mainContent.hidden = isWs;
    footerRoot.hidden = isWs;
    workspaceRoot.hidden = !isWs;

    if (isWs && ['route', 'tab', 'view', 'inspector', 'slide-select', 'slide-structure', 'project-list', 'project-open', 'history', 'brands', 'comments'].includes(reason)) {
      workspace.render();
    }
  };

  store.subscribe((_, reason) => syncView(reason));

  // Global keyboard shortcuts (Ctrl/Cmd+K palette + Undo/Redo)
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      showPalette();
      return;
    }
    if (store.state.view !== 'workspace') return;
    const tag = (e.target.tagName || '').toLowerCase();
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isTyping) {
      e.preventDefault();
      if (e.shiftKey) {
        if (store.redo()) showToast('Redid change');
      } else {
        if (store.undo()) showToast('Undid change');
      }
    }
  });

  const applyHash = () => {
    const hash = window.location.hash || '';
    const match = hash.match(/^#workspace\/(generator|editor|video|brands|templates|audio|projects)$/);
    if (match) {
      store.setView('workspace', match[1]);
    } else if (hash === '#workspace') {
      store.setView('workspace', 'editor');
    } else {
      workspace.stopAllMedia();
      store.setView('landing');
    }
  };

  window.addEventListener('hashchange', applyHash);
  applyHash();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
