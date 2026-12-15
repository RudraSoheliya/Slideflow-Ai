/**
 * SlideFlow AI — Themes, Layouts, SVG Graphic Presets & Starter Templates
 * All visual assets are inline SVG (₹0 budget, crisp at any resolution, zero network requests).
 */

export const THEMES = {
  royal: {
    id: 'royal',
    name: 'Royal Blue',
    bg: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)',
    bgFlat: '#EFF6FF',
    bgFlat2: '#FFFFFF',
    heading: '#1E293B',
    body: '#475569',
    accent: '#2563EB',
    swatch: '#2563EB',
    dark: false,
  },
  ice: {
    id: 'ice',
    name: 'Crisp White',
    bg: '#FFFFFF',
    bgFlat: '#FFFFFF',
    bgFlat2: '#F8FAFC',
    heading: '#374151',
    body: '#6B7280',
    accent: '#2563EB',
    swatch: '#DBEAFE',
    dark: false,
  },
  midnight: {
    id: 'midnight',
    name: 'Deep Navy',
    bg: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)',
    bgFlat: '#0F172A',
    bgFlat2: '#1E3A8A',
    heading: '#FFFFFF',
    body: '#CBD5E1',
    accent: '#60A5FA',
    swatch: '#1E3A8A',
    dark: true,
  },
  ocean: {
    id: 'ocean',
    name: 'Soft Sky',
    bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
    bgFlat: '#EFF6FF',
    bgFlat2: '#DBEAFE',
    heading: '#1E3A8A',
    body: '#334155',
    accent: '#1D4ED8',
    swatch: '#93C5FD',
    dark: false,
  },
  slate: {
    id: 'slate',
    name: 'Warm Slate',
    bg: 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)',
    bgFlat: '#F8FAFC',
    bgFlat2: '#E2E8F0',
    heading: '#1F2937',
    body: '#4B5563',
    accent: '#0F172A',
    swatch: '#475569',
    dark: false,
  },
  emerald: {
    id: 'emerald',
    name: 'Fresh Teal',
    bg: 'linear-gradient(135deg, #F0FDF4 0%, #EFF6FF 100%)',
    bgFlat: '#F0FDF4',
    bgFlat2: '#EFF6FF',
    heading: '#1F2937',
    body: '#475569',
    accent: '#0D9488',
    swatch: '#0D9488',
    dark: false,
  },
};

export const LAYOUTS = [
  { id: 'hero', label: 'Title Hero' },
  { id: 'center', label: 'Centered' },
  { id: 'split', label: 'Split Visual' },
  { id: 'bullets', label: 'Key Points' },
  { id: 'stats', label: '3 Metrics' },
  { id: 'two-col', label: 'Two Columns' },
  { id: 'quote', label: 'Quote Callout' },
];

export const VISUAL_PRESETS = {
  none: { id: 'none', label: 'None', svg: '' },
  chart: {
    id: 'chart',
    label: 'Growth',
    svg: `<svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="210" fill="#EFF6FF"/>
      <path d="M36 168H244" stroke="#BFDBFE" stroke-width="2"/>
      <path d="M36 128H244" stroke="#DBEAFE" stroke-width="1" stroke-dasharray="4 4"/>
      <path d="M36 88H244" stroke="#DBEAFE" stroke-width="1" stroke-dasharray="4 4"/>
      <rect x="52" y="122" width="28" height="46" rx="6" fill="#93C5FD"/>
      <rect x="96" y="96" width="28" height="72" rx="6" fill="#60A5FA"/>
      <rect x="140" y="76" width="28" height="92" rx="6" fill="#3B82F6"/>
      <rect x="184" y="44" width="28" height="124" rx="6" fill="#2563EB"/>
      <path d="M62 110L110 82L154 64L198 32" stroke="#1E40AF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="198" cy="32" r="5" fill="#FFFFFF" stroke="#1E40AF" stroke-width="2.5"/>
    </svg>`,
  },
  nodes: {
    id: 'nodes',
    label: 'Workflow',
    svg: `<svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="210" fill="#EFF6FF"/>
      <path d="M84 105H196M140 52V158" stroke="#93C5FD" stroke-width="2.5" stroke-dasharray="5 5"/>
      <rect x="108" y="76" width="64" height="58" rx="14" fill="#2563EB"/>
      <path d="M133 95L151 105L133 115V95Z" fill="#FFFFFF"/>
      <circle cx="62" cy="105" r="22" fill="#FFFFFF" stroke="#60A5FA" stroke-width="2.5"/>
      <circle cx="218" cy="105" r="22" fill="#FFFFFF" stroke="#60A5FA" stroke-width="2.5"/>
      <circle cx="140" cy="40" r="18" fill="#DBEAFE" stroke="#2563EB" stroke-width="2"/>
      <circle cx="140" cy="170" r="18" fill="#DBEAFE" stroke="#2563EB" stroke-width="2"/>
    </svg>`,
  },
  slides: {
    id: 'slides',
    label: 'Deck',
    svg: `<svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="210" fill="#EFF6FF"/>
      <rect x="44" y="42" width="150" height="102" rx="10" fill="#BFDBFE"/>
      <rect x="64" y="58" width="150" height="102" rx="10" fill="#60A5FA"/>
      <rect x="86" y="74" width="150" height="102" rx="10" fill="#FFFFFF" stroke="#DBEAFE" stroke-width="2"/>
      <rect x="104" y="94" width="62" height="10" rx="5" fill="#2563EB"/>
      <rect x="104" y="114" width="106" height="7" rx="3.5" fill="#CBD5E1"/>
      <rect x="104" y="128" width="88" height="7" rx="3.5" fill="#CBD5E1"/>
      <rect x="104" y="146" width="44" height="14" rx="7" fill="#DBEAFE"/>
    </svg>`,
  },
  wave: {
    id: 'wave',
    label: 'Audio',
    svg: `<svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="210" fill="#EFF6FF"/>
      <rect x="46" y="88" width="12" height="34" rx="6" fill="#93C5FD"/>
      <rect x="68" y="68" width="12" height="74" rx="6" fill="#60A5FA"/>
      <rect x="90" y="52" width="12" height="106" rx="6" fill="#2563EB"/>
      <rect x="112" y="76" width="12" height="58" rx="6" fill="#3B82F6"/>
      <rect x="134" y="40" width="12" height="130" rx="6" fill="#1D4ED8"/>
      <rect x="156" y="64" width="12" height="82" rx="6" fill="#2563EB"/>
      <rect x="178" y="80" width="12" height="50" rx="6" fill="#60A5FA"/>
      <rect x="200" y="58" width="12" height="94" rx="6" fill="#3B82F6"/>
      <rect x="222" y="86" width="12" height="38" rx="6" fill="#93C5FD"/>
    </svg>`,
  },
  spark: {
    id: 'spark',
    label: 'Ideas',
    svg: `<svg viewBox="0 0 280 210" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="280" height="210" fill="#EFF6FF"/>
      <circle cx="140" cy="105" r="56" fill="#DBEAFE"/>
      <circle cx="140" cy="105" r="38" fill="#BFDBFE"/>
      <path d="M140 60L151 94L185 105L151 116L140 150L129 116L95 105L129 94L140 60Z" fill="#2563EB"/>
      <circle cx="204" cy="56" r="8" fill="#60A5FA"/>
      <circle cx="76" cy="148" r="10" fill="#93C5FD"/>
    </svg>`,
  },
};

export const TEMPLATE_CATEGORIES = ['All', 'Business', 'Product', 'Education', 'Creative'];

export const TEMPLATES = [
  {
    id: 'tpl-startup-pitch',
    title: 'Startup Pitch Deck',
    category: 'Business',
    description: 'Clean investor-ready deck covering problem, solution, traction, and roadmap.',
    theme: 'royal',
    transition: 'slide',
    duration: 4,
    slides: [
      {
        id: 's1',
        layout: 'hero',
        kicker: 'Seed Pitch · 2026',
        title: 'Turn Ideas Into Clear Product Stories',
        subtitle: 'A lightweight, browser-first workspace helping teams present faster without heavy video software.',
        bullets: [],
        visual: 'slides',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
      {
        id: 's2',
        layout: 'split',
        kicker: 'The Problem',
        title: 'Creating video decks still takes hours',
        subtitle: 'Most creators juggle slide tools, screen recorders, and complex editors just to publish a 2-minute update.',
        bullets: ['Static slides fail to hold attention', 'Video suites have steep learning curves', 'Brand consistency breaks across exports'],
        visual: 'nodes',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
      {
        id: 's3',
        layout: 'stats',
        kicker: 'Early Traction',
        title: 'Built for speed and clarity',
        subtitle: 'Replace placeholder figures with your real verified metrics before sharing.',
        bullets: [],
        visual: 'none',
        stats: [
          { value: '4×', label: 'Faster draft workflow' },
          { value: '₹0', label: 'Initial MVP stack cost' },
          { value: '100%', label: 'Editable slide control' },
        ],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
      {
        id: 's4',
        layout: 'two-col',
        kicker: 'Next Steps',
        title: 'Focused two-phase rollout',
        subtitle: 'Progress smoothly from local browser authoring to full cloud rendering.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: 'Phase 1 · Today',
        colLeftBody: 'Slide editor, starter templates, transitions, local preview player, and PNG/JSON export.',
        colRightTitle: 'Phase 2 · Planned',
        colRightBody: 'LLM script drafting, studio voiceovers, cloud storage sync, and server MP4 rendering.',
        align: 'left',
        duration: 4,
      },
    ],
  },
  {
    id: 'tpl-product-launch',
    title: 'Product Launch Video',
    category: 'Product',
    description: 'High-impact announcement sequence ideal for social demos and feature releases.',
    theme: 'midnight',
    transition: 'zoom',
    duration: 4,
    slides: [
      {
        id: 's1',
        layout: 'center',
        kicker: 'Now Introducing',
        title: 'SlideFlow Studio 1.0',
        subtitle: 'Design crisp slide sequences and turn them into animated video previews directly in your browser.',
        bullets: [],
        visual: 'spark',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
      {
        id: 's2',
        layout: 'bullets',
        kicker: 'What’s New',
        title: 'Crafted for beginners & pros',
        subtitle: 'Start quickly with structured outlines or fine-tune every slide layout manually.',
        bullets: ['Clean modular theme presets', 'Instant slide reorder & duplication', 'Live transition preview player'],
        visual: 'slides',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
      {
        id: 's3',
        layout: 'quote',
        kicker: 'Design Principle',
        title: '“Simple enough for your first video. Flexible enough for your fiftieth.”',
        subtitle: '— SlideFlow AI Product Philosophy',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
    ],
  },
  {
    id: 'tpl-course-lesson',
    title: 'Course Micro-Lesson',
    category: 'Education',
    description: 'Structured explainer slides designed for teachers, tutorials, and YouTube lessons.',
    theme: 'ice',
    transition: 'fade',
    duration: 5,
    slides: [
      {
        id: 's1',
        layout: 'split',
        kicker: 'Lesson 01 · Fundamentals',
        title: 'How Visual Storytelling Works',
        subtitle: 'Break complex concepts into concise visual beats so learners stay focused and remember key points.',
        bullets: ['One clear idea per slide', 'Short scannable phrases', 'Consistent visual hierarchy'],
        visual: 'spark',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 5,
      },
      {
        id: 's2',
        layout: 'two-col',
        kicker: 'Compare & Learn',
        title: 'Effective vs. Cluttered Slides',
        subtitle: 'Aim for breathing room and contrast across every frame.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: 'Do This',
        colLeftBody: 'Use 3 short bullets, generous whitespace, strong heading contrast, and one focal graphic.',
        colRightTitle: 'Avoid This',
        colRightBody: 'Long dense paragraphs, tiny unreadable labels, and competing colours on one canvas.',
        align: 'left',
        duration: 5,
      },
      {
        id: 's3',
        layout: 'center',
        kicker: 'Quick Recap',
        title: 'Draft. Simplify. Animate.',
        subtitle: 'Review your pacing in the Video Creator tab before sharing your lesson.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
    ],
  },
  {
    id: 'tpl-quarterly-report',
    title: 'Quarterly Update',
    category: 'Business',
    description: 'Crisp executive summary with KPI highlights, wins, and upcoming focus areas.',
    theme: 'ocean',
    transition: 'fade',
    duration: 4,
    slides: [
      {
        id: 's1',
        layout: 'hero',
        kicker: 'Business Review',
        title: 'Q4 Highlights & Priorities',
        subtitle: 'A clear overview of milestones achieved and goals set for the next quarter.',
        bullets: [],
        visual: 'chart',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
      {
        id: 's2',
        layout: 'stats',
        kicker: 'Snapshot (Sample Data)',
        title: 'Key metrics at a glance',
        subtitle: 'Update these template placeholders with your own quarterly numbers.',
        bullets: [],
        visual: 'none',
        stats: [
          { value: '12', label: 'Features shipped' },
          { value: '98%', label: 'Accessibility score target' },
          { value: '4 wks', label: 'Sprint cycle cadence' },
        ],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
      {
        id: 's3',
        layout: 'split',
        kicker: 'Looking Ahead',
        title: 'Focus for next quarter',
        subtitle: 'Align engineering, design, and creator feedback around three practical outcomes.',
        bullets: ['Ship guided slide layouts', 'Expand starter template library', 'Test local WebM/MP4 export paths'],
        visual: 'chart',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
    ],
  },
  {
    id: 'tpl-case-study',
    title: 'Creator Case Study',
    category: 'Creative',
    description: 'Tell the story behind a campaign or project with challenge, craft, and outcomes.',
    theme: 'emerald',
    transition: 'slide',
    duration: 4,
    slides: [
      {
        id: 's1',
        layout: 'split',
        kicker: 'Case Study',
        title: 'Reimagining Product Demos',
        subtitle: 'How a small creative team streamlined weekly walkthrough videos using reusable templates.',
        bullets: ['Consistent blue-and-white system', 'Clear chapter pacing', 'Reusable narration script'],
        visual: 'wave',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
      {
        id: 's2',
        layout: 'quote',
        kicker: 'Creator Takeaway',
        title: '“Having editable slides behind every video frame saves us hours during revisions.”',
        subtitle: '— Example Testimonial Slot',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
      {
        id: 's3',
        layout: 'center',
        kicker: 'Ready to Adapt',
        title: 'Drop in your own story',
        subtitle: 'Replace headings, upload your own images, and customize colours in the Slide Editor.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
    ],
  },
  {
    id: 'tpl-portfolio',
    title: 'Portfolio Showcase',
    category: 'Creative',
    description: 'Minimalist intro deck for designers, freelancers, and students showcasing work.',
    theme: 'slate',
    transition: 'zoom',
    duration: 4,
    slides: [
      {
        id: 's1',
        layout: 'center',
        kicker: 'Selected Work · 2026',
        title: 'Clean Design. Thoughtful Craft.',
        subtitle: 'A concise slide showcase introducing your background, strengths, and featured projects.',
        bullets: [],
        visual: 'slides',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'center',
        duration: 4,
      },
      {
        id: 's2',
        layout: 'two-col',
        kicker: 'Capabilities',
        title: 'What I focus on',
        subtitle: 'Customize both columns to reflect your core craft and tools.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: 'Visual Design',
        colLeftBody: 'Brand systems, clean presentation decks, UI layouts, and responsive typography.',
        colRightTitle: 'Storytelling',
        colRightBody: 'Clear messaging, pacing, product walkthrough scripts, and engaging slide flows.',
        align: 'left',
        duration: 4,
      },
      {
        id: 's3',
        layout: 'hero',
        kicker: 'Contact',
        title: 'Let’s Build Something Clear & Memorable',
        subtitle: 'Add your website link, email, or social handle here before exporting.',
        bullets: [],
        visual: 'none',
        stats: [],
        colLeftTitle: '',
        colLeftBody: '',
        colRightTitle: '',
        colRightBody: '',
        align: 'left',
        duration: 4,
      },
    ],
  },
];

export const HERO_DEMO_SLIDES = [
  {
    id: 'hero-1',
    layout: 'split',
    kicker: 'Product Overview',
    title: 'Turn Ideas Into Stunning Videos',
    subtitle: 'Generate structured slide outlines, refine every detail manually, and preview animated transitions in minutes.',
    bullets: ['Clean responsive themes', 'Editable text & layouts', 'Smooth slide playback'],
    visual: 'slides',
    duration: 4,
  },
  {
    id: 'hero-2',
    layout: 'stats',
    kicker: 'Built for Creators',
    title: 'Designed for Clarity & Speed',
    subtitle: 'Everything starts cleanly in your browser with zero setup cost.',
    bullets: [],
    stats: [
      { value: '6', label: 'Starter templates' },
      { value: '7', label: 'Slide layouts' },
      { value: '₹0', label: 'Local MVP budget' },
    ],
    duration: 4,
  },
  {
    id: 'hero-3',
    layout: 'center',
    kicker: 'Preview & Share',
    title: 'Ready to Present Every Frame',
    subtitle: 'Preview transitions in real time, add local narration previews, and export slides as PNG or JSON.',
    bullets: [],
    duration: 4,
  },
];
