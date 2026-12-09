'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { getChapterSnapshot, subscribeChapterState } from '@/lib/chapters';

export function ChapterTimeline() {
  useEffect(() => {
    const overlay = document.querySelector<HTMLElement>('.chapter-warp');
    if (!overlay) return;

    let previousChapter = getChapterSnapshot().activeChapterId;
    const unsubscribe = subscribeChapterState(() => {
      const { activeChapterId } = getChapterSnapshot();
      if (activeChapterId === previousChapter) return;
      previousChapter = activeChapterId;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(overlay, { opacity: 0 }, {
        opacity: 0.72,
        duration: 0.14,
        yoyo: true,
        repeat: 1,
        ease: 'power3.inOut',
        overwrite: true,
      });
    });

    return () => {
      unsubscribe();
      gsap.killTweensOf(overlay);
      gsap.set(overlay, { clearProps: 'opacity' });
    };
  }, []);

  return <div className="chapter-warp" aria-hidden="true" />;
}
