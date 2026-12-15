/**
 * SlideFlow AI — Local Rule-Based Slide Outline Generator (₹0 Budget Adapter)
 *
 * IMPORTANT: This module runs 100% locally in the browser using deterministic
 * parsing and structured templates. It does NOT call a remote LLM API.
 * In Phase 2, swap `generateSlidesLocally()` with an async API adapter while
 * keeping the same input/output contract.
 */

import { uid } from '../utils/helpers.js';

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

const TONE_COPY = {
  professional: {
    introLabel: 'Executive Overview',
    introSub: (topic) => `A concise, structured presentation covering the core pillars and practical steps behind ${topic}.`,
    closingTitle: 'Summary & Next Steps',
    closingSub: 'Refine these draft points with your real data, examples, and visuals inside the Slide Editor.',
  },
  educational: {
    introLabel: 'Quick Lesson',
    introSub: (topic) => `An easy-to-follow breakdown designed to help beginners understand ${topic} clearly.`,
    closingTitle: 'Key Takeaways',
    closingSub: 'Review each slide and adjust pacing in the Video Creator before sharing with learners.',
  },
  pitch: {
    introLabel: 'Pitch Outline',
    introSub: (topic) => `A focused narrative highlighting the opportunity, solution, and roadmap for ${topic}.`,
    closingTitle: 'Call to Action',
    closingSub: 'Replace placeholder goals with verified milestones and contact details before presenting.',
  },
  friendly: {
    introLabel: 'Story Deck',
    introSub: (topic) => `A welcoming, engaging visual walkthrough exploring ${topic} step by step.`,
    closingTitle: 'Thanks for Watching',
    closingSub: 'Customize colors, add narration previews, and share your deck when ready.',
  },
};

export function generateSlidesLocally({
  topic,
  notes = '',
  tone = 'professional',
  slideCount = 5,
  theme = 'royal',
  transition = 'fade',
}) {
  const title = cleanTopicTitle(topic);
  const lines = parseUserLines(notes);
  const copy = TONE_COPY[tone] || TONE_COPY.professional;
  const count = Math.max(3, Math.min(8, Number(slideCount) || 5));

  const slides = [];

  // Slide 1: Hero Title
  slides.push({
    id: uid('slide'),
    layout: 'hero',
    kicker: copy.introLabel,
    title,
    subtitle: copy.introSub(title),
    bullets: [],
    visual: 'slides',
    imageUrl: '',
    stats: [],
    colLeftTitle: '',
    colLeftBody: '',
    colRightTitle: '',
    colRightBody: '',
    align: 'left',
    duration: 4,
  });

  // Middle slides constructed from user notes or structured placeholders
  const middleCount = count - 2;
  const defaults = [
    {
      kicker: 'Context',
      title: `Why ${title} Matters`,
      subtitle: 'Introduce the core challenge, goal, or audience need right up front.',
      bullets: ['Define the main objective', 'Highlight who benefits most', 'Keep framing crisp and specific'],
      visual: 'spark',
    },
    {
      kicker: 'Core Approach',
      title: 'Key Pillars & Ideas',
      subtitle: 'Group your main talking points into short, scannable visual beats.',
      bullets: ['Focus on one clear message per slide', 'Replace placeholders with real facts', 'Pair text with supporting graphics'],
      visual: 'nodes',
    },
    {
      kicker: 'Comparison',
      title: 'Current State vs. Opportunity',
      layout: 'two-col',
      subtitle: 'Contrast where things stand today with your proposed improvement.',
      colLeftTitle: 'Before',
      colLeftBody: 'Add current friction points, manual steps, or limitations here.',
      colRightTitle: 'After',
      colRightBody: 'Outline the clearer, faster, or more reliable outcome.',
      visual: 'none',
    },
    {
      kicker: 'Highlights',
      title: 'Measurable Focus Areas',
      layout: 'stats',
      subtitle: 'Placeholder metrics — replace with verified numbers before exporting.',
      stats: [
        { value: 'Goal 1', label: 'Primary outcome' },
        { value: 'Goal 2', label: 'Quality target' },
        { value: 'Goal 3', label: 'Timeline target' },
      ],
      visual: 'none',
    },
    {
      kicker: 'Workflow',
      title: 'Practical Implementation',
      subtitle: 'Break delivery into manageable milestones that teams can act on right away.',
      bullets: ['Start with a minimal prototype', 'Gather feedback early', 'Iterate based on real usage'],
      visual: 'chart',
    },
    {
      kicker: 'Perspective',
      title: `“Clarity beats complexity every time when explaining ${title}.”`,
      layout: 'quote',
      subtitle: '— Replace with an authentic quote or insight',
      visual: 'none',
    },
  ];

  for (let i = 0; i < middleCount; i += 1) {
    if (lines.length > 0) {
      // Distribute user's pasted notes cleanly across slides
      const chunkSize = Math.max(1, Math.ceil(lines.length / middleCount));
      const chunk = lines.slice(i * chunkSize, (i + 1) * chunkSize);
      if (chunk.length > 0) {
        const heading = chunk[0].length > 52 ? `${chunk[0].slice(0, 49)}…` : chunk[0];
        const bullets = chunk.length > 1 ? chunk.slice(1) : [
          'Expand this point with a concrete example',
          'Add supporting detail or visual evidence',
        ];
        slides.push({
          id: uid('slide'),
          layout: i % 2 === 0 ? 'split' : 'bullets',
          kicker: `Section 0${i + 1}`,
          title: heading,
          subtitle: chunk.length > 1 ? `Key details drawn from your notes on ${title}.` : chunk[0],
          bullets,
          visual: i % 3 === 0 ? 'chart' : i % 3 === 1 ? 'nodes' : 'spark',
          imageUrl: '',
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
      stats: d.stats ? d.stats.map((st) => ({ ...st })) : [],
      colLeftTitle: d.colLeftTitle || '',
      colLeftBody: d.colLeftBody || '',
      colRightTitle: d.colRightTitle || '',
      colRightBody: d.colRightBody || '',
      align: d.layout === 'center' || d.layout === 'stats' || d.layout === 'quote' ? 'center' : 'left',
      duration: 4,
    });
  }

  // Final Slide: Closing
  slides.push({
    id: uid('slide'),
    layout: 'center',
    kicker: 'Wrap Up',
    title: copy.closingTitle,
    subtitle: copy.closingSub,
    bullets: [],
    visual: 'none',
    imageUrl: '',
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
    defaultDuration: 4,
    slides,
  };
}
