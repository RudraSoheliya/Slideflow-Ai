/**
 * SlideFlow AI — Landing Page Sections & Interactive Hero Workspace Mockup
 */

import { icon, renderBrandLogo } from '../utils/icons.js';
import { escapeHtml } from '../utils/helpers.js';
import {
  WORKSPACE_CARDS,
  MAIN_FEATURES,
  HOW_IT_WORKS_STEPS,
  FREE_FOREVER_HIGHLIGHTS,
  ROADMAP_PHASES,
  FAQ_ITEMS,
} from '../data/roadmap.js';
import { HERO_DEMO_SLIDES, TEMPLATE_CATEGORIES, TEMPLATES } from '../data/templates.js';
import { renderSlideHtml } from './slideRenderer.js';

function statusBadge(status, label) {
  const cls = status === 'live' ? 'badge-live' : status === 'beta' ? 'badge-beta' : 'badge-planned';
  return `<span class="badge ${cls}"><span class="badge-dot" aria-hidden="true"></span>${escapeHtml(label)}</span>`;
}

export function renderLanding(container, footerContainer, handlers) {
  let heroIndex = 0;
  let heroTheme = 'royal';
  let heroPlaying = false;
  let heroTimer = null;
  let activeCategory = 'All';

  container.innerHTML = `
    <!-- 1. Hero Section -->
    <section id="home" class="hero">
      <div class="container">
        <div class="hero-content">
          <div class="hero-pill">
            <span class="hero-pill-dot" aria-hidden="true"></span>
            Early Access · Free Local Workspace (₹0)
          </div>
          <h1 class="hero-title">
            Turn Your Ideas Into<br class="hero-br" />
            <span class="hero-title-accent">Stunning Videos.</span>
          </h1>
          <p class="hero-subtitle">
            Create beautiful slide-based videos effortlessly with AI-powered generation and a powerful manual editing workspace.
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary btn-lg" id="hero-start-btn">
              ${icon('sparkles')}
              Start Creating
            </button>
            <button type="button" class="btn btn-secondary btn-lg" id="hero-explore-btn">
              Explore Features
              ${icon('arrowRight')}
            </button>
          </div>
          <div class="hero-meta">
            <span class="hero-meta-item">${icon('checkCircle')} No sign-up required</span>
            <span class="hero-meta-item">${icon('shield')} Private browser storage</span>
            <span class="hero-meta-item">${icon('zap')} Built for beginners &amp; creators</span>
          </div>
        </div>

        <!-- Interactive Workspace Mockup -->
        <div class="hero-mockup-wrap reveal is-visible">
          <div class="hero-mockup" aria-label="Interactive preview of the SlideFlow AI editing workspace">
            <div class="mockup-chrome">
              <div class="mockup-dots" aria-hidden="true">
                <span class="mockup-dot mockup-dot--r"></span>
                <span class="mockup-dot mockup-dot--y"></span>
                <span class="mockup-dot mockup-dot--g"></span>
              </div>
              <div class="mockup-title-pill">
                <span style="color:var(--royal-blue);display:inline-flex;">${icon('sliders')}</span>
                <span>SlideFlow Studio · Interactive Preview</span>
              </div>
              <button type="button" class="btn btn-soft btn-sm" id="mockup-open-editor">
                Open Editor
              </button>
            </div>

            <div class="mockup-body">
              <div class="mockup-rail" role="tablist" aria-label="Preview slides">
                <span class="mockup-rail-label">Slides</span>
                ${HERO_DEMO_SLIDES.map((s, i) => `
                  <button
                    type="button"
                    class="mockup-thumb ${i === 0 ? 'is-active' : ''}"
                    data-hero-slide="${i}"
                    role="tab"
                    aria-selected="${i === 0 ? 'true' : 'false'}"
                    aria-label="Preview slide ${i + 1}: ${escapeHtml(s.title)}"
                  >
                    <span class="mockup-thumb-num">${i + 1}</span>
                    ${renderSlideHtml(s, { themeId: 'royal', showMeta: false })}
                  </button>
                `).join('')}
              </div>

              <div class="mockup-stage">
                <div class="mockup-stage-card" id="mockup-stage-card"></div>
                <div class="mockup-controls">
                  <button type="button" class="btn btn-ghost btn-sm btn-icon" id="mockup-prev" aria-label="Previous preview slide">${icon('prev')}</button>
                  <button type="button" class="btn btn-primary btn-sm" id="mockup-play">
                    ${icon('play')}
                    <span>Preview</span>
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm btn-icon" id="mockup-next" aria-label="Next preview slide">${icon('next')}</button>
                  <span id="mockup-counter" style="font-size:0.75rem;font-weight:600;color:var(--heading);padding:0 6px;font-variant-numeric:tabular-nums;">1 / 3</span>
                </div>
              </div>

              <aside class="mockup-inspector" aria-label="Sample slide inspector">
                <div class="mockup-prop">
                  <div class="mockup-prop-label">Layout</div>
                  <div class="mockup-prop-value" id="mockup-layout-val">Split Visual</div>
                </div>
                <div class="mockup-prop">
                  <div class="mockup-prop-label">Theme Palette</div>
                  <div class="mockup-swatches">
                    <button type="button" class="mockup-swatch is-active" data-hero-theme="royal" style="background:#2563EB;" title="Royal Blue" aria-label="Royal Blue theme"></button>
                    <button type="button" class="mockup-swatch" data-hero-theme="ocean" style="background:#93C5FD;" title="Soft Sky" aria-label="Soft Sky theme"></button>
                    <button type="button" class="mockup-swatch" data-hero-theme="midnight" style="background:#0F172A;" title="Deep Navy" aria-label="Deep Navy theme"></button>
                    <button type="button" class="mockup-swatch" data-hero-theme="emerald" style="background:#0D9488;" title="Fresh Teal" aria-label="Fresh Teal theme"></button>
                  </div>
                </div>
                <div class="mockup-prop">
                  <div class="mockup-prop-label">Transition</div>
                  <div class="mockup-prop-value">Fade · Slide · Wipe · Blur</div>
                </div>
                <div class="mockup-prop">
                  <div class="mockup-prop-label">Export Status</div>
                  <div class="mockup-prop-value" style="color:var(--status-live-text);">MP4 · WebM · SRT · PNG</div>
                </div>
              </aside>
            </div>

            <div class="mockup-timeline">
              <span style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.05em;">Timeline</span>
              <div class="mockup-track-wrap">
                ${HERO_DEMO_SLIDES.map((s, i) => `
                  <button type="button" class="mockup-clip ${i === 0 ? 'is-active' : ''}" data-hero-clip="${i}">
                    <span>Slide ${i + 1}</span>
                    <span>${s.duration}s</span>
                  </button>
                `).join('')}
              </div>
              <span style="font-size:0.72rem;font-weight:600;color:var(--heading);font-variant-numeric:tabular-nums;">0:12</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Your Creative Workspace (Ice Blue) -->
    <section id="workspace-overview" class="section section--ice">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">${icon('layers')} All-in-One Studio</span>
          <h2 class="section-title">Your Creative Workspace</h2>
          <p class="section-subtitle">
            Six focused modules designed to grow smoothly from a lightweight browser studio into a complete AI video creation platform.
          </p>
        </div>

        <div class="workspace-grid">
          ${WORKSPACE_CARDS.map((card) => `
            <article class="card card-interactive ws-card reveal">
              <div class="ws-card-top">
                <div class="ws-card-icon">${icon(card.icon)}</div>
                ${statusBadge(card.status, card.statusLabel)}
              </div>
              <h3 class="ws-card-title">${escapeHtml(card.title)}</h3>
              <p class="ws-card-desc">${escapeHtml(card.description)}</p>
              <div class="ws-card-footer">
                <button type="button" class="btn btn-primary btn-sm" data-open-ws="${card.id}">
                  ${escapeHtml(card.actionLabel)}
                  ${icon('arrowRight')}
                </button>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 3. Main Features (White) -->
    <section id="features" class="section section--white">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">${icon('sparkles')} Built to Scale</span>
          <h2 class="section-title">Everything You Need to Craft Clear Videos</h2>
          <p class="section-subtitle">
            Thoughtfully structured features with honest status labels—so you can see what works right now and what is coming next.
          </p>
        </div>

        <div class="features-grid">
          ${MAIN_FEATURES.map((feat) => `
            <article class="card card-interactive feature-card reveal">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div class="feature-icon">${icon(feat.icon)}</div>
                ${statusBadge(feat.status, feat.statusLabel)}
              </div>
              <h3>${escapeHtml(feat.title)}</h3>
              <p>${escapeHtml(feat.description)}</p>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 4. How It Works (Ice Blue) -->
    <section id="how-it-works" class="section section--ice">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">Simple Workflow</span>
          <h2 class="section-title">How It Works</h2>
          <p class="section-subtitle">
            Go from a rough topic to a polished, animated slide presentation in four straightforward steps.
          </p>
        </div>

        <div class="steps-grid">
          ${HOW_IT_WORKS_STEPS.map((item) => `
            <article class="step-card reveal">
              <div class="step-number">${escapeHtml(item.step)}</div>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.description)}</p>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 5. Templates Showcase (White) -->
    <section id="templates" class="section section--white">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">${icon('layout')} Ready-Made Decks</span>
          <h2 class="section-title">Start From a Clean Template</h2>
          <p class="section-subtitle">
            Pick a structured presentation template, preview every slide, and open it straight inside the Slide Editor.
          </p>
        </div>

        <div class="filter-tabs" role="tablist" aria-label="Filter templates by category">
          ${TEMPLATE_CATEGORIES.map((cat) => `
            <button
              type="button"
              class="filter-tab ${cat === 'All' ? 'is-active' : ''}"
              data-template-filter="${cat}"
              role="tab"
              aria-selected="${cat === 'All' ? 'true' : 'false'}"
            >
              ${escapeHtml(cat)}
            </button>
          `).join('')}
        </div>

        <div class="templates-grid" id="landing-templates-grid"></div>
      </div>
    </section>

    <!-- 6. Completely Free Forever & Roadmap (Ice Blue) -->
    <section id="free" class="section section--ice">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">100% Free · No Premium Tiers</span>
          <h2 class="section-title">Completely Free Forever.</h2>
          <p class="section-subtitle">
            No subscriptions, no locked features, no watermarks, and no billing walls. Every Phase 1 &amp; Phase 3 studio tool runs free right in your browser.
          </p>
        </div>

        <div class="free-manifesto card reveal">
          <div class="free-manifesto-head">
            <div>
              <span class="badge badge-live"><span class="badge-dot"></span>All Features Unlocked</span>
              <h3 style="font-size:1.5rem;color:var(--heading-strong);margin-top:10px;">SlideFlow AI Open Studio</h3>
              <p style="font-size:0.95rem;color:var(--body);margin-top:4px;">Built to stay ₹0 for creators, students, educators, and teams.</p>
            </div>
            <div class="free-price-tag">
              <strong>₹0</strong>
              <span>forever</span>
            </div>
          </div>

          <div class="free-features-grid">
            ${FREE_FOREVER_HIGHLIGHTS.map((item) => `
              <div class="free-feature-item">${icon('checkCircle')}<span>${escapeHtml(item)}</span></div>
            `).join('')}
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px;">
            <button type="button" class="btn btn-primary btn-lg" data-plan-action="open-workspace">
              ${icon('sparkles')}
              Start Creating Free
            </button>
            <button type="button" class="btn btn-secondary btn-lg" data-plan-action="open-roadmap">
              View Development Roadmap
            </button>
          </div>
        </div>

        <div class="roadmap-strip reveal" id="roadmap">
          ${ROADMAP_PHASES.map((phase) => `
            <div class="roadmap-col">
              <span class="badge ${phase.badge}">${escapeHtml(phase.label)}</span>
              <h4>${escapeHtml(phase.title)}</h4>
              <p>${escapeHtml(phase.text)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 7. FAQ Section (White) -->
    <section id="faq" class="section section--white">
      <div class="container">
        <div class="section-header reveal">
          <span class="section-eyebrow">${icon('info')} Good Questions</span>
          <h2 class="section-title">Frequently Asked Questions</h2>
          <p class="section-subtitle">
            Quick, honest answers about how SlideFlow AI works today and what’s planned next.
          </p>
        </div>

        <div class="faq-list reveal">
          ${FAQ_ITEMS.map((item, idx) => `
            <details class="faq-item" ${idx === 0 ? 'open' : ''}>
              <summary class="faq-summary">
                <span>${escapeHtml(item.q)}</span>
                <span class="faq-chevron" aria-hidden="true">${icon('down')}</span>
              </summary>
              <div class="faq-body">${escapeHtml(item.a)}</div>
            </details>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- 8. Call to Action (Ice Blue) -->
    <section class="section section--ice">
      <div class="container">
        <div class="cta-banner reveal">
          <h2>Ready to Create Something Amazing?</h2>
          <p>Start turning your ideas into engaging videos with SlideFlow AI.</p>
          <button type="button" class="btn btn-white btn-lg" id="cta-start-btn">
            Get Started for Free
            ${icon('arrowRight')}
          </button>
        </div>
      </div>
    </section>
  `;

  // Footer
  footerContainer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-top">
          <div class="footer-brand">
            ${renderBrandLogo('dark')}
            <p>
              AI-assisted slide generation and a clean manual editing workspace—built progressively starting at ₹0.
            </p>
          </div>
          <div class="footer-links-group">
            <div class="footer-col">
              <h4>Product</h4>
              <ul>
                <li><a href="#features" data-footer-scroll="features">Features</a></li>
                <li><a href="#templates" data-footer-scroll="templates">Templates</a></li>
                <li><button type="button" data-footer-ws="generator">AI Generator</button></li>
                <li><button type="button" data-footer-ws="editor">Slide Editor</button></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Company</h4>
              <ul>
                <li><button type="button" data-footer-modal="about">About</button></li>
                <li><button type="button" data-footer-modal="contact">Contact</button></li>
                <li><button type="button" data-footer-roadmap>Roadmap</button></li>
              </ul>
            </div>
            <div class="footer-col">
              <h4>Legal</h4>
              <ul>
                <li><button type="button" data-footer-modal="privacy">Privacy Policy</button></li>
                <li><button type="button" data-footer-modal="terms">Terms of Service</button></li>
              </ul>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 SlideFlow AI. All rights reserved.</span>
          <span>Early Access · Local Browser Workspace (HTML, CSS &amp; JavaScript)</span>
        </div>
      </div>
    </footer>
  `;

  // ===== Hero Mockup Interactivity =====
  const stageCard = container.querySelector('#mockup-stage-card');
  const counterEl = container.querySelector('#mockup-counter');
  const layoutValEl = container.querySelector('#mockup-layout-val');
  const playBtn = container.querySelector('#mockup-play');

  const updateMockup = (anim = 'slide-anim-fade') => {
    const s = HERO_DEMO_SLIDES[heroIndex];
    if (stageCard) {
      stageCard.innerHTML = renderSlideHtml(s, {
        themeId: heroTheme,
        slideNumber: heroIndex + 1,
        totalSlides: HERO_DEMO_SLIDES.length,
        projectTitle: 'SlideFlow Demo Deck',
        animClass: anim,
      });
    }
    if (counterEl) counterEl.textContent = `${heroIndex + 1} / ${HERO_DEMO_SLIDES.length}`;
    if (layoutValEl) {
      layoutValEl.textContent = s.layout === 'split' ? 'Split Visual' : s.layout === 'stats' ? '3 Metrics' : 'Centered';
    }
    container.querySelectorAll('[data-hero-slide]').forEach((btn) => {
      const active = Number(btn.dataset.heroSlide) === heroIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      const frame = btn.querySelector('.slide-frame');
      if (frame) {
        frame.outerHTML = renderSlideHtml(HERO_DEMO_SLIDES[Number(btn.dataset.heroSlide)], {
          themeId: heroTheme,
          showMeta: false,
        });
      }
    });
    container.querySelectorAll('[data-hero-clip]').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.heroClip) === heroIndex);
    });
    container.querySelectorAll('[data-hero-theme]').forEach((sw) => {
      sw.classList.toggle('is-active', sw.dataset.heroTheme === heroTheme);
    });
  };

  container.querySelectorAll('[data-hero-theme]').forEach((sw) => {
    sw.addEventListener('click', () => {
      heroTheme = sw.dataset.heroTheme;
      updateMockup('slide-anim-fade');
    });
  });

  const stopHeroPlay = () => {
    heroPlaying = false;
    if (heroTimer) {
      clearInterval(heroTimer);
      heroTimer = null;
    }
    if (playBtn) playBtn.innerHTML = `${icon('play')}<span>Preview</span>`;
  };

  container.querySelectorAll('[data-hero-slide], [data-hero-clip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopHeroPlay();
      heroIndex = Number(btn.dataset.heroSlide ?? btn.dataset.heroClip);
      updateMockup();
    });
  });

  container.querySelector('#mockup-prev')?.addEventListener('click', () => {
    stopHeroPlay();
    heroIndex = (heroIndex - 1 + HERO_DEMO_SLIDES.length) % HERO_DEMO_SLIDES.length;
    updateMockup();
  });

  container.querySelector('#mockup-next')?.addEventListener('click', () => {
    stopHeroPlay();
    heroIndex = (heroIndex + 1) % HERO_DEMO_SLIDES.length;
    updateMockup();
  });

  playBtn?.addEventListener('click', () => {
    if (heroPlaying) {
      stopHeroPlay();
      return;
    }
    heroPlaying = true;
    playBtn.innerHTML = `${icon('pause')}<span>Pause</span>`;
    heroTimer = setInterval(() => {
      heroIndex = (heroIndex + 1) % HERO_DEMO_SLIDES.length;
      updateMockup('slide-anim-slide');
    }, 2800);
  });

  container.querySelector('#mockup-open-editor')?.addEventListener('click', () => {
    stopHeroPlay();
    handlers.onOpenWorkspace?.('editor');
  });

  updateMockup('');

  // ===== Templates Filter Grid =====
  const tplGrid = container.querySelector('#landing-templates-grid');
  const renderTemplatesGrid = () => {
    const list = activeCategory === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeCategory);
    tplGrid.innerHTML = list.map((tpl) => `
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
            <button type="button" class="btn btn-secondary btn-sm" data-tpl-preview="${tpl.id}">
              ${icon('eye')} Preview
            </button>
            <button type="button" class="btn btn-primary btn-sm" data-tpl-use="${tpl.id}" style="flex:1;">
              Use Template
            </button>
          </div>
        </div>
      </article>
    `).join('');

    tplGrid.querySelectorAll('[data-tpl-preview]').forEach((b) => {
      b.addEventListener('click', () => handlers.onPreviewTemplate?.(b.dataset.tplPreview));
    });
    tplGrid.querySelectorAll('[data-tpl-use]').forEach((b) => {
      b.addEventListener('click', () => handlers.onUseTemplate?.(b.dataset.tplUse));
    });
  };
  renderTemplatesGrid();

  container.querySelectorAll('[data-template-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCategory = tab.dataset.templateFilter;
      container.querySelectorAll('[data-template-filter]').forEach((t) => {
        const active = t.dataset.templateFilter === activeCategory;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      renderTemplatesGrid();
    });
  });

  // ===== Landing CTA & Navigation Handlers =====
  container.querySelector('#hero-start-btn')?.addEventListener('click', () => {
    stopHeroPlay();
    handlers.onOpenWorkspace?.('generator');
  });
  container.querySelector('#hero-explore-btn')?.addEventListener('click', () => {
    handlers.onNavigateSection?.('features');
  });
  container.querySelector('#cta-start-btn')?.addEventListener('click', () => {
    stopHeroPlay();
    handlers.onOpenWorkspace?.('generator');
  });
  container.querySelectorAll('[data-open-ws]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopHeroPlay();
      handlers.onOpenWorkspace?.(btn.dataset.openWs);
    });
  });
  container.querySelectorAll('[data-plan-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.planAction === 'open-workspace') {
        stopHeroPlay();
        handlers.onOpenWorkspace?.('editor');
      } else {
        handlers.onOpenRoadmap?.();
      }
    });
  });

  // Footer handlers
  footerContainer.querySelectorAll('[data-footer-scroll]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      handlers.onNavigateSection?.(a.dataset.footerScroll);
    });
  });
  footerContainer.querySelectorAll('[data-footer-ws]').forEach((b) => {
    b.addEventListener('click', () => handlers.onOpenWorkspace?.(b.dataset.footerWs));
  });
  footerContainer.querySelectorAll('[data-footer-modal]').forEach((b) => {
    b.addEventListener('click', () => handlers.onOpenInfo?.(b.dataset.footerModal));
  });
  footerContainer.querySelector('[data-footer-roadmap]')?.addEventListener('click', () => {
    handlers.onOpenRoadmap?.();
  });

  // Subtle reveal on scroll with immediate safety fallback
  const reveals = container.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
    // Ensure nothing stays invisible on quick jumps or tiny viewports
    setTimeout(() => reveals.forEach((el) => el.classList.add('is-visible')), 900);
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  return () => stopHeroPlay();
}
