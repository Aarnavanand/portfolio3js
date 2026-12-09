import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setChapterProgress, type ChapterId } from '@/lib/chapters';

gsap.registerPlugin(ScrollTrigger);

type ManagedTriggerVars = ScrollTrigger.Vars & { chapterId?: ChapterId };
type ManagedTimelineVars = gsap.TimelineVars & { chapterId?: ChapterId };

let resizeTimer: ReturnType<typeof setTimeout> | undefined;
let refreshListenersInstalled = false;

function getRefreshPriority(trigger: ScrollTrigger.Vars['trigger']) {
  const resolvedElement = typeof trigger === 'string'
    ? document.querySelector<HTMLElement>(trigger)
    : trigger instanceof Element
      ? trigger
      : null;
  const element = resolvedElement?.closest<HTMLElement>('.content-section') ?? resolvedElement as HTMLElement | null;
  if (!element) return 0;

  const sections = Array.from(document.querySelectorAll<HTMLElement>('.content-section'));
  const index = sections.indexOf(element);
  return index < 0 ? 0 : sections.length - index;
}

function withChapterState(vars: ManagedTriggerVars): ScrollTrigger.Vars {
  const { chapterId, ...triggerVars } = vars;
  const { onEnter, onLeave, onEnterBack, onLeaveBack, onUpdate, onRefresh } = triggerVars;
  const update = (self: ScrollTrigger) => {
    if (chapterId) setChapterProgress(chapterId, self.progress, self.isActive);
    onUpdate?.(self);
  };

  return {
    ...triggerVars,
    refreshPriority: triggerVars.refreshPriority ?? getRefreshPriority(triggerVars.trigger),
    onEnter: (self) => {
      if (chapterId) setChapterProgress(chapterId, self.progress, true);
      onEnter?.(self);
    },
    onLeave: (self) => {
      if (chapterId) setChapterProgress(chapterId, 1, false);
      onLeave?.(self);
    },
    onEnterBack: (self) => {
      if (chapterId) setChapterProgress(chapterId, self.progress, true);
      onEnterBack?.(self);
    },
    onLeaveBack: (self) => {
      if (chapterId) setChapterProgress(chapterId, 0, false);
      onLeaveBack?.(self);
    },
    onUpdate: update,
    onRefresh: (self) => {
      if (chapterId) setChapterProgress(chapterId, self.progress, self.isActive);
      onRefresh?.(self);
    },
  };
}

export function managedScrollTrigger(vars: ManagedTriggerVars): ScrollTrigger.Vars {
  const config = withChapterState(vars);
  queueMicrotask(() => ScrollTrigger.sort());
  return config;
}

export function createManagedScrollTrigger(vars: ManagedTriggerVars) {
  const trigger = ScrollTrigger.create(withChapterState(vars));
  ScrollTrigger.sort();
  return trigger;
}

export function createManagedTimeline(vars: ManagedTimelineVars) {
  const { chapterId, ...timelineVars } = vars;
  const scrollTrigger = timelineVars.scrollTrigger as ScrollTrigger.Vars | undefined;
  const timeline = gsap.timeline({
    ...timelineVars,
    ...(scrollTrigger ? { scrollTrigger: withChapterState({ ...scrollTrigger, chapterId }) } : {}),
  });
  if (timeline.scrollTrigger) ScrollTrigger.sort();
  return timeline;
}

export function refreshScrollGeometry() {
  ScrollTrigger.refresh();
}

export function installScrollRefreshListeners() {
  if (refreshListenersInstalled) return () => undefined;
  refreshListenersInstalled = true;

  const refreshAfterFonts = () => {
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
  };
  const refreshAfterProjectImage = (event: Event) => {
    if ((event.target as HTMLElement | null)?.closest?.('.project-grid')) ScrollTrigger.refresh();
  };
  const refreshAfterResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
  };

  refreshAfterFonts();
  document.addEventListener('load', refreshAfterProjectImage, true);
  const projectImages = Array.from(document.querySelectorAll<HTMLImageElement>('.project-grid img'));
  if (projectImages.length > 0 && projectImages.every((image) => image.complete)) ScrollTrigger.refresh();
  window.addEventListener('resize', refreshAfterResize, { passive: true });

  return () => {
    document.removeEventListener('load', refreshAfterProjectImage, true);
    window.removeEventListener('resize', refreshAfterResize);
    clearTimeout(resizeTimer);
    refreshListenersInstalled = false;
  };
}

