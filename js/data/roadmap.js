/**
 * SlideFlow AI — Content Data & Honest Capability Status
 * 100% free forever — zero premium tiers, zero paywalls, zero subscriptions.
 */

export const WORKSPACE_CARDS = [
  {
    id: 'generator',
    title: 'AI Generator',
    icon: 'sparkles',
    status: 'beta',
    statusLabel: 'Free Local Builder',
    description: 'Generate structured multi-slide outlines from a topic or raw text notes using our local rule-based builder. Ready for free-tier or BYO-key LLM APIs later.',
    actionLabel: 'Open Generator',
  },
  {
    id: 'editor',
    title: 'Slide Editor',
    icon: 'edit',
    status: 'live',
    statusLabel: 'Keyframes + Review',
    description: 'Edit layouts, themes, typography, animation keyframes, Ken Burns camera motion, captions, and slide review comments with undo/redo and auto-save.',
    actionLabel: 'Open Editor',
  },
  {
    id: 'video',
    title: 'Video Creator',
    icon: 'video',
    status: 'live',
    statusLabel: 'Multi-Track + MP4',
    description: 'Multi-track timeline with video clips, audio cues, and burned-in captions. Export genuine MP4 or WebM video, .srt subtitles, PNG frames, and scripts.',
    actionLabel: 'Preview Video',
  },
  {
    id: 'brands',
    title: 'Brand Kits',
    icon: 'palette',
    status: 'live',
    statusLabel: 'Reusable Presets',
    description: 'Create, apply, export, and share reusable brand palettes, typography, textures, and footer labels across every deck with zero fees.',
    actionLabel: 'Manage Brand Kits',
  },
  {
    id: 'audio',
    title: 'Audio Studio',
    icon: 'music',
    status: 'beta',
    statusLabel: 'Ambient + Cues + TTS',
    description: 'Preview ambient background music beds, per-slide transition cues, local audio uploads, and speech-synthesis narration scripts with runtime estimates.',
    actionLabel: 'Open Audio Studio',
  },
  {
    id: 'projects',
    title: 'My Projects',
    icon: 'folder',
    status: 'live',
    statusLabel: 'Analytics + Reviews',
    description: 'Manage local decks, check readiness analytics, import/export JSON backups, and exchange review feedback files (.review.json) freely.',
    actionLabel: 'View Projects',
  },
];

export const MAIN_FEATURES = [
  {
    icon: 'sparkles',
    title: 'AI-powered slide generation',
    description: 'Local rule-based prompt-to-slides builder works completely free. Plug in a free-tier LLM API adapter anytime without UI rework.',
    status: 'beta',
    statusLabel: 'Local Beta',
  },
  {
    icon: 'zap',
    title: 'Animation keyframes & camera motion',
    description: 'Per-slide entrance choreography (Stagger, Kinetic Title, Cascade, Scale Focus), motion speeds, and Ken Burns drift rendered into video exports.',
    status: 'live',
    statusLabel: 'Phase 3 Live',
  },
  {
    icon: 'layers',
    title: 'Multi-track timeline editor',
    description: 'Proportional slide durations, per-slide audio cue triggers, and timed caption tracks right inside the Video Creator.',
    status: 'live',
    statusLabel: 'Phase 3 Live',
  },
  {
    icon: 'palette',
    title: 'Reusable Brand Kits',
    description: 'Save custom color themes, typography, textures, and deck footers. Apply in one click or share Brand Kit JSON files freely.',
    status: 'live',
    statusLabel: 'Phase 3 Live',
  },
  {
    icon: 'fileText',
    title: 'Captions & .SRT subtitles',
    description: 'Burn readable captions into MP4/WebM exports and download standard timestamped .srt subtitle files for any video platform.',
    status: 'live',
    statusLabel: 'Phase 3 Live',
  },
  {
    icon: 'edit',
    title: 'Review notes & feedback packs',
    description: 'Leave per-slide reviewer comments, mark items resolved, and export/import .review.json packs for free async collaboration.',
    status: 'live',
    statusLabel: 'Phase 3 Live',
  },
  {
    icon: 'music',
    title: 'Background music & voiceovers',
    description: 'Royalty-free Web Audio ambient beds, subtle studio cues synced to slides, local audio uploads, and browser speech synthesis previews.',
    status: 'beta',
    statusLabel: 'Preview',
  },
  {
    icon: 'film',
    title: 'MP4 & WebM video export',
    description: 'Record genuine MP4 (H.264/MP4) & WebM videos directly in the browser with transitions, camera drift, ambient audio, and captions.',
    status: 'beta',
    statusLabel: 'MP4 & WebM Beta',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Is SlideFlow AI completely free forever?',
    a: 'Yes. There are no premium plans, subscriptions, watermarks, or locked features. Every tool—Slide Editor, Slide Sorter, Keyframe Motion, Multi-Track Timeline, Brand Kits, Review Comments, and MP4/WebM/.SRT exports—is free to use directly in your browser.',
  },
  {
    q: 'Can I export a real MP4 video with audio and captions?',
    a: 'Yes. Supported browsers (Chrome, Edge, Safari) record a genuine MP4 video (16:9, 1:1, or 9:16) with transitions, subtle Ken Burns motion, optional ambient music, and burned-in captions. WebM and .srt subtitle exports are also included.',
  },
  {
    q: 'How do Brand Kits and free collaboration work without a server?',
    a: 'Brand Kits and per-slide review comments are stored privately in localStorage and can be exported/imported as lightweight JSON files (.brandkit.json and .review.json) so teams can share styles and feedback freely via email, chat, or GitHub.',
  },
  {
    q: 'What export formats are supported today?',
    a: 'You can export MP4 video (Beta), WebM video (Beta), .SRT subtitle captions, aspect-aware PNG slide frames, Markdown narration scripts (.md), Review Feedback packs (.review.json), Brand Kits (.brandkit.json), and full JSON project backups.',
  },
  {
    q: 'How does the AI Slide Generator work without paid APIs?',
    a: 'It uses a deterministic local outline builder isolated inside js/services/generator.js. When you are ready, you can connect a free-tier or self-hosted LLM API adapter without changing any UI code.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Enter a topic or pick a template',
    description: 'Type a topic, paste notes, or start from one of nine structured templates across Business, Product, Education, Engineering, and Creative.',
  },
  {
    step: '02',
    title: 'Apply your Brand Kit & generate slides',
    description: 'Build an outline locally and apply saved colors, typography, textures, and footer branding in a single click.',
  },
  {
    step: '03',
    title: 'Choreograph motion, audio cues & captions',
    description: 'Set per-slide keyframe animations, camera drift, multi-track clip durations, audio cues, subtitles, and async review comments.',
  },
  {
    step: '04',
    title: 'Export MP4, WebM, .SRT & scripts free',
    description: 'Preview live, present fullscreen with speaker notes, and export watermark-free videos, subtitles, PNG frames, and JSON backups.',
  },
];

export const FREE_FOREVER_HIGHLIGHTS = [
  'All 7 layouts, 6 themes, custom accents, 4 fonts & 4 textures',
  '9 editable starter templates + Slide Sorter Grid & Command Palette',
  'Phase 3 Animation Keyframes, motion speeds & Ken Burns camera drift',
  'Multi-track Video Timeline with audio cues & timed caption track',
  'Reusable Brand Kits (create, apply, export & share JSON freely)',
  'Per-slide Review Notes with Open/Resolved tracking & .review.json packs',
  'Watermark-free MP4, WebM, .SRT subtitles, PNG, Markdown & JSON exports',
  'Zero sign-up, zero subscriptions, zero hidden paywalls — always free',
];

export const ROADMAP_PHASES = [
  {
    badge: 'badge-live',
    label: 'Phase 1 · Complete (₹0)',
    title: 'Core Studio & Video Exports',
    text: 'Responsive landing page, Slide Editor, Slide Sorter, Command Palette, 9 templates, local outline generator, ambient audio + cues, Presenter Mode, localStorage CRUD, and MP4/WebM/PNG/Markdown/JSON exports.',
  },
  {
    badge: 'badge-live',
    label: 'Phase 3 · Active Locally (₹0)',
    title: 'Motion Keyframes, Multi-Track, Brand Kits & Reviews',
    text: 'Per-slide entrance keyframes & Ken Burns motion, 3-track timeline (Video / Audio Cues / Captions), burned-in & .SRT subtitles, shareable Brand Kits, and offline async Review Feedback packs — all 100% free in the browser.',
  },
  {
    badge: 'badge-planned',
    label: 'Phase 2 · Optional Open Extensions',
    title: 'Bring-Your-Own Free Cloud Adapters',
    text: 'Optional self-hosted or free-tier integrations: plug-in LLM API scripts, server-side FFmpeg 1080p renders for older browsers, and optional GitHub/cloud backup sync — keeping SlideFlow AI free forever.',
  },
];
