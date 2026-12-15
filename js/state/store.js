/**
 * SlideFlow AI — Reactive State Store with localStorage Persistence & Undo/Redo
 * Designed so storage adapters can later swap localStorage for a cloud backend API.
 */

import { deepClone, uid } from '../utils/helpers.js';
import { TEMPLATES } from '../data/templates.js';

const STORAGE_KEY = 'slideflow_ai_state_v1';
const PREFS_KEY = 'slideflow_ai_prefs_v1';
const MAX_HISTORY = 30;

function createProjectFromTemplate(tpl, customTitle) {
  const now = new Date().toISOString();
  return {
    id: uid('proj'),
    title: customTitle || tpl.title,
    theme: tpl.theme || 'royal',
    transition: tpl.transition || 'fade',
    font: tpl.font || 'sans',
    bgStyle: tpl.bgStyle || 'orb',
    aspectRatio: tpl.aspectRatio || '16:9',
    customAccent: '',
    defaultDuration: tpl.duration || 4,
    audioPreset: 'none',
    audioVolume: 0.45,
    createdAt: now,
    updatedAt: now,
    slides: deepClone(tpl.slides).map((s) => ({
      sticker: '',
      notes: '',
      scale: 'normal',
      ...s,
      id: uid('slide'),
    })),
  };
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
          projects: parsed.projects,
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
    const cleanSlides = data.slides.map((s) => ({
      id: uid('slide'),
      layout: String(s.layout || 'hero'),
      kicker: String(s.kicker || ''),
      title: String(s.title || 'Untitled Slide'),
      subtitle: String(s.subtitle || ''),
      bullets: Array.isArray(s.bullets) ? s.bullets.map(String) : [],
      visual: String(s.visual || 'none'),
      imageUrl: typeof s.imageUrl === 'string' ? s.imageUrl : '',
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
      defaultDuration: Number(data.defaultDuration) || 4,
      slides: cleanSlides,
    });
  }
}

export const store = new Store();
