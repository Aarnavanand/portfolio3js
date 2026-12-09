'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useLenis } from 'lenis/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, ChevronLeft, ChevronRight, Github, Globe2 } from 'lucide-react';
import { featuredProjects, moreProjects, projectAnchorId } from '@/data/projects';
import { SectionHeading } from './SectionHeading';

gsap.registerPlugin(ScrollTrigger);

const projectActiveEvent = 'portfolio:active-project';
const projectPinId = 'projects-horizontal-pin';
const carouselProjects = [...featuredProjects, ...moreProjects.slice(0, 2)];
const supplementalProjects = moreProjects.slice(2);

export function ProjectsSection() {
  const galleryRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const lenis = useLenis();

  const goToProject = useCallback((requestedIndex: number) => {
    const gallery = galleryRef.current;
    const rail = railRef.current;
    const cards = Array.from(gallery?.querySelectorAll<HTMLElement>('.project-card') ?? []);
    const firstCard = cards[0];
    const index = Math.max(0, Math.min(cards.length - 1, requestedIndex));
    const targetCard = cards[index];
    if (!gallery || !rail || !firstCard || !targetCard) return;

    setActiveIndex(index);
    const pin = ScrollTrigger.getById(projectPinId);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nativeRail = window.matchMedia('(max-width: 1023px), (prefers-reduced-motion: reduce)').matches;

    if (nativeRail) {
      rail.scrollTo({
        left: targetCard.offsetLeft - firstCard.offsetLeft,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
      return;
    }

    if (pin) {
      const progress = cards.length > 1 ? index / (cards.length - 1) : 0;
      const targetScroll = pin.start + (pin.end - pin.start) * progress;
      if (lenis) {
        lenis.scrollTo(targetScroll, {
          duration: 0.7,
          easing: (value) => gsap.parseEase('power3.inOut')(value),
        });
      } else {
        window.scrollTo({ top: targetScroll, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    if (document.querySelector('.quick-view')) {
      const targetScroll = targetCard.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25;
      if (lenis) {
        lenis.scrollTo(targetScroll, {
          duration: 0.7,
          easing: (value) => gsap.parseEase('power3.inOut')(value),
        });
      } else {
        window.scrollTo({ top: targetScroll, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    rail.scrollTo({
      left: targetCard.offsetLeft - firstCard.offsetLeft,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [lenis]);

  useEffect(() => {
    const onActiveProject = (event: Event) => {
      const index = (event as CustomEvent<number>).detail;
      if (Number.isInteger(index)) setActiveIndex(index);
    };
    const gallery = galleryRef.current;
    const rail = railRef.current;
    if (!gallery || !rail) return;

    let frame = 0;
    const syncNativeRail = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.innerWidth >= 1024 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const cards = Array.from(gallery.querySelectorAll<HTMLElement>('.project-card'));
        const railLeft = rail.getBoundingClientRect().left;
        const nearestIndex = cards.reduce((nearest, card, index) => (
          Math.abs(card.getBoundingClientRect().left - railLeft)
            < Math.abs(cards[nearest].getBoundingClientRect().left - railLeft)
            ? index
            : nearest
        ), 0);
        setActiveIndex(nearestIndex);
      });
    };

    window.addEventListener(projectActiveEvent, onActiveProject);
    rail.addEventListener('scroll', syncNativeRail, { passive: true });
    window.addEventListener('resize', syncNativeRail, { passive: true });
    syncNativeRail();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener(projectActiveEvent, onActiveProject);
      rail.removeEventListener('scroll', syncNativeRail);
      window.removeEventListener('resize', syncNativeRail);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if ((event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]')) return;
      const gallery = galleryRef.current;
      const pin = ScrollTrigger.getById(projectPinId);
      if (!gallery?.contains(document.activeElement) && !pin?.isActive) return;
      event.preventDefault();
      goToProject(activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, goToProject]);

  return (
    <section id="projects" className="content-section scroll-mt-24">
      <SectionHeading
        eyebrow="02 — SELECTED MISSIONS"
        title="Work made to move things forward."
        description="A selection of ideas turned into useful software."
      />
      <div className="more-projects">
        <div className="more-projects-heading">
          <p className="eyebrow">MORE PROJECTS</p>
          <span>Other experiments from the universe</span>
        </div>
        <ul>
          {supplementalProjects.map((project) => (
            <li id={projectAnchorId(project.name)} key={project.name}>
              <div>
                <span className="more-project-category">{project.category}</span>
                <h3>{project.name}</h3>
                <p>{project.summary}</p>
              </div>
              <a
                href={project.demoUrl ?? project.codeUrl}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${project.name} ${project.demoUrl ? 'demo' : 'source code'}`}
              >
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="project-gallery" ref={galleryRef}>
        <div className="project-rail" ref={railRef}>
          <div className="project-grid">
          {carouselProjects.map((project, index) => (
            <article
              id={projectAnchorId(project.name)}
              className={`project-card project-card-${index + 1}`}
              data-active={activeIndex === index}
              key={project.name}
            >
              <div className="project-art">
                {project.image ? (
                  <Image
                    src={project.image}
                    alt={`${project.name} preview`}
                    width={920}
                    height={520}
                    className="project-image"
                    sizes="(max-width: 1023px) 84vw, 58vw"
                  />
                ) : (
                  <div className="project-orbit-art" aria-hidden="true">
                    <span className="orbit orbit-one" /><span className="orbit orbit-two" />
                    <span className="orbit-core">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                )}
                <span className="project-category">{project.category}</span>
              </div>
              <div className="project-body">
                <h3>{project.name}</h3>
                <p className="project-summary">{project.summary}</p>
                <dl className="project-details">
                  <div><dt>Problem</dt><dd>{project.problem}</dd></div>
                  <div><dt>Result</dt><dd>{project.result}</dd></div>
                </dl>
                <ul className="tag-list" aria-label={`${project.name} technology stack`}>
                  {project.stack.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <div className="project-links">
                  {project.demoUrl && (
                    <a href={project.demoUrl} target="_blank" rel="noreferrer">
                      <Globe2 size={15} aria-hidden="true" /> Demo
                    </a>
                  )}
                  {!project.demoUrl && (
                    <a href="#contact"><Globe2 size={15} aria-hidden="true" /> Request demo</a>
                  )}
                  {project.codeUrl && (
                    <a href={project.codeUrl} target="_blank" rel="noreferrer">
                      <Github size={15} aria-hidden="true" /> Code
                    </a>
                  )}
                  {!project.codeUrl && (
                    <a href="#contact"><Github size={15} aria-hidden="true" /> Request code</a>
                  )}
                </div>
              </div>
            </article>
            ))}
          </div>
        </div>
        <nav className="project-controls" aria-label="Featured project navigation">
          <button
            className="project-control"
            type="button"
            onClick={() => goToProject(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous project"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="project-dots" role="group" aria-label="Choose a featured project">
            {carouselProjects.map((project, index) => (
              <button
                className="project-dot"
                type="button"
                key={project.name}
                onClick={() => goToProject(index)}
                aria-label={`Go to ${project.name}`}
                aria-pressed={activeIndex === index}
              >
                <span aria-hidden="true" />
              </button>
            ))}
          </div>
          <button
            className="project-control"
            type="button"
            onClick={() => goToProject(activeIndex + 1)}
            disabled={activeIndex === carouselProjects.length - 1}
            aria-label="Next project"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </section>
  );
}
