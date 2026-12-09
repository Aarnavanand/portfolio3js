'use client';

import { useEffect, useState } from 'react';
import { chapters } from '@/lib/chapters';

export function ChapterHud() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const journey = document.querySelector<HTMLElement>('#journey');
        const scrollable = journey ? journey.offsetHeight - window.innerHeight : 0;
        const journeyTop = journey ? journey.getBoundingClientRect().top : 0;
        const progress = scrollable > 0 ? Math.min(1, Math.max(0, -journeyTop / scrollable)) : 0;
        document.documentElement.style.setProperty('--journey-progress', String(progress));
        const marker = window.innerHeight * 0.42;
        const home = document.getElementById('home');
        const homeBounds = home?.getBoundingClientRect();
        if (homeBounds && homeBounds.top <= marker && homeBounds.bottom > marker) {
          const heroProgress = (marker - homeBounds.top) / homeBounds.height;
          setActiveIndex(heroProgress < 0.5 ? 0 : 1);
          return;
        }

        const sectionChapters = chapters.filter(({ id }) => id !== 'intro' && id !== 'hero');
        const activeChapter = sectionChapters.find(({ targetId }) => {
          const section = document.getElementById(targetId);
          if (!section) return false;
          const bounds = section.getBoundingClientRect();
          return bounds.top <= marker && bounds.bottom > marker;
        });
        if (activeChapter) {
          setActiveIndex(chapters.indexOf(activeChapter));
          return;
        }

        let previousIndex = 0;
        sectionChapters.forEach((chapter) => {
          const section = document.getElementById(chapter.targetId);
          if (section && section.getBoundingClientRect().top <= marker) {
            previousIndex = chapters.indexOf(chapter);
          }
        });
        setActiveIndex(previousIndex);
      });
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, []);

  return (
    <aside className="scroll-hud chapter-hud" aria-label="Chapter progress">
      <span className="scroll-hud-count">0{activeIndex + 1} / 0{chapters.length}</span>
      <span className="scroll-hud-name" aria-live="polite">{chapters[activeIndex].title}</span>
      <span className="scroll-hud-track" aria-hidden="true"><span /></span>
    </aside>
  );
}
