'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapters } from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

export function ChapterTimeline() {
  useEffect(() => {
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const journey = document.querySelector<HTMLElement>('#journey');
      const overlay = document.querySelector<HTMLElement>('.chapter-warp');
      if (!journey || !overlay) return;

      const master = gsap.timeline({
        scrollTrigger: {
          trigger: journey,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });

      let position = 0;
      chapters.forEach((chapter, index) => {
        if (index > 0) {
          master
            .fromTo(overlay, { opacity: 0 }, {
              opacity: 0.72,
              duration: 0.2,
              ease: 'power3.inOut',
            }, position)
            .to(overlay, { opacity: 0, duration: 0.2, ease: 'expo.out' }, position + 0.2);
        }
        master.call(chapter.enter, [], position);
        master.to({}, { duration: chapter.scrollLength, ease: 'power3.inOut' }, position);
        position += chapter.scrollLength;
        master.call(chapter.exit, [], position);
      });

      return () => {
        master.scrollTrigger?.kill();
        master.kill();
        gsap.killTweensOf(overlay);
        gsap.set(overlay, { clearProps: 'opacity' });
      };
    });

    return () => media.revert();
  }, []);

  return <div className="chapter-warp" aria-hidden="true" />;
}
