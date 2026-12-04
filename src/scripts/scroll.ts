import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const lenis = new Lenis({ anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Each menu card settles back as the next one is laid on top.
  const cards = gsap.utils.toArray<HTMLElement>('.card');
  cards.slice(0, -1).forEach((card, i) => {
    gsap.to(card, {
      scale: 0.92,
      filter: 'brightness(0.65)',
      ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top 65%', end: 'top 15%', scrub: true },
    });
  });
}
