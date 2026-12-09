'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  chapterRefreshPriority,
  chapters,
  getChapterScrollSnapshot,
  setChapterScroll,
  subscribeToChapterScroll,
} from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

export function ScrollChoreography({ quickView }: { quickView: boolean }) {
  useEffect(() => {
    const media = gsap.matchMedia();
    const space = document.querySelector<HTMLElement>('.space-canvas');
    const projectChapterIndex = chapters.findIndex(({ id }) => id === 'projects');
    const createProjectProgressTrigger = () => {
      const section = document.querySelector<HTMLElement>('#projects');
      if (!section) return;
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom top',
        refreshPriority: chapterRefreshPriority('projects'),
        onUpdate: (self) => setChapterScroll(projectChapterIndex, self.progress),
        onRefresh: (self) => {
          if (self.isActive) setChapterScroll(projectChapterIndex, self.progress);
        },
        onLeave: () => setChapterScroll(projectChapterIndex, 1),
        onLeaveBack: () => setChapterScroll(projectChapterIndex - 1, 1),
      });
      return () => trigger.kill();
    };
    const projectImages = Array.from(document.querySelectorAll<HTMLImageElement>('.project-grid img'));
    let refreshFrame: number | undefined;
    let resizeTimer: number | undefined;
    let active = true;
    let previousChapterIndex = getChapterScrollSnapshot().chapterIndex;

    const scheduleRefresh = () => {
      if (!active) return;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = undefined;
        ScrollTrigger.sort();
        ScrollTrigger.refresh();
      });
    };
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(scheduleRefresh, 150);
    };
    const handleChapterChange = () => {
      const { chapterIndex } = getChapterScrollSnapshot();
      if (chapterIndex === previousChapterIndex) return;
      previousChapterIndex = chapterIndex;
      if (space) {
        gsap.to(space, {
          '--warp-flash': 0.16,
          duration: 0.14,
          yoyo: true,
          repeat: 1,
          ease: 'power3.inOut',
          overwrite: true,
        });
      }
    };
    const unsubscribeFromChapterScroll = subscribeToChapterScroll(handleChapterChange);
    const onProjectImageLoad = () => scheduleRefresh();
    projectImages.forEach((image) => image.addEventListener('load', onProjectImageLoad, { once: true }));
    window.addEventListener('load', scheduleRefresh);
    window.addEventListener('resize', handleResize);
    document.fonts?.ready.then(scheduleRefresh);

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const about = document.querySelector<HTMLElement>('#about');
      if (space && about) {
        gsap.to('.hero-name-char', {
          y: () => gsap.utils.random(-128, -68),
          x: () => gsap.utils.random(-30, 30),
          rotation: () => gsap.utils.random(-9, 9),
          opacity: 0,
          filter: 'blur(7px)',
          stagger: { each: 0.04, from: 'random' },
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: about,
            start: 'top bottom',
            end: 'top 28%',
            scrub: 0.7,
          },
        });
      }
    });

    media.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
      const projectGallery = document.querySelector<HTMLElement>('.project-gallery');
      const projectTrack = document.querySelector<HTMLElement>('.project-grid');
      const projectCards = gsap.utils.toArray<HTMLElement>('.project-card');
      const timeline = document.querySelector<HTMLElement>('.timeline');
      const shouldPinProjects = !quickView;
      const pinProjects = Boolean(projectGallery && projectTrack && projectCards.length > 0 && shouldPinProjects);
      const cleanupProjectProgress = pinProjects ? undefined : createProjectProgressTrigger();

      if (pinProjects && projectGallery && projectTrack) {
        const trackDistance = () => Math.max(0, projectTrack.scrollWidth - projectGallery.clientWidth);
        const projectTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: projectGallery,
            start: 'top top+=24',
            end: () => `+=${trackDistance() + window.innerHeight * 0.15}`,
            pin: projectGallery,
            pinSpacing: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            refreshPriority: chapterRefreshPriority('projects'),
            onUpdate: (self) => setChapterScroll(projectChapterIndex, self.progress),
            onRefresh: (self) => {
              if (self.isActive) setChapterScroll(projectChapterIndex, self.progress);
            },
            onLeave: () => setChapterScroll(projectChapterIndex, 1),
            onLeaveBack: () => setChapterScroll(projectChapterIndex - 1, 1),
          },
        });

        projectTimeline.to(projectTrack, { x: () => -trackDistance(), ease: 'power3.inOut' }, 0);
        projectCards.forEach((card, index) => {
          const position = (index / projectCards.length) * 0.8;
          projectTimeline.fromTo(card,
            { scale: 0.88, rotationY: index % 2 === 0 ? -8 : 8, z: -80, filter: 'blur(2px)' },
            { scale: 1, rotationY: 0, z: 0, filter: 'blur(0px)', duration: 0.18, ease: 'expo.out' },
            position,
          );
          projectTimeline.to(card,
            { scale: 0.9, rotationY: -5, z: -70, filter: 'blur(1px)', duration: 0.18, ease: 'power3.inOut' },
            position + 0.18,
          );
        });
      }

      if (timeline) {
        gsap.fromTo('.timeline-progress', { scaleY: 0 }, {
          scaleY: 1,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: timeline,
            start: 'top 70%',
            end: 'bottom 60%',
            scrub: 0.7,
            refreshPriority: chapterRefreshPriority('experience') - 0.5,
          },
        });
        gsap.utils.toArray<HTMLElement>('.timeline-entry').forEach((entry, index) => {
          gsap.fromTo(entry,
            { x: index % 2 === 0 ? -28 : 28, opacity: 0, clipPath: 'inset(0 0 35% 0)' },
            {
              x: 0,
              opacity: 1,
              clipPath: 'inset(0 0 0 0)',
              duration: 0.7,
              ease: 'expo.out',
              scrollTrigger: {
                trigger: entry,
                start: 'top 82%',
                once: true,
                refreshPriority: chapterRefreshPriority('experience') - 0.5,
              },
            },
          );
        });
      }

      return () => cleanupProjectProgress?.();
    });

    media.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
      const cleanupProjectProgress = createProjectProgressTrigger();
      gsap.utils.toArray<HTMLElement>('.content-section:not(#contact)').forEach((section) => {
        gsap.fromTo(section.querySelectorAll('.section-heading, .about-layout, .project-card, .timeline-entry'),
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: 'expo.out',
            scrollTrigger: { trigger: section, start: 'top 78%', once: true },
          },
        );
      });
      return () => cleanupProjectProgress?.();
    });

    media.add('(prefers-reduced-motion: reduce)', () => createProjectProgressTrigger());

    scheduleRefresh();

    return () => {
      active = false;
      if (refreshFrame !== undefined) cancelAnimationFrame(refreshFrame);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('load', scheduleRefresh);
      window.removeEventListener('resize', handleResize);
      projectImages.forEach((image) => image.removeEventListener('load', onProjectImageLoad));
      unsubscribeFromChapterScroll();
      media.revert();
    };
  }, [quickView]);

  return null;
}
