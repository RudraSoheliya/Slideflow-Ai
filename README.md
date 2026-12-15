# SlideFlow AI

A **100% free forever**, responsive web studio for creating slide-based videos with HTML, CSS, and JavaScript — no premium tiers, no subscriptions, no watermarks, zero external CDNs, and a clean Royal Blue (`#2563EB`) & White design system.

## Key Features (All Free Forever in Browser)

- **Global Command Palette (`Ctrl+K` / `Cmd+K`) & Shortcuts:** Instant keyboard-driven navigation, Brand Kit switching, slide actions, Presenter Mode launch, and exports from anywhere in the app.
- **Professional Landing Page:** Royal blue sticky navbar with mobile drawer, interactive Hero studio mockup, Creative Workspace overview, Main Features, How It Works, filterable Templates, **100% Free Forever** manifesto & Phase 1/3/2 roadmap, FAQ accordion, and footer info modals.
- **Slide Editor & Slide Sorter:** Full 3-pane workspace with **Stage & Grid Slide Sorter views**, **drag-and-drop slide reordering**, undo/redo, 7 layouts, 6 color themes + **custom accent color picker**, 4 font families, 4 background textures, heading scale, professional **Slide Tag Labels**, live **speaker notes word count & reading time (~140 wpm)**, subtitle caption override, local image uploads, and **aspect ratio framing (`16:9`, `1:1`, `9:16`)**.
- **Phase 3 — Animation Keyframes & Camera Motion:** Per-slide entrance choreography (`Static`, `Staggered Reveal`, `Kinetic Title`, `Slide-Up Cascade`, `Scale Focus`), motion speeds (`Fast`, `Balanced`, `Cinematic`), live **Motion Replay** button, and **Ken Burns camera drift** (`Slow Zoom In`, `Slow Zoom Out`, `Gentle Pan Right`) rendered live and baked into MP4/WebM exports.
- **Phase 3 — Multi-Track Video Timeline & Subtitles:** Interactive 3-track studio timeline inside Video Creator (**Video Slides** with proportional widths & inline `−`/`+` duration nudgers, **Audio** ambient span & per-slide cue triggers, **Captions** track with optional burn-in toggle & speaker-note fallback) plus **`.srt` Subtitles export**.
- **Phase 3 — Brand Kits:** Save, apply in one click, delete, export, and import **reusable Brand Kits (`.brandkit.json`)** (theme, accent color, font, texture, footer label). Includes 3 built-in starter kits (`SlideFlow Royal`, `Executive Navy`, `Studio Teal`).
- **Phase 3 — Async Review Feedback Packs:** Per-slide reviewer comments with `Open`/`Resolved` status tracking, live open-note counts in the filmstrip & analytics bar, and **`.review.json` export/import** for free collaboration with zero server fees.
- **Video Creator & Export Suite:** Animated preview with 6 transitions, **Fullscreen Presenter Mode** (notes, timer & automatic audio cues), and watermark-free client-side exports: **MP4 Video (Beta)**, **WebM Video (Beta)**, **Subtitles (`.srt`)**, aspect-aware **PNG slide frame**, **Markdown Narration Script (`.md`)**, **Review Pack (`.review.json`)**, and **JSON project backup**.
- **AI Slide Generator (Local Outline Engine):** 4 quick presets, 5 professional tones, and auto-generated speaker notes. Isolated in `js/services/generator.js` for plugging in a free-tier or self-hosted LLM API later.
- **Audio Studio:** 4 clean Web Audio ambient beds, 4 understated presentation cues, local audio preview, and `speechSynthesis` voiceover preview with voice picker, rate control, and full-deck narration preview.
- **9 Starter Templates:** Across `Business`, `Product`, `Education`, `Engineering` (including **Technical Architecture**), and `Creative`.

## Run Locally

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. (ES modules require serving over HTTP rather than opening `index.html` via `file://`.)

## Project Structure

```
index.html                 # Semantic HTML shell
css/                       # tokens.css, base.css (keyframes/Ken Burns/captions), landing.css, workspace.css (multi-track, Brand Kits, reviews)
js/
  app.js                   # Bootstrapper, hash routing & Command Palette
  state/store.js           # Reactive store, localStorage (projects, Brand Kits, metrics, reviews) & undo/redo
  data/                    # templates.js (9 decks), roadmap.js (100% Free Forever & Phase 1/3/2 status)
  services/                # studio.js, generator.js, audio.js, exporter.js (MP4/WebM/SRT/PNG/MD/Review/BrandKit/JSON)
  components/              # navbar, landing, slideRenderer, modals & workspace
  utils/                   # icons.js & helpers.js
```
