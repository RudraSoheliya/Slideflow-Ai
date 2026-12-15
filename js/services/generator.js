/**
 * SlideFlow AI — Local Rule-Based Slide Outline Generator
 *
 * Runs locally in the browser using keyword-aware layout & visual selection.
 * Swap `generateSlidesLocally()` with an async LLM API adapter when moving
 * to a cloud backend without changing the workspace UI contract.
 */

import { uid } from '../utils/helpers.js';

export const OUTLINE_PRESETS = [
  {
    label: 'SaaS Product Launch',
    tone: 'pitch',
    topic: 'Introducing a Focused Project Workspace',
    notes: 'Manual planning creates tool sprawl\nUnified task timelines and updates\nFast onboarding for small teams\nMeasurable adoption targets for Q1',
  },
  {
    label: 'Quarterly Business Review',
    tone: 'executive',
    topic: 'Q4 Performance & Next Quarter Priorities',
    notes: 'Key milestones shipped this quarter\nCustomer feedback and retention insights\nOperational bottlenecks to resolve\nFocused goals for Q1',
  },
  {
    label: 'Technical Overview',
    tone: 'technical',
    topic: 'Modular Frontend Architecture Guide',
    notes: 'Clear separation of state and UI components\nReusable rendering layer across previews\nAdapter pattern for future backend APIs\nZero-build local performance benefits',
  },
  {
    label: 'Course Module',
    tone: 'educational',
    topic: 'Fundamentals of Clear Visual Presentations',
    notes: 'Lead with one core message per slide\nUse hierarchy and whitespace intentionally\nMatch pacing to spoken narration\nSummarize key actions at the end',
  },
];

function cleanTopicTitle(topic) {
  const t = (topic || '').trim().replace(/\s+/g, ' ');
  if (!t) return 'Untitled Presentation';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function parseUserLines(notes) {
  if (!notes || !notes.trim()) return [];
  return notes
    .split(/\n+/)
    .map((line) => line.replace(/^[\-\*•\d\.\)\s]+/, '').trim())
    .filter((line) => line.length > 2)
    .slice(0, 12);
}

function pickVisualForText(text) {
  const s = (text || '').toLowerCase();
  if (/growth|sale|revenue|metric|kpi|chart|scale|stat|q1|q2|q3|q4|retention|adoption/.test(s)) return 'chart';
  if (/audio|music|voice|sound|narration|podcast/.test(s)) return 'wave';
  if (/work|flow|process|step|build|code|api|system|architecture|adapter|module/.test(s)) return 'nodes';
  if (/idea|strategy|creative|insight|brand|focus|design/.test(s)) return 'spark';
  return 'slides';
}

const TONE_COPY = {
  executive: {
    introLabel: 'Executive Brief',
    introSub: (topic) => `A concise decision-ready overview summarizing the context, priorities, and next actions for ${topic}.`,
    closingTitle: 'Decisions & Next Steps',
    closingSub: 'Confirm owners, milestones, and follow-up review dates before closing the session.',
    tag: 'KEY INSIGHT',
  },
  educational: {
    introLabel: 'Learning Module',
    introSub: (topic) => `A structured visual walkthrough designed to explain ${topic} clearly step by step.`,
    closingTitle: 'Key Takeaways',
    closingSub: 'Review each core principle and apply it directly to your next project.',
    tag: '',
  },
  pitch: {
    introLabel: 'Product Pitch',
    introSub: (topic) => `A focused narrative presenting the problem, approach, and measurable roadmap behind ${topic}.`,
    closingTitle: 'Roadmap & Call to Action',
    closingSub: 'Replace placeholder targets with verified milestones and contact information.',
    tag: 'NEW RELEASE',
  },
  sales: {
    introLabel: 'Sales Walkthrough',
    introSub: (topic) => `Highlight core customer outcomes, differentiators, and onboarding steps for ${topic}.`,
    closingTitle: 'Recommended Next Step',
    closingSub: 'Schedule a tailored walkthrough or share this standalone HTML deck with stakeholders.',
    tag: 'ACTION ITEM',
  },
  technical: {
    introLabel: 'Technical Overview',
    introSub: (topic) => `System structure, modular interfaces, and key engineering trade-offs behind ${topic}.`,
    closingTitle: 'Implementation Summary',
    closingSub: 'Document open architectural questions and phase rollout checkpoints.',
    tag: 'MILESTONE',
  },
};

export function generateSlidesLocally({
  topic,
  notes = '',
  tone = 'executive',
  slideCount = 5,
  theme = 'royal',
  transition = 'fade',
}) {
  const title = cleanTopicTitle(topic);
  const lines = parseUserLines(notes);
  const copy = TONE_COPY[tone] || TONE_COPY.executive;
  const count = Math.max(3, Math.min(8, Number(slideCount) || 5));

  const slides = [];

  slides.push({
    id: uid('slide'),
    layout: 'hero',
    kicker: copy.introLabel,
    title,
    subtitle: copy.introSub(title),
    bullets: [],
    visual: pickVisualForText(title),
    imageUrl: '',
    sticker: copy.tag,
    notes: `Open with a brief overview of ${title}. State the core objective clearly before advancing to the next slide.`,
    stats: [],
    colLeftTitle: '',
    colLeftBody: '',
    colRightTitle: '',
    colRightBody: '',
    align: 'left',
    duration: 4,
  });

  const middleCount = count - 2;
  const defaults = [
    {
      kicker: 'Context',
      title: `Why ${title} Matters`,
      subtitle: 'Frame the core problem, stakeholder impact, and intended outcome.',
      bullets: ['Define the primary objective', 'Identify audience needs and friction', 'Establish clear scope boundaries'],
      visual: pickVisualForText(title),
      sticker: '',
    },
    {
      kicker: 'Core Pillars',
      title: 'Strategic Approach',
      subtitle: 'Organize the main solution pillars into concise, scannable beats.',
      bullets: ['Prioritize clarity over density', 'Align visual hierarchy to key points', 'Support claims with concrete examples'],
      visual: 'nodes',
      sticker: '',
    },
    {
      kicker: 'Comparison',
      title: 'Current State vs. Target State',
      layout: 'two-col',
      subtitle: 'Contrast existing constraints with the proposed improvement.',
      colLeftTitle: 'Current Baseline',
      colLeftBody: 'Outline manual steps, inconsistencies, or performance gaps today.',
      colRightTitle: 'Target Outcome',
      colRightBody: 'Summarize faster delivery, better clarity, or measurable efficiency gains.',
      visual: 'none',
    },
    {
      kicker: 'Metrics',
      title: 'Key Focus Indicators',
      layout: 'stats',
      subtitle: 'Placeholder indicators — replace with verified figures prior to publishing.',
      stats: [
        { value: 'KPI 1', label: 'Primary outcome' },
        { value: 'KPI 2', label: 'Quality target' },
        { value: 'KPI 3', label: 'Delivery cadence' },
      ],
      visual: 'none',
    },
    {
      kicker: 'Execution',
      title: 'Phased Delivery Plan',
      subtitle: 'Structure rollout milestones so teams can validate progress incrementally.',
      bullets: ['Validate core workflow with a lean draft', 'Gather structured feedback', 'Expand capabilities in planned phases'],
      visual: 'chart',
    },
    {
      kicker: 'Perspective',
      title: `“Effective communication turns complex ideas around ${title} into clear decisions.”`,
      layout: 'quote',
      subtitle: '— Insert verified stakeholder quote or principle',
      visual: 'none',
    },
  ];

  for (let i = 0; i < middleCount; i += 1) {
    if (lines.length > 0) {
      const chunkSize = Math.max(1, Math.ceil(lines.length / middleCount));
      const chunk = lines.slice(i * chunkSize, (i + 1) * chunkSize);
      if (chunk.length > 0) {
        const heading = chunk[0].length > 52 ? `${chunk[0].slice(0, 49)}…` : chunk[0];
        const bullets = chunk.length > 1
          ? chunk.slice(1)
          : ['Add a concrete supporting metric or example', 'Clarify the key takeaway for your audience'];
        slides.push({
          id: uid('slide'),
          layout: i % 2 === 0 ? 'split' : 'bullets',
          kicker: `Section 0${i + 1}`,
          title: heading,
          subtitle: chunk.length > 1 ? `Core details drawn from your notes on ${title}.` : chunk[0],
          bullets,
          visual: pickVisualForText(chunk.join(' ')),
          imageUrl: '',
          sticker: '',
          notes: `Cover: ${chunk.join('. ')}. Keep narration crisp and allow a short pause before switching frames.`,
          stats: [],
          colLeftTitle: '',
          colLeftBody: '',
          colRightTitle: '',
          colRightBody: '',
          align: 'left',
          duration: 4,
        });
        continue;
      }
    }

    const d = defaults[i % defaults.length];
    slides.push({
      id: uid('slide'),
      layout: d.layout || (i % 2 === 0 ? 'split' : 'bullets'),
      kicker: d.kicker,
      title: d.title,
      subtitle: d.subtitle,
      bullets: d.bullets ? [...d.bullets] : [],
      visual: d.visual || 'none',
      imageUrl: '',
      sticker: d.sticker || '',
      notes: `Walk through “${d.title}” with one supporting example or metric.`,
      stats: d.stats ? d.stats.map((st) => ({ ...st })) : [],
      colLeftTitle: d.colLeftTitle || '',
      colLeftBody: d.colLeftBody || '',
      colRightTitle: d.colRightTitle || '',
      colRightBody: d.colRightBody || '',
      align: d.layout === 'center' || d.layout === 'stats' || d.layout === 'quote' ? 'center' : 'left',
      duration: 4,
    });
  }

  slides.push({
    id: uid('slide'),
    layout: 'center',
    kicker: 'Summary',
    title: copy.closingTitle,
    subtitle: copy.closingSub,
    bullets: [],
    visual: 'none',
    imageUrl: '',
    sticker: 'ACTION ITEM',
    notes: 'Summarize the main decision or next step and invite questions.',
    stats: [],
    colLeftTitle: '',
    colLeftBody: '',
    colRightTitle: '',
    colRightBody: '',
    align: 'center',
    duration: 4,
  });

  return {
    title,
    theme,
    transition,
    font: 'sans',
    bgStyle: 'orb',
    aspectRatio: '16:9',
    defaultDuration: 4,
    slides,
  };
}
