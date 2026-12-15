/**
 * SlideFlow AI — Reactive State Store with localStorage Persistence & Undo/Redo
 * Designed so storage adapters can later swap localStorage for a cloud backend API.
 */

import { deepClone, uid } from '../utils/helpers.js';
import { TEMPLATES } from '../data/templates.js';
import { DEFAULT_BRAND_KITS } from '../services/studio.js';

const STORAGE_KEY = 'slideflow_ai_state_v1';
const PREFS_KEY = 'slideflow_ai_prefs_v1';
const BRANDS_KEY = 'slideflow_ai_brands_v1';
const MAX_HISTORY = 30;

function normalizeSlide(s) {
  return {
    sticker: '',
    notes: '',
    scale: 'normal',
    motion: 'stagger',
    motionSpeed: 'balanced',
    kenBurns: 'none',
    cue: 'none',
    caption: '',
    comments: [],
    ...s,
    id: s.id || uid('slide'),
  };
}

function normalizeProject(p) {
  return {
    showCaptions: false,
    captionsFromNotes: true,
    brandFooter: '',
    aspectRatio: '16:9',
    customAccent: '',
    font: 'sans',
    bgStyle: 'orb',
    ...p,
    slides: (p.slides || []).map(normalizeSlide),
  };
}

function loadBrandKits() {
  try {
    const raw = localStorage.getItem(BRANDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return deepClone(DEFAULT_BRAND_KITS);
}

function createProjectFromTemplate(tpl, customTitle) {
  const now = new Date().toISOString();
  return normalizeProject({
    id: uid('proj'),
    title: customTitle || tpl.title,
    theme: tpl.theme || 'royal',
    transition: tpl.transition || 'fade',
    font: tpl.font || 'sans',
    bgStyle: tpl.bgStyle || 'orb',
    aspectRatio: tpl.aspectRatio || '16:9',
    customAccent: '',
    brandFooter: '',
    showCaptions: false,
    captionsFromNotes: true,
    defaultDuration: tpl.duration || 4,
    audioPreset: 'none',
    audioVolume: 0.45,
    createdAt: now,
    updatedAt: now,
    slides: deepClone(tpl.slides).map((s) => normalizeSlide({ ...s, id: uid('slide') })),
  });
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        exportsCount: Number(p.exportsCount) || 0,
        presentationsRun: Number(p.presentationsRun) || 0,
        slidesEdited: Number(p.slidesEdited) || 0,
      };
    }
  } catch {}
  return {
    exportsCount: 0,
    presentationsRun: 0,
    slidesEdited: 0,
  };
}

function createBlankSlide() {
  return {
    id: uid('slide'),
    layout: 'split',
    kicker: 'New Section',
    title: 'Your Slide Heading',
    subtitle: 'Add supporting details here or edit the layout and theme from the panel on the right.',
    bullets: ['First key takeaway', 'Second key takeaway'],
    visual: 'slides',
    imageUrl: '',
    stats: [
      { value: '10×', label: 'Sample metric' },
      { value: '24/7', label: 'Availability' },
      { value: '100%', label: 'Editable' },
    ],
    colLeftTitle: 'Column One',
    colLeftBody: 'Add key context or comparisons here.',
    colRightTitle: 'Column Two',
    colRightBody: 'Add supporting proof or next steps here.',
    align: 'left',
    duration: 4,
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        return {
          projects: parsed.projects.map(normalizeProject),
          activeProjectId: parsed.activeProjectId || parsed.projects[0].id,
          activeSlideIndex: 0,
        };
      }
    }
  } catch {
    // Fallback safely if storage is unavailable or blocked
  }

  const starter = createProjectFromTemplate(TEMPLATES[0], 'My First SlideFlow Deck');
  const second = createProjectFromTemplate(TEMPLATES[8], 'Technical Architecture');
  return {
    projects: [starter, second],
    activeProjectId: starter.id,
    activeSlideIndex: 0,
  };
}

class Store {
  constructor() {
    const initial = loadInitialState();
    const prefs = loadPrefs();
    this.state = {
      view: 'landing', // 'landing' | 'workspace'
      wsTab: 'editor', // 'generator' | 'editor' | 'video' | 'templates' | 'audio' | 'projects'
      inspectorTab: 'content', // 'content' | 'design' | 'media'
      editorView: 'stage', // 'stage' | 'grid'
      projects: initial.projects,
      brandKits: loadBrandKits(),
      activeProjectId: initial.activeProjectId,
      activeSlideIndex: initial.activeSlideIndex,
      metrics: {
        exportsCount: prefs.exportsCount,
        presentationsRun: prefs.presentationsRun,
        slidesEdited: prefs.slidesEdited,
      },
      lastSavedAt: new Date().toISOString(),
      storageWarning: false,
    };
    this.listeners = new Set();
    this.undoStack = [];
    this.redoStack = [];
  }

  savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...this.state.metrics }));
    } catch {}
  }

  saveBrandKits() {
    try {
      localStorage.setItem(BRANDS_KEY, JSON.stringify(this.state.brandKits));
    } catch {}
  }

  saveBrandKit(kit) {
    const clean = {
      id: kit.id || uid('bk'),
      name: String(kit.name || 'Custom Brand Kit').trim(),
      theme: kit.theme || 'royal',
      customAccent: String(kit.customAccent || ''),
      font: kit.font || 'sans',
      bgStyle: kit.bgStyle || 'orb',
      footerLabel: String(kit.footerLabel || '').trim(),
      builtIn: false,
    };
    const existing = this.state.brandKits.findIndex((b) => b.id === clean.id);
    if (existing >= 0) this.state.brandKits[existing] = clean;
    else this.state.brandKits.unshift(clean);
    this.saveBrandKits();
    this.emit('brands');
    return clean;
  }

  deleteBrandKit(id) {
    const idx = this.state.brandKits.findIndex((b) => b.id === id);
    if (idx === -1 || this.state.brandKits[idx].builtIn) return false;
    this.state.brandKits.splice(idx, 1);
    this.saveBrandKits();
    this.emit('brands');
    return true;
  }

  applyBrandKit(id) {
    const kit = this.state.brandKits.find((b) => b.id === id);
    if (!kit) return false;
    this.updateProjectMeta({
      theme: kit.theme,
      customAccent: kit.customAccent || '',
      font: kit.font,
      bgStyle: kit.bgStyle,
      brandFooter: kit.footerLabel || '',
    }, true);
    this.emit('project-open');
    return kit;
  }

  addSlideComment(slideIndex, author, text) {
    const project = this.getActiveProject();
    const slide = project?.slides?.[slideIndex];
    if (!slide || !String(text || '').trim()) return null;
    if (!Array.isArray(slide.comments)) slide.comments = [];
    const comment = {
      id: uid('cmt'),
      author: String(author || 'Reviewer').trim() || 'Reviewer',
      text: String(text).trim(),
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    slide.comments.push(comment);
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('comments');
    return comment;
  }

  toggleCommentResolved(slideIndex, commentId) {
    const slide = this.getActiveProject()?.slides?.[slideIndex];
    const c = slide?.comments?.find((item) => item.id === commentId);
    if (!c) return;
    c.resolved = !c.resolved;
    this.persist();
    this.emit('comments');
  }

  deleteSlideComment(slideIndex, commentId) {
    const slide = this.getActiveProject()?.slides?.[slideIndex];
    if (!slide || !Array.isArray(slide.comments)) return;
    slide.comments = slide.comments.filter((item) => item.id !== commentId);
    this.persist();
    this.emit('comments');
  }

  importReviewPack(data) {
    const project = this.getActiveProject();
    if (!project || !Array.isArray(data?.slides)) throw new Error('Invalid review pack format.');
    let imported = 0;
    data.slides.forEach((entry) => {
      const target = project.slides[entry.slideIndex];
      if (!target || !Array.isArray(entry.comments)) return;
      if (!Array.isArray(target.comments)) target.comments = [];
      entry.comments.forEach((c) => {
        if (!c || !c.text) return;
        target.comments.push({
          id: uid('cmt'),
          author: String(c.author || 'Collaborator'),
          text: String(c.text),
          createdAt: c.createdAt || new Date().toISOString(),
          resolved: Boolean(c.resolved),
        });
        imported += 1;
      });
    });
    this.persist();
    this.emit('comments');
    return imported;
  }

  setEditorView(mode) {
    this.state.editorView = mode === 'grid' ? 'grid' : 'stage';
    this.emit('view');
  }

  bumpMetric(key, amount = 1) {
    if (key in this.state.metrics) {
      this.state.metrics[key] += amount;
      this.savePrefs();
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(reason = 'change') {
    this.listeners.forEach((fn) => fn(this.state, reason));
  }

  persist() {
    try {
      const payload = {
        projects: this.state.projects,
        activeProjectId: this.state.activeProjectId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.state.lastSavedAt = new Date().toISOString();
      this.state.storageWarning = false;
    } catch {
      this.state.storageWarning = true;
    }
  }

  getActiveProject() {
    return (
      this.state.projects.find((p) => p.id === this.state.activeProjectId) ||
      this.state.projects[0] ||
      null
    );
  }

  getActiveSlide() {
    const project = this.getActiveProject();
    if (!project || !project.slides.length) return null;
    const idx = Math.min(Math.max(0, this.state.activeSlideIndex), project.slides.length - 1);
    return project.slides[idx];
  }

  pushUndoSnapshot() {
    const project = this.getActiveProject();
    if (!project) return;
    this.undoStack.push(deepClone(project));
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
  }

  canUndo() {
    return this.undoStack.length > 0;
  }

  canRedo() {
    return this.redoStack.length > 0;
  }

  undo() {
    const project = this.getActiveProject();
    if (!project || !this.undoStack.length) return false;
    this.redoStack.push(deepClone(project));
    const prev = this.undoStack.pop();
    const idx = this.state.projects.findIndex((p) => p.id === project.id);
    if (idx !== -1) {
      this.state.projects[idx] = prev;
      this.state.activeSlideIndex = Math.min(this.state.activeSlideIndex, Math.max(0, prev.slides.length - 1));
      this.persist();
      this.emit('history');
      return true;
    }
    return false;
  }

  redo() {
    const project = this.getActiveProject();
    if (!project || !this.redoStack.length) return false;
    this.undoStack.push(deepClone(project));
    const next = this.redoStack.pop();
    const idx = this.state.projects.findIndex((p) => p.id === project.id);
    if (idx !== -1) {
      this.state.projects[idx] = next;
      this.state.activeSlideIndex = Math.min(this.state.activeSlideIndex, Math.max(0, next.slides.length - 1));
      this.persist();
      this.emit('history');
      return true;
    }
    return false;
  }

  setView(view, wsTab) {
    this.state.view = view;
    if (wsTab) this.state.wsTab = wsTab;
    this.emit('route');
  }

  setWsTab(wsTab) {
    this.state.wsTab = wsTab;
    this.emit('tab');
  }

  setInspectorTab(tab) {
    this.state.inspectorTab = tab;
    this.emit('inspector');
  }

  selectSlide(index) {
    const project = this.getActiveProject();
    if (!project) return;
    this.state.activeSlideIndex = Math.min(Math.max(0, index), project.slides.length - 1);
    this.emit('slide-select');
  }

  updateProjectMeta(patch, recordUndo = false) {
    const project = this.getActiveProject();
    if (!project) return;
    if (recordUndo) this.pushUndoSnapshot();
    Object.assign(project, patch, { updatedAt: new Date().toISOString() });
    this.persist();
    this.emit('project-meta');
  }

  updateActiveSlide(patch, recordUndo = true) {
    const project = this.getActiveProject();
    const slide = this.getActiveSlide();
    if (!project || !slide) return;
    if (recordUndo) this.pushUndoSnapshot();
    Object.assign(slide, patch);
    project.updatedAt = new Date().toISOString();
    if (recordUndo) this.bumpMetric('slidesEdited', 1);
    this.persist();
    this.emit('slide-update');
  }

  reorderSlide(fromIdx, toIdx) {
    const project = this.getActiveProject();
    if (!project || fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= project.slides.length || toIdx >= project.slides.length) return;
    this.pushUndoSnapshot();
    const [moved] = project.slides.splice(fromIdx, 1);
    project.slides.splice(toIdx, 0, moved);
    this.state.activeSlideIndex = toIdx;
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('slide-structure');
  }

  addSlide() {
    const project = this.getActiveProject();
    if (!project) return;
    this.pushUndoSnapshot();
    const slide = createBlankSlide();
    const insertAt = Math.min(this.state.activeSlideIndex + 1, project.slides.length);
    project.slides.splice(insertAt, 0, slide);
    this.state.activeSlideIndex = insertAt;
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('slide-structure');
  }

  duplicateSlide(index) {
    const project = this.getActiveProject();
    if (!project || !project.slides[index]) return;
    this.pushUndoSnapshot();
    const copy = deepClone(project.slides[index]);
    copy.id = uid('slide');
    project.slides.splice(index + 1, 0, copy);
    this.state.activeSlideIndex = index + 1;
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('slide-structure');
  }

  deleteSlide(index) {
    const project = this.getActiveProject();
    if (!project || project.slides.length <= 1) return false;
    this.pushUndoSnapshot();
    project.slides.splice(index, 1);
    this.state.activeSlideIndex = Math.min(this.state.activeSlideIndex, project.slides.length - 1);
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('slide-structure');
    return true;
  }

  moveSlide(index, direction) {
    const project = this.getActiveProject();
    if (!project) return;
    const target = index + direction;
    if (target < 0 || target >= project.slides.length) return;
    this.pushUndoSnapshot();
    const [item] = project.slides.splice(index, 1);
    project.slides.splice(target, 0, item);
    this.state.activeSlideIndex = target;
    project.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('slide-structure');
  }

  createProject(projectData) {
    const now = new Date().toISOString();
    const project = {
      id: uid('proj'),
      title: projectData.title || 'Untitled Project',
      theme: projectData.theme || 'royal',
      transition: projectData.transition || 'fade',
      font: projectData.font || 'sans',
      bgStyle: projectData.bgStyle || 'orb',
      aspectRatio: projectData.aspectRatio || '16:9',
      customAccent: projectData.customAccent || '',
      defaultDuration: projectData.defaultDuration || 4,
      audioPreset: projectData.audioPreset || 'none',
      audioVolume: projectData.audioVolume ?? 0.45,
      createdAt: now,
      updatedAt: now,
      slides: (projectData.slides || [createBlankSlide()]).map((s) => ({
        sticker: '',
        notes: '',
        scale: 'normal',
        ...s,
        id: s.id || uid('slide'),
      })),
    };
    this.state.projects.unshift(project);
    this.state.activeProjectId = project.id;
    this.state.activeSlideIndex = 0;
    this.undoStack = [];
    this.redoStack = [];
    this.persist();
    this.emit('project-list');
    return project;
  }

  createFromTemplate(templateId) {
    const tpl = TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return null;
    const project = createProjectFromTemplate(tpl);
    this.state.projects.unshift(project);
    this.state.activeProjectId = project.id;
    this.state.activeSlideIndex = 0;
    this.undoStack = [];
    this.redoStack = [];
    this.persist();
    this.emit('project-list');
    return project;
  }

  openProject(projectId) {
    const exists = this.state.projects.find((p) => p.id === projectId);
    if (!exists) return false;
    this.state.activeProjectId = projectId;
    this.state.activeSlideIndex = 0;
    this.undoStack = [];
    this.redoStack = [];
    this.persist();
    this.emit('project-open');
    return true;
  }

  renameProject(projectId, newTitle) {
    const p = this.state.projects.find((item) => item.id === projectId);
    if (!p) return;
    p.title = newTitle.trim() || 'Untitled Project';
    p.updatedAt = new Date().toISOString();
    this.persist();
    this.emit('project-list');
  }

  duplicateProject(projectId) {
    const p = this.state.projects.find((item) => item.id === projectId);
    if (!p) return null;
    const copy = deepClone(p);
    const now = new Date().toISOString();
    copy.id = uid('proj');
    copy.title = `${p.title} (Copy)`;
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.slides = copy.slides.map((s) => ({ ...s, id: uid('slide') }));
    this.state.projects.unshift(copy);
    this.persist();
    this.emit('project-list');
    return copy;
  }

  deleteProject(projectId) {
    if (this.state.projects.length <= 1) return false;
    const idx = this.state.projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return false;
    this.state.projects.splice(idx, 1);
    if (this.state.activeProjectId === projectId) {
      this.state.activeProjectId = this.state.projects[0].id;
      this.state.activeSlideIndex = 0;
      this.undoStack = [];
      this.redoStack = [];
    }
    this.persist();
    this.emit('project-list');
    return true;
  }

  importProjectJson(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.slides) || !data.slides.length) {
      throw new Error('Invalid SlideFlow project file: missing slides array.');
    }
    const cleanSlides = data.slides.map((s) => normalizeSlide({
      layout: String(s.layout || 'hero'),
      kicker: String(s.kicker || ''),
      title: String(s.title || 'Untitled Slide'),
      subtitle: String(s.subtitle || ''),
      bullets: Array.isArray(s.bullets) ? s.bullets.map(String) : [],
      visual: String(s.visual || 'none'),
      imageUrl: typeof s.imageUrl === 'string' ? s.imageUrl : '',
      sticker: String(s.sticker || ''),
      notes: String(s.notes || ''),
      scale: s.scale || 'normal',
      motion: s.motion || 'stagger',
      motionSpeed: s.motionSpeed || 'balanced',
      kenBurns: s.kenBurns || 'none',
      cue: s.cue || 'none',
      caption: String(s.caption || ''),
      comments: Array.isArray(s.comments) ? s.comments : [],
      stats: Array.isArray(s.stats) ? s.stats.slice(0, 3) : [],
      colLeftTitle: String(s.colLeftTitle || ''),
      colLeftBody: String(s.colLeftBody || ''),
      colRightTitle: String(s.colRightTitle || ''),
      colRightBody: String(s.colRightBody || ''),
      align: s.align === 'center' ? 'center' : 'left',
      duration: Math.max(2, Math.min(20, Number(s.duration) || 4)),
    }));
    return this.createProject({
      title: String(data.title || 'Imported Presentation'),
      theme: data.theme || 'royal',
      transition: data.transition || 'fade',
      font: data.font || 'sans',
      bgStyle: data.bgStyle || 'orb',
      aspectRatio: data.aspectRatio || '16:9',
      customAccent: String(data.customAccent || ''),
      brandFooter: String(data.brandFooter || ''),
      showCaptions: Boolean(data.showCaptions),
      captionsFromNotes: data.captionsFromNotes !== false,
      defaultDuration: Number(data.defaultDuration) || 4,
      slides: cleanSlides,
    });
  }
}

export const store = new Store();
