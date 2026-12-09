export type Chapter = {
  id: string;
  title: string;
  scrollLength: number;
  targetId: string;
  enter: () => void;
  exit: () => void;
};

export type ChapterLifecycle = {
  enter?: () => void;
  exit?: () => void;
};

export const chapterScrollState = {
  about: { active: false, progress: 0 },
  skills: { active: false, progress: 0 },
  contact: { active: false, progress: 0 },
};

const chapterLifecycles = new Map<string, ChapterLifecycle>();

function invokeChapterLifecycle(id: string, action: keyof ChapterLifecycle) {
  chapterLifecycles.get(id)?.[action]?.();
}

export const chapters: Chapter[] = [
  { id: 'intro', title: 'Intro', scrollLength: 150, targetId: 'home', enter: () => invokeChapterLifecycle('intro', 'enter'), exit: () => invokeChapterLifecycle('intro', 'exit') },
  { id: 'hero', title: 'Hero', scrollLength: 100, targetId: 'home', enter: () => invokeChapterLifecycle('hero', 'enter'), exit: () => invokeChapterLifecycle('hero', 'exit') },
  { id: 'about', title: 'About', scrollLength: 300, targetId: 'about', enter: () => invokeChapterLifecycle('about', 'enter'), exit: () => invokeChapterLifecycle('about', 'exit') },
  { id: 'skills', title: 'Skills', scrollLength: 300, targetId: 'skills', enter: () => invokeChapterLifecycle('skills', 'enter'), exit: () => invokeChapterLifecycle('skills', 'exit') },
  { id: 'projects', title: 'Projects', scrollLength: 500, targetId: 'projects', enter: () => {}, exit: () => {} },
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
