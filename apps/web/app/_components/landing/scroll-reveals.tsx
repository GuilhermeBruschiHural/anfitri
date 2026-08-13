'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Anima os elementos `.reveal-up` (fade + subida) quando entram na viewport, via
 * GSAP ScrollTrigger. Respeita prefers-reduced-motion (não anima; elementos ficam
 * visíveis por padrão no CSS). Client-only.
 */
export function ScrollReveals() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const els = gsap.utils.toArray<HTMLElement>('.reveal-up');
    const tweens = els.map((el, i) =>
      gsap.fromTo(
        el,
        { opacity: 0, y: 42 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          delay: (i % 4) * 0.05,
          scrollTrigger: { trigger: el, start: 'top 88%' },
        },
      ),
    );
    return () => {
      tweens.forEach((t) => t.scrollTrigger?.kill());
    };
  }, []);
  return null;
}
