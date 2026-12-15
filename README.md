# SlideFlow AI

A modern, clean, minimalist, responsive web application for creating slide-based presentations and animated video previews—built progressively with **HTML, CSS, and JavaScript** at a **₹0 initial budget**.

## What Is Built Today (Phase 1 · Local Browser MVP)

Every feature in the interface carries an honest status badge distinguishing live local functionality from future planned cloud/AI features:

| Module | Status | What Actually Works Today |
| :--- | :--- | :--- |
| **Landing Page** | Live | Royal blue responsive navbar + mobile drawer, hero section with **interactive workspace mockup**, 6 Creative Workspace cards, 8 Main Features, 4-step How It Works, filterable Templates preview, ₹0 Pricing & Roadmap, CTA, and Footer with accessible info modals. |
| **Slide Editor** | Live | Full client-side editor with filmstrip, add/duplicate/delete/reorder slides, live text/bullet/column/metric editing, **7 layouts**, **6 colour themes**, text alignment, **built-in SVG visuals + local image upload**, undo/redo (`Ctrl+Z`), and auto-save to `localStorage`. |
| **Templates** | Live | 6 starter decks (Startup Pitch, Product Launch, Course Micro-Lesson, Quarterly Update, Creator Case Study, Portfolio Showcase) filterable by category with slide-by-slide modal preview and one-click load into the editor. |
| **AI Generator** | Local Beta | **Rule-based local outline builder** (no external LLM API called yet). Structures your topic and pasted notes into editable slides. The adapter (`js/services/generator.js`) is isolated so an LLM API can be plugged in later. |
| **Video Creator** | Preview + Export | Interactive playback player with **Fade / Slide / Zoom transitions**, per-slide duration, progress bar, timeline scrubber, and working **1280×720 PNG frame**, **standalone HTML slideshow**, and **JSON backup** exports. Server-rendered MP4 export is clearly marked **Planned**. |
| **Audio Studio** | Browser Preview | Synthesizes 3 gentle ambient chord beds via Web Audio API, supports local `.mp3`/`.wav` file preview, and previews narration using the browser's native Web Speech API (`speechSynthesis`). Studio AI voices & mixed video audio are **Planned**. |
| **My Projects** | Live (Local) | Create, open, duplicate, delete, export `.json`, and import `.json` projects saved privately in browser `localStorage`. |
| **Sign In** | Preview Only | Clearly discloses that accounts/authentication are not active yet and lets users continue immediately in Local Workspace Mode. |

## Project Structure

```text
/
├── index.html                  # Semantic app shell
├── css/
│   ├── tokens.css              # Colour palette, typography, radii, shadows
│   ├── base.css                # Reset, accessibility, buttons, badges, slide canvas
│   ├── landing.css             # Navbar, hero mockup, landing sections, footer
│   └── workspace.css           # Studio topbar, sidebar, editor, player, audio, projects
├── js/
│   ├── app.js                  # Bootstrapper, hash router, toasts, keyboard shortcuts
│   ├── utils/
│   │   ├── icons.js            # Inline SVG icon library & brand logo
│   │   └── helpers.js          # Safe HTML escaping, IDs, dates, downloads
│   ├── data/
│   │   ├── templates.js        # Themes, layouts, SVG graphic presets & 6 starter decks
│   │   └── roadmap.js          # Honest capability labels, features, pricing & roadmap
│   ├── state/
│   │   └── store.js            # Reactive store, undo/redo stack & localStorage adapter
│   ├── services/
│   │   ├── generator.js        # Local rule-based outline builder (LLM swap point)
│   │   ├── audio.js            # Web Audio synth pad + local file + speech preview
│   │   └── exporter.js         # Canvas PNG, standalone HTML & JSON exporters
│   └── components/
│       ├── slideRenderer.js    # Shared 16:9 slide renderer used across all views
│       ├── navbar.js           # Royal blue responsive navbar + mobile drawer
│       ├── landing.js          # Landing page + interactive hero workspace mockup
│       ├── workspace.js        # All 6 workspace studio modules
│       └── modals.js           # Accessible dialog system (Sign In, Templates, Legal)
└── README.md
```

## Progressive ₹0 → Cloud Roadmap

1. **Phase 1 (Complete Today — ₹0):** Modular vanilla HTML/CSS/JS studio with local persistence, templates, rule-based outline builder, preview player, and PNG/HTML/JSON export.
2. **Phase 2 (Next Milestone):** Plug an LLM API into `js/services/generator.js`, add free-tier authentication + cloud sync in `js/state/store.js`, integrate real voiceover synthesis, and add server/FFmpeg MP4 export.
3. **Phase 3 (Long-Term):** Keyframe animation editor, multi-track audio timeline, team brand kits, and review links.

## Running Locally

Because the app uses native ES modules (`<script type="module">`), serve the folder with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. No build step, bundler, or `npm install` is required.
