'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function ScrollChoreography() {
  useEffect(() => {
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const space = document.querySelector<HTMLElement>('.space-canvas');
      if (!space) return;
      const about = document.querySelector<HTMLElement>('#about');
      if (about) {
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
      gsap.utils.toArray<HTMLElement>('.content-section').forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 72%',
          onEnter: () => gsap.to(space, {
            '--warp-flash': 0.16,
            duration: 0.14,
            yoyo: true,
            repeat: 1,
            ease: 'power3.inOut',
            overwrite: true,
          }),
          onEnterBack: () => gsap.to(space, {
            '--warp-flash': 0.12,
            duration: 0.14,
            yoyo: true,
            repeat: 1,
            ease: 'power3.inOut',
            overwrite: true,
          }),
        });
      });
    });

    media.add('(min-width: 761px) and (prefers-reduced-motion: no-preference)', () => {
      const projectGallery = document.querySelector<HTMLElement>('.project-gallery');
      const projectTrack = document.querySelector<HTMLElement>('.project-grid');
      const projectCards = gsap.utils.toArray<HTMLElement>('.project-card');
      const timeline = document.querySelector<HTMLElement>('.timeline');

      if (projectGallery && projectTrack && projectCards.length > 0) {
        const distance = () => Math.max(0, projectTrack.scrollWidth - projectGallery.clientWidth);
        const projectTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: projectGallery,
            start: 'top top+=24',
            end: () => `+=${distance() + window.innerWidth * 0.35}`,
            pin: projectGallery,
            pinSpacing: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });

        projectTimeline.to(projectTrack, { x: () => -distance(), ease: 'power3.inOut' }, 0);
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
          scrollTrigger: { trigger: timeline, start: 'top 70%', end: 'bottom 60%', scrub: 0.7 },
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
              scrollTrigger: { trigger: entry, start: 'top 82%', once: true },
            },
          );
        });
      }

    });

    media.add('(max-width: 760px) and (prefers-reduced-motion: no-preference)', () => {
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
    });

    return () => media.revert();
  }, []);

  return null;
}
