'use client';

import { useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent } from 'react';
import { ArrowUpRight, Check, Copy, Github, Linkedin, LoaderCircle, Mail, Send, Twitter } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  chapterRefreshPriority,
  chapterScrollState,
  chapters,
  resetContactVisit,
  setChapterScroll,
  registerChapterLifecycle,
} from '@/lib/chapters';
import { scrollToSection } from '@/lib/navigation';
import { SectionHeading } from './SectionHeading';

gsap.registerPlugin(ScrollTrigger);

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const contactChapter = chapters.find(({ id }) => id === 'contact');
if (!contactChapter) throw new Error('The Contact chapter is missing from the chapter registry.');
const contactChapterIndex = chapters.findIndex(({ id }) => id === 'contact');

const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/Aarnavanand', icon: Github },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aarnav-anand-aa163728a/', icon: Linkedin },
  { label: 'X', href: 'https://x.com/_aarnavthakur_', icon: Twitter },
];

const REVEAL_SAFETY_SECONDS = 1.5;
const FOCUS_AFTER_SCROLL_MS = 1100;

export function ContactSection({ quickView }: { quickView: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const focusTimer = useRef<number | undefined>(undefined);
  const [visitKey, setVisitKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  useEffect(() => {
    const restartVisit = () => {
      resetContactVisit();
      setVisitKey((key) => key + 1);
    };
    window.addEventListener('contact:visit-reset', restartVisit);
    return () => window.removeEventListener('contact:visit-reset', restartVisit);
  }, []);

  useEffect(() => () => window.clearTimeout(focusTimer.current), []);

  useEffect(() => {
    const section = sectionRef.current;
    const glow = section?.querySelector<HTMLElement>('.contact-glow');
    if (!section || !glow || quickView) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const contactState = chapterScrollState.contact;
    const revealItems = Array.from(section.querySelectorAll<HTMLElement>('[data-reveal]'), (element) => ({
      element,
      blur: element.dataset.reveal === 'blur',
    }));
    const revealElements = revealItems.map(({ element }) => element);
    const unregisterLifecycle = registerChapterLifecycle('contact', {
      enter: () => { section.dataset.chapterActive = 'true'; },
      exit: () => { delete section.dataset.chapterActive; },
    });

    let revealStarted = false;
    let revealFinished = false;
    let revealTimeline: gsap.core.Timeline | undefined;
    let glowTween: gsap.core.Tween | undefined;
    let revealTrigger: ScrollTrigger | undefined;
    let chapterTrigger: ScrollTrigger | undefined;
    let safetyTimer: gsap.core.Tween | undefined;
    let warpTimeline: gsap.core.Timeline | undefined;

    const finishReveal = () => {
      if (revealFinished) return;
      revealFinished = true;
      revealStarted = true;
      revealTimeline?.kill();
      glowTween?.kill();
      revealTrigger?.kill();
      safetyTimer?.kill();
      gsap.set(revealElements, { clearProps: 'opacity,visibility,filter,transform' });
      if (!reducedMotion) gsap.set(glow, { opacity: 0.5, scale: 1 });
    };
    const startReveal = () => {
      if (revealStarted) return;
      revealStarted = true;
      revealTimeline?.play();
      glowTween?.play();
      safetyTimer = gsap.delayedCall(REVEAL_SAFETY_SECONDS, finishReveal);
    };
    const isAtPageEnd = () => window.scrollY >= ScrollTrigger.maxScroll(window) - 4;
    const ensureVisibleAtPageEnd = () => {
      if (isAtPageEnd()) finishReveal();
    };
    const triggerWarp = () => {
      if (reducedMotion || contactState.warped) return;
      contactState.warped = true;
      warpTimeline?.kill();
      warpTimeline = gsap.timeline()
        .to(contactState, { warp: 0.6, duration: 0.3, ease: 'expo.out' })
        .to(contactState, { warp: 0, duration: 0.3, ease: 'power3.inOut' });
    };
    const updateChapterState = (active: boolean, progress: number) => {
      contactState.active = active;
      contactState.progress = progress;
      if (!active) {
        delete section.dataset.chapterActive;
        return;
      }
      section.dataset.chapterActive = 'true';
      setChapterScroll(contactChapterIndex, progress);
      if (progress >= 0.6) startReveal();
      if (progress >= 1) triggerWarp();
    };
    const arrivedMidOrAtEnd = section.getBoundingClientRect().top <= window.innerHeight * 0.85 || isAtPageEnd();

    const setup = gsap.context(() => {
      revealTimeline = gsap.timeline({ paused: true, onComplete: finishReveal });
      if (reducedMotion) {
        revealTimeline.fromTo(revealElements, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'none' });
      } else {
        revealItems.forEach(({ element, blur }, index) => {
          revealTimeline?.fromTo(
            element,
            blur ? { autoAlpha: 0, y: 20, filter: 'blur(8px)' } : { autoAlpha: 0, y: 20 },
            {
              autoAlpha: 1,
              y: 0,
              ...(blur ? { filter: 'blur(0px)' } : {}),
              duration: 0.7,
              ease: 'expo.out',
              clearProps: 'filter,transform',
            },
            index * 0.06,
          );
        });
        glowTween = gsap.fromTo(
          glow,
          { opacity: 0, scale: 0.96 },
          { opacity: 0.5, scale: 1, duration: 0.9, ease: 'expo.out', paused: true },
        );
      }

      if (arrivedMidOrAtEnd) {
        contactState.warped = true;
        finishReveal();
      } else {
        revealTrigger = ScrollTrigger.create({
          trigger: section,
          start: 'top 85%',
          once: true,
          onEnter: startReveal,
          onRefresh: ensureVisibleAtPageEnd,
        });
      }

      chapterTrigger = ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'bottom bottom',
        refreshPriority: chapterRefreshPriority('contact'),
        onToggle: (self) => updateChapterState(self.isActive || self.progress >= 1, self.progress),
        onUpdate: (self) => updateChapterState(self.isActive || self.progress >= 1, self.progress),
        onLeave: () => updateChapterState(true, 1),
        onLeaveBack: () => setChapterScroll(contactChapterIndex - 1, 1),
      });
    }, section);

    window.addEventListener('scroll', ensureVisibleAtPageEnd, { passive: true });
    ScrollTrigger.addEventListener('refresh', ensureVisibleAtPageEnd);

    return () => {
      window.removeEventListener('scroll', ensureVisibleAtPageEnd);
      ScrollTrigger.removeEventListener('refresh', ensureVisibleAtPageEnd);
      setup.revert();
      chapterTrigger?.kill();
      safetyTimer?.kill();
      warpTimeline?.kill();
      unregisterLifecycle();
      contactState.warp = 0;
      updateChapterState(false, 0);
    };
  }, [quickView, visitKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    setMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.error ?? 'Unable to send your message.');
      form.reset();
      setStatus('sent');
      setMessage("Message sent. I'll reply soon.");
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  }

  async function copyEmail() {
    if (!contactEmail) return;

    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }

  function focusContactForm(event: ReactMouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    scrollToSection('contact-form');
    window.clearTimeout(focusTimer.current);
    focusTimer.current = window.setTimeout(() => {
      formRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
    }, FOCUS_AFTER_SCROLL_MS);
  }

  return (
    <section id="contact" ref={sectionRef} className="content-section contact-section scroll-mt-24">
      <SectionHeading
        chapterId="contact"
        className="contact-heading"
        eyebrow="EXPANSION"
        title={
          <>
            <span className="contact-word" data-reveal="blur">What's</span>{' '}
            <span className="contact-word contact-accent" data-reveal="blur">next?</span>
          </>
        }
        description="Open to SDE-1 roles in Delhi NCR (Noida, Gurgaon) or remote."
      />
      <div className="contact-layout" data-reveal="fade">
        <span className="contact-glow" data-glow aria-hidden="true" />
        <div className="contact-direct">
          <span className="contact-icon"><Mail size={21} aria-hidden="true" /></span>
          <h3>Let's make what's next.</h3>
          <p>For an opportunity, a collaboration, or a thoughtful hello.</p>
          <a className="button button-primary magnetic-button contact-talk-button" data-reveal="fade" href="#contact-form" onClick={focusContactForm}>
            <span>Let's talk</span> <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          {contactEmail ? (
            <div className="contact-email-row" data-reveal="fade">
              <a className="text-link contact-email" href={`mailto:${contactEmail}`}>{contactEmail}</a>
              <button className="contact-copy-button" type="button" onClick={copyEmail}>
                {copyStatus === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copyStatus === 'copied' ? 'Copied' : 'Copy email'}
              </button>
              <span className="contact-copy-status" role="status" aria-live="polite">
                {copyStatus === 'error' ? 'Unable to copy email. Please copy it manually.' : ''}
              </span>
            </div>
          ) : process.env.NODE_ENV === 'development' ? (
            <p className="muted-copy">Set <code>NEXT_PUBLIC_CONTACT_EMAIL</code> to show a direct email.</p>
          ) : null}
          <div className="social-links contact-social-links" data-reveal="fade" role="group" aria-label="Social profiles">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                <Icon size={18} aria-hidden="true" />
              </a>
            ))}
          </div>
          <a className="resume-link" data-reveal="fade" href="/resume.pdf" download>
            Download resume <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
        <form id="contact-form" ref={formRef} className="contact-form" onSubmit={handleSubmit}>
          <label>
            <span data-reveal="blur">Your name</span>
            <input name="name" autoComplete="name" required maxLength={100} data-reveal="fade" />
          </label>
          <label>
            <span data-reveal="blur">Email address</span>
            <input name="email" type="email" autoComplete="email" required maxLength={254} data-reveal="fade" />
          </label>
          <label>
            <span data-reveal="blur">Subject</span>
            <input name="subject" required maxLength={160} data-reveal="fade" />
          </label>
          <label className="contact-message-field">
            <span data-reveal="blur">Message</span>
            <textarea name="message" rows={5} required maxLength={4000} data-reveal="fade" />
          </label>
          <label className="honeypot" aria-hidden="true">
            <span>Leave this field empty</span><input name="company" tabIndex={-1} autoComplete="off" />
          </label>
          <button className="button button-primary magnetic-button" data-reveal="fade" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />}
            {status === 'sending' ? 'Sending…' : 'Send message'}
          </button>
          <p className={`form-message form-message-${status}`} role={status === 'error' ? 'alert' : 'status'} aria-live="polite">
            {message}
          </p>
        </form>
      </div>
    </section>
  );
}
