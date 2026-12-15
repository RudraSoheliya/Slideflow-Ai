/**
 * SlideFlow AI — Responsive Royal Blue Navigation Bar
 */

import { icon, renderBrandLogo } from '../utils/icons.js';

let mobileMenuOpen = false;

export function closeMobileMenu() {
  mobileMenuOpen = false;
  const drawer = document.getElementById('mobile-drawer');
  const toggle = document.getElementById('mobile-menu-toggle');
  if (drawer) drawer.hidden = true;
  if (toggle) {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = icon('menu');
  }
}

export function renderNavbar(container, { onNavigateSection, onOpenWorkspace, onSignIn, onOpenPalette }) {
  container.innerHTML = `
    <header class="navbar" id="site-navbar">
      <div class="container navbar-inner">
        <a href="#home" class="navbar-brand" aria-label="SlideFlow AI Home" data-nav-section="home">
          ${renderBrandLogo('light')}
        </a>

        <nav class="navbar-links" aria-label="Primary Navigation">
          <a href="#home" class="nav-link is-active" data-nav-section="home">Home</a>
          <a href="#features" class="nav-link" data-nav-section="features">Features</a>
          <a href="#templates" class="nav-link" data-nav-section="templates">Templates</a>
          <a href="#pricing" class="nav-link" data-nav-section="pricing">Pricing</a>
          <a href="#faq" class="nav-link" data-nav-section="faq">FAQ</a>
        </nav>

        <div class="navbar-actions">
          <button type="button" class="btn btn-ghost-light btn-sm" id="nav-palette-btn" title="Open Command Palette (Ctrl+K)">
            ${icon('command')}
            <span>Search</span>
            <span style="font-size:0.68rem;opacity:0.75;font-family:var(--font-mono);border:1px solid rgba(255,255,255,0.28);padding:0 4px;border-radius:4px;">⌘K</span>
          </button>
          <button type="button" class="btn btn-ghost-light btn-sm" id="nav-signin-btn">Sign In</button>
          <button type="button" class="btn btn-white btn-sm" id="nav-getstarted-btn">
            Get Started
            ${icon('arrowRight')}
          </button>
        </div>

        <button
          type="button"
          class="mobile-menu-btn"
          id="mobile-menu-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded="false"
          aria-controls="mobile-drawer"
        >
          ${icon('menu')}
        </button>
      </div>
    </header>

    <nav id="mobile-drawer" class="mobile-drawer" aria-label="Mobile Navigation" hidden>
      <a href="#home" class="nav-link" data-nav-section="home">Home</a>
      <a href="#features" class="nav-link" data-nav-section="features">Features</a>
      <a href="#templates" class="nav-link" data-nav-section="templates">Templates</a>
      <a href="#pricing" class="nav-link" data-nav-section="pricing">Pricing</a>
      <a href="#faq" class="nav-link" data-nav-section="faq">FAQ</a>
      <div class="mobile-drawer-actions">
        <button type="button" class="btn btn-ghost-light" id="mobile-signin-btn">Sign In</button>
        <button type="button" class="btn btn-white" id="mobile-getstarted-btn">Get Started</button>
      </div>
    </nav>
  `;

  // Section links
  container.querySelectorAll('[data-nav-section]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.dataset.navSection;
      closeMobileMenu();
      onNavigateSection?.(target);
      container.querySelectorAll('.navbar-links .nav-link').forEach((n) => {
        n.classList.toggle('is-active', n.dataset.navSection === target);
      });
    });
  });

  // Action buttons
  container.querySelector('#nav-palette-btn')?.addEventListener('click', () => {
    closeMobileMenu();
    onOpenPalette?.();
  });
  container.querySelector('#nav-signin-btn')?.addEventListener('click', () => {
    closeMobileMenu();
    onSignIn?.();
  });
  container.querySelector('#mobile-signin-btn')?.addEventListener('click', () => {
    closeMobileMenu();
    onSignIn?.();
  });
  container.querySelector('#nav-getstarted-btn')?.addEventListener('click', () => {
    closeMobileMenu();
    onOpenWorkspace?.('editor');
  });
  container.querySelector('#mobile-getstarted-btn')?.addEventListener('click', () => {
    closeMobileMenu();
    onOpenWorkspace?.('editor');
  });

  // Mobile drawer toggle
  const toggleBtn = container.querySelector('#mobile-menu-toggle');
  const drawer = container.querySelector('#mobile-drawer');
  toggleBtn?.addEventListener('click', () => {
    mobileMenuOpen = !mobileMenuOpen;
    drawer.hidden = !mobileMenuOpen;
    toggleBtn.setAttribute('aria-expanded', String(mobileMenuOpen));
    toggleBtn.innerHTML = icon(mobileMenuOpen ? 'close' : 'menu');
  });

  // Subtle scroll elevation
  const header = container.querySelector('#site-navbar');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}
