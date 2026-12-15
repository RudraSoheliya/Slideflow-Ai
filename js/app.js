/**
 * SlideFlow AI — Application Bootstrapper & Client-Side Router
 */

import { store } from './state/store.js';
import { icon } from './utils/icons.js';
import { escapeHtml } from './utils/helpers.js';
import { renderNavbar } from './components/navbar.js';
import { renderLanding } from './components/landing.js';
import { WorkspaceController } from './components/workspace.js';
import {
  openInfoModal,
  openRoadmapModal,
  openSignInModal,
  openTemplatePreviewModal,
} from './components/modals.js';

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
  }, 2800);
}

function init() {
  const navbarRoot = document.getElementById('navbar-root');
  const mainContent = document.getElementById('main-content');
  const landingRoot = document.getElementById('landing-root');
  const workspaceRoot = document.getElementById('workspace-root');
  const footerRoot = document.getElementById('footer-root');

  let cleanupLanding = null;

  const workspace = new WorkspaceController(workspaceRoot, {
    onBackHome: () => {
      window.location.hash = '#home';
      store.setView('landing');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    onToast: showToast,
  });

  const openWorkspaceTab = (tab = 'editor') => {
    if (cleanupLanding) cleanupLanding();
    window.location.hash = `#workspace/${tab}`;
    store.setView('workspace', tab);
    window.scrollTo({ top: 0 });
  };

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

  // Mount Navbar
  renderNavbar(navbarRoot, {
    onNavigateSection: navigateSection,
    onOpenWorkspace: openWorkspaceTab,
    onSignIn: handleSignIn,
  });

  // Mount Landing Page
  cleanupLanding = renderLanding(landingRoot, footerRoot, {
    onNavigateSection: navigateSection,
    onOpenWorkspace: openWorkspaceTab,
    onPreviewTemplate: (id) => openTemplatePreviewModal(id, { onUseTemplate: handleUseTemplate }),
    onUseTemplate: handleUseTemplate,
    onOpenRoadmap: openRoadmapModal,
    onOpenInfo: openInfoModal,
  });

  // React to state transitions
  const syncView = (reason) => {
    const isWs = store.state.view === 'workspace';
    navbarRoot.hidden = isWs;
    mainContent.hidden = isWs;
    footerRoot.hidden = isWs;
    workspaceRoot.hidden = !isWs;

    if (isWs && ['route', 'tab', 'inspector', 'slide-select', 'slide-structure', 'project-list', 'project-open', 'history'].includes(reason)) {
      workspace.render();
    }
  };

  store.subscribe((_, reason) => syncView(reason));

  // Keyboard shortcuts inside Workspace
  document.addEventListener('keydown', (e) => {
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

  // Initial hash routing
  const applyHash = () => {
    const hash = window.location.hash || '';
    const match = hash.match(/^#workspace\/(generator|editor|video|templates|audio|projects)$/);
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
