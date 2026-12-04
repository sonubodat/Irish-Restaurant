import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Entrance on the first screen, then headings and rows arrive as they are reached. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  if (document.querySelector('.signboard') && scrollY < 50) {
    gsap
      .timeline({ defaults: { ease: 'power3.out' } })
      .from('.signboard span[aria-hidden]', { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.07 })
      .from('#stage', { y: 90, autoAlpha: 0, duration: 1.1 }, 0.15)
      .from('.tagline, .hero-actions .button', { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, 0.6);
  }
  gsap.utils.toArray<HTMLElement>('.panel:not(.hero) > *, .solid h2, .events p, .items > li, .fascia').forEach((el) => {
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
}
