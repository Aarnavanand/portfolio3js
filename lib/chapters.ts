export type Chapter = {
  id: string;
  title: string;
  scrollLength: number;
  targetId: string;
  enter: () => void;
  exit: () => void;
};

export type ChapterId = 'intro' | 'hero' | 'about' | 'skills' | 'projects' | 'experience' | 'contact';
export type ChapterLifecycle = {
  enter?: () => void;
  exit?: () => void;
};

type ChapterProgress = { active: boolean; progress: number };
type ChapterSnapshot = { activeChapterId: ChapterId; progress: number; revision: number };

export const chapterScrollState: Record<Exclude<ChapterId, 'intro' | 'hero' | 'projects'>, ChapterProgress> & {
  projects: ChapterProgress;
} = {
  about: { active: false, progress: 0 },
  skills: { active: false, progress: 0 },
  contact: { active: false, progress: 0 },
  projects: { active: false, progress: 0 },
  experience: { active: false, progress: 0 },
};

const chapterLifecycles = new Map<string, ChapterLifecycle>();
const listeners = new Set<() => void>();
let snapshot: ChapterSnapshot = { activeChapterId: 'intro', progress: 0, revision: 0 };

function notify() {
  snapshot = { ...snapshot, revision: snapshot.revision + 1 };
  listeners.forEach((listener) => listener());
}

export function subscribeChapterState(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getChapterSnapshot() {
  return snapshot;
}

export function setChapterProgress(id: ChapterId, progress: number, active: boolean) {
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  if (id in chapterScrollState) {
    const chapterState = chapterScrollState[id as keyof typeof chapterScrollState];
    chapterState.active = active;
    chapterState.progress = normalizedProgress;
  }
  snapshot = { activeChapterId: id, progress: normalizedProgress, revision: snapshot.revision };
  notify();
}

export function setActiveChapter(id: ChapterId, progress = 0) {
  setChapterProgress(id, progress, true);
}

export function resetChapterProgress(id: ChapterId) {
  if (id in chapterScrollState) {
    const chapterState = chapterScrollState[id as keyof typeof chapterScrollState];
    chapterState.active = false;
    chapterState.progress = 0;
  }
  if (snapshot.activeChapterId === id) snapshot = { ...snapshot, progress: 0, revision: snapshot.revision };
  notify();
}

function invokeChapterLifecycle(id: string, action: keyof ChapterLifecycle) {
  chapterLifecycles.get(id)?.[action]?.();
}

export const chapters: Chapter[] = [
  { id: 'intro', title: 'Intro', scrollLength: 150, targetId: 'home', enter: () => { setActiveChapter('intro'); invokeChapterLifecycle('intro', 'enter'); }, exit: () => invokeChapterLifecycle('intro', 'exit') },
  { id: 'hero', title: 'Hero', scrollLength: 100, targetId: 'home', enter: () => { setActiveChapter('hero'); invokeChapterLifecycle('hero', 'enter'); }, exit: () => invokeChapterLifecycle('hero', 'exit') },
  { id: 'about', title: 'About', scrollLength: 300, targetId: 'about', enter: () => invokeChapterLifecycle('about', 'enter'), exit: () => invokeChapterLifecycle('about', 'exit') },
  { id: 'skills', title: 'Skills', scrollLength: 300, targetId: 'skills', enter: () => invokeChapterLifecycle('skills', 'enter'), exit: () => invokeChapterLifecycle('skills', 'exit') },
  { id: 'projects', title: 'Projects', scrollLength: 500, targetId: 'projects', enter: () => invokeChapterLifecycle('projects', 'enter'), exit: () => invokeChapterLifecycle('projects', 'exit') },
  { id: 'experience', title: 'Experience', scrollLength: 300, targetId: 'experience', enter: () => invokeChapterLifecycle('experience', 'enter'), exit: () => invokeChapterLifecycle('experience', 'exit') },
  { id: 'contact', title: 'Contact', scrollLength: 150, targetId: 'contact', enter: () => invokeChapterLifecycle('contact', 'enter'), exit: () => invokeChapterLifecycle('contact', 'exit') },
];

export function registerChapterLifecycle(id: string, lifecycle: ChapterLifecycle) {
  if (!chapters.some((chapter) => chapter.id === id)) {
    throw new Error(`Cannot register lifecycle for unknown chapter "${id}".`);
  }

  chapterLifecycles.set(id, lifecycle);
  return () => {
    if (chapterLifecycles.get(id) === lifecycle) chapterLifecycles.delete(id);
  };
}

export const totalChapterScrollLength = chapters.reduce(
  (total, chapter) => total + chapter.scrollLength,
  0,
);

export function getNormalizedChapterProgress(id: ChapterId, localProgress: number) {
  const before = chapters.slice(0, chapters.findIndex((chapter) => chapter.id === id))
    .reduce((total, chapter) => total + chapter.scrollLength, 0);
  const currentLength = chapters.find((chapter) => chapter.id === id)?.scrollLength ?? 0;
  return totalChapterScrollLength > 0
    ? (before + currentLength * Math.max(0, Math.min(1, localProgress))) / totalChapterScrollLength
    : 0;
}
