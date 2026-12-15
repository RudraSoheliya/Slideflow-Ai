/**
 * SlideFlow AI — Content Data & Honest Capability Status
 * Clearly distinguishes working client-side features from planned server/AI roadmap items.
 */

export const WORKSPACE_CARDS = [
  {
    id: 'generator',
    title: 'AI Generator',
    icon: 'sparkles',
    status: 'beta',
    statusLabel: 'Local Builder · LLM Planned',
    description: 'Generate structured multi-slide outlines from a topic or raw text notes using our local rule-based builder. External AI API integration is planned for Phase 2.',
    actionLabel: 'Open Generator',
  },
  {
    id: 'editor',
    title: 'Slide Editor',
    icon: 'edit',
    status: 'live',
    statusLabel: 'Working Now',
    description: 'Manually edit headings, body text, bullet points, layouts, themes, alignment, and local uploaded images with undo/redo and auto-save.',
    actionLabel: 'Open Editor',
  },
  {
    id: 'video',
    title: 'Video Creator',
    icon: 'video',
    status: 'beta',
    statusLabel: 'Preview + Frame Export',
    description: 'Play slides with smooth transitions, duration controls, and a timeline strip. Export PNG frames or standalone HTML now; cloud MP4 rendering is planned.',
    actionLabel: 'Preview Video',
  },
  {
    id: 'templates',
    title: 'Templates',
    icon: 'layout',
    status: 'live',
    statusLabel: 'Working Now',
    description: 'Browse six professionally designed, responsive presentation templates across Business, Product, Education, and Creative categories.',
    actionLabel: 'Browse Templates',
  },
  {
    id: 'audio',
    title: 'Audio Studio',
    icon: 'music',
    status: 'beta',
    statusLabel: 'Browser Preview Only',
    description: 'Preview gentle built-in ambient music loops, load local audio files, and test browser text-to-speech narration. Studio AI voices & mixed export are planned.',
    actionLabel: 'Open Audio Studio',
  },
  {
    id: 'projects',
    title: 'My Projects',
    icon: 'folder',
    status: 'live',
    statusLabel: 'Local Storage',
    description: 'Create, open, rename, duplicate, delete, and export/import your projects as JSON files saved privately in your browser.',
    actionLabel: 'View Projects',
  },
];

export const MAIN_FEATURES = [
  {
    icon: 'sparkles',
    title: 'AI-powered slide generation',
    description: 'Local rule-based prompt-to-slides builder works today at ₹0. Connect an LLM API adapter later with zero UI rework.',
    status: 'beta',
    statusLabel: 'Local Beta',
  },
  {
    icon: 'edit',
    title: 'Fully editable slides',
    description: 'Tweak every heading, subtitle, bullet, metric, quote, and column directly with instant live preview and undo/redo.',
    status: 'live',
    statusLabel: 'Live',
  },
  {
    icon: 'palette',
    title: 'Customisable themes and layouts',
    description: 'Switch between 7 structured slide layouts and 6 balanced colour themes built on clean typography and contrast.',
    status: 'live',
    statusLabel: 'Live',
  },
  {
    icon: 'image',
    title: 'Text and image editing',
    description: 'Pick crisp built-in vector visuals or upload local PNG/JPG images directly into split-visual slide frames.',
    status: 'live',
    statusLabel: 'Live',
  },
  {
    icon: 'layers',
    title: 'Slide transitions and animations',
    description: 'Choose Fade, Slide, or Zoom transitions with adjustable per-slide timing across the entire presentation.',
    status: 'live',
    statusLabel: 'Live',
  },
  {
    icon: 'music',
    title: 'Background music and voiceovers',
    description: 'Test royalty-free Web Audio ambient chords, local audio files, and browser speech synthesis previews.',
    status: 'beta',
    statusLabel: 'Preview',
  },
  {
    icon: 'eye',
    title: 'Video preview',
    description: 'Interactive playback stage with play/pause, slide scrubber, progress indicator, and keyboard arrow controls.',
    status: 'live',
    statusLabel: 'Live',
  },
  {
    icon: 'film',
    title: 'Video export',
    description: 'Export crisp 1280×720 PNG slide frames, standalone HTML slideshows, and JSON projects today. MP4 cloud export is planned.',
    status: 'planned',
    statusLabel: 'MP4 Planned',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Enter a topic or upload your content',
    description: 'Type a presentation topic, paste structured notes, or start cleanly from one of our six starter templates.',
  },
  {
    step: '02',
    title: 'Let AI generate your slides',
    description: 'Generate a ready-to-edit deck outline in seconds using our local builder (LLM upgrades planned in Phase 2).',
  },
  {
    step: '03',
    title: 'Customise and animate your presentation',
    description: 'Fine-tune text, visuals, layouts, themes, transitions, and optional audio previews in the workspace.',
  },
  {
    step: '04',
    title: 'Preview and export your video',
    description: 'Play through your animated sequence, adjust pacing, and export frames, HTML decks, or JSON backups.',
  },
];

export const PRICING_PLANS = [
  {
    name: 'Early Access (Local)',
    price: '₹0',
    period: 'forever · active today',
    badge: 'Available Now',
    badgeClass: 'badge-live',
    featured: true,
    description: 'Full browser-based workspace with no sign-up, no watermarks, and zero hosting cost.',
    features: [
      'Manual Slide Editor with 7 layouts & 6 themes',
      'Local rule-based prompt-to-slide outline builder',
      '6 editable starter templates',
      'Animated video preview player & Audio preview',
      'Unlimited local projects (browser storage)',
      'PNG frame, HTML slideshow & JSON export',
    ],
    ctaLabel: 'Start Creating Free',
    ctaAction: 'open-workspace',
  },
  {
    name: 'Creator (Planned)',
    price: 'TBD',
    period: 'coming later · not billing',
    badge: 'Planned · Phase 2',
    badgeClass: 'badge-planned',
    featured: false,
    description: 'Optional cloud upgrade once AI APIs and server-side video rendering are ready.',
    features: [
      'LLM-powered smart slide & script generation',
      'Studio-quality AI voiceover narration',
      'Server-rendered 1080p MP4 video export',
      'Cloud project sync & account login',
      'Expanded royalty-free music library',
    ],
    ctaLabel: 'View Roadmap',
    ctaAction: 'open-roadmap',
  },
  {
    name: 'Team (Planned)',
    price: 'TBD',
    period: 'coming later · not billing',
    badge: 'Planned · Phase 3',
    badgeClass: 'badge-planned',
    featured: false,
    description: 'Designed for educators, agencies, and product teams collaborating on decks.',
    features: [
      'Shared brand kits & custom fonts',
      'Real-time commenting & review links',
      'Shared template libraries',
      '4K batch video exports',
      'Role-based workspace permissions',
    ],
    ctaLabel: 'View Roadmap',
    ctaAction: 'open-roadmap',
  },
];

export const ROADMAP_PHASES = [
  {
    badge: 'badge-live',
    label: 'Phase 1 · Built Today (₹0)',
    title: 'Modular Frontend & Local Studio',
    text: 'Responsive landing page, interactive slide editor, 6 templates, local rule-based generator, animated preview player, Web Audio/TTS preview, localStorage project CRUD, and PNG/HTML/JSON export.',
  },
  {
    badge: 'badge-beta',
    label: 'Phase 2 · Next Milestone',
    title: 'AI API & Cloud Rendering',
    text: 'Plug-in adapter for free-tier/low-cost LLM APIs to turn prompts into richer scripts, user accounts & cloud sync, real voiceover audio generation, and FFmpeg-backed MP4 export.',
  },
  {
    badge: 'badge-planned',
    label: 'Phase 3 · Long-Term Vision',
    title: 'Full Collaborative Video Platform',
    text: 'Advanced animation keyframes, multi-track audio timeline editor, team brand kits, and shareable video review links.',
  },
];
