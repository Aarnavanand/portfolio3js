'use client';

import { useSyncExternalStore, type CSSProperties } from 'react';
import {
  chapters,
  getChapterSnapshot,
  getNormalizedChapterProgress,
  subscribeChapterState,
} from '@/lib/chapters';

export function ChapterHud() {
  const chapterState = useSyncExternalStore(subscribeChapterState, getChapterSnapshot, getChapterSnapshot);
  const activeIndex = Math.max(0, chapters.findIndex(({ id }) => id === chapterState.activeChapterId));
  const journeyProgress = getNormalizedChapterProgress(chapterState.activeChapterId, chapterState.progress);

  return (
    <aside
      className="scroll-hud chapter-hud"
      aria-label="Chapter progress"
      style={{ '--journey-progress': journeyProgress } as CSSProperties}
    >
      <span className="scroll-hud-count">0{activeIndex + 1} / 0{chapters.length}</span>
      <span className="scroll-hud-name" aria-live="polite">{chapters[activeIndex].title}</span>
      <span className="scroll-hud-track" aria-hidden="true"><span /></span>
    </aside>
  );
}
