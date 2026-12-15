# SlideFlow AI

A modern, responsive web studio for creating slide-based videos with HTML, CSS, and JavaScript — built with a **₹0 initial development budget**, zero external CDNs, and a clean Royal Blue (`#2563EB`) & White design system.

## Key Features (Live in Browser)

- **Global Command Palette (`Ctrl+K` / `Cmd+K`) & Shortcuts (`?`):** Instant keyboard-driven navigation, slide actions, presenter mode launch, and exports from anywhere in the app.
- **Professional Landing Page:** Royal blue sticky navbar with mobile drawer, interactive Hero studio mockup (with clickable theme swatches), Creative Workspace overview, Main Features, How It Works, filterable Templates, transparent ₹0 Pricing & Roadmap, FAQ accordion, and footer info modals.
- **Slide Editor & Slide Sorter:** Full 3-pane workspace with **Stage & Grid Slide Sorter views**, **drag-and-drop slide reordering**, undo/redo, 7 layouts, 6 color themes + **custom accent color picker**, 4 font families (`Modern Sans`, `Editorial Serif`, `Clean Geometric`, `Tech Monospace`), 4 background textures, heading scale, professional **Slide Tag Labels** (`KEY INSIGHT`, `MILESTONE`, `ACTION ITEM`, `NEW RELEASE`, `CONFIDENTIAL`, `DRAFT`), live **speaker notes word count & reading time (~140 wpm)**, local image uploads, and **aspect ratio framing (`16:9`, `1:1`, `9:16`)**.
- **AI Slide Generator (Local Outline Engine):** Deterministic keyword-aware builder with 4 quick presets (`SaaS Product Launch`, `Quarterly Business Review`, `Technical Overview`, `Course Module`), 5 professional tones (`Executive Brief`, `Product Pitch`, `Educational Lesson`, `Sales Walkthrough`, `Technical Overview`), and auto-generated speaker notes. Isolated in `js/services/generator.js` for plugging in an LLM API later.
- **Video Creator & Export Suite:** Animated preview with 6 transitions (`Smooth Fade`, `Slide Left`, `Gentle Zoom`, `Horizontal Wipe`, `Soft Rise`, `Cross Dissolve`), **Fullscreen Presenter Mode** (with Speaker Notes, timer & subtle chime cue), **client-side `.webm` video export (Beta)** via HTML5 Canvas + `MediaRecorder` + optional ambient audio, **Standalone Interactive HTML Deck** (with Speaker Notes drawer), **Printable Multi-Page Handout (PDF)**, aspect-aware **PNG slide frame**, **Markdown Narration Script (`.md`)**, and **JSON project backup**. *(Cloud `.mp4` rendering with neural voices planned for Phase 2.)*
- **Template Library:** 9 structured starter decks across `Business`, `Product`, `Education`, `Engineering` (including **Technical Architecture**), and `Creative`.
- **Audio Studio:** 4 clean synthesized Web Audio ambient beds (`Calm Horizon`, `Studio Focus`, `Fresh Start`, `Executive Minimal`), 4 understated presentation cues (`Soft Chime`, `Subtle Click`, `Chapter Tone`, `Closing Chord`), local audio preview, and browser `speechSynthesis` voiceover preview with voice picker, rate control, and full-deck narration preview.
- **My Projects & Deck Analytics:** Private `localStorage` CRUD, JSON import/export, and live **Deck Health & Readiness Analytics** (slide count, estimated runtime, average words/slide, missing speaker notes, and long-headline recommendations).

## Run Locally

No build step or package manager required. Open with any local HTTP server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. (Note: ES modules require serving over HTTP rather than opening `index.html` via `file://`.)

## Project Structure

```
index.html                 # Semantic HTML shell
css/
  tokens.css               # Design tokens (colours, spacing, typography)
  base.css                 # Reset, buttons, badges, slide frame, transitions, modals, Command Palette
  landing.css              # Landing page sections, hero mockup & FAQ accordion
  workspace.css            # 3-pane studio, Slide Sorter grid, Analytics bar, Video Player & Audio Studio
js/
  app.js                   # App bootstrapper, hash routing & global Command Palette
  state/store.js           # Reactive store, localStorage persistence & undo/redo
  data/templates.js        # 6 themes, 7 layouts, vector presets & 9 pro templates
  data/roadmap.js          # Workspace cards, feature statuses, pricing, roadmap & FAQ
  services/studio.js       # Typography, textures, tags, transitions, aspect ratios, shortcuts & analyzeDeck()
  services/generator.js    # Isolated local rule-based AI outline generator
  services/audio.js        # Web Audio ambient beds, studio cues, WebM audio mixer & SpeechSynthesis
  services/exporter.js     # WebM, HTML, Printable Handout, PNG, Markdown script & JSON exporters
  components/              # Reusable navbar, landing, slideRenderer, modals & workspace modules
  utils/                   # Inline SVG icons & pure helpers
```
