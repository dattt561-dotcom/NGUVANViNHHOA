/* Physics Hub 6.2.5.43 — GSAP + Lenis motion system
 * Progressive enhancement: native scroll and native interactions remain the fallback.
 */
(function () {
  'use strict';
  const state = { lenis: null, ticker: null, ready: false, reduced: false, lastTab: null, observers: [] };
  const mediaReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const mediaFine = window.matchMedia ? window.matchMedia('(pointer: fine)') : { matches: true };

  function gsapReady() { return !!(window.gsap && typeof window.gsap.to === 'function'); }
  function triggerReady() { return !!(window.ScrollTrigger && gsapReady()); }
  function cleanLenis() {
    if (state.ticker && gsapReady()) { try { gsap.ticker.remove(state.ticker); } catch (_) {} }
    state.ticker = null;
    if (state.lenis) { try { state.lenis.destroy(); } catch (_) {} }
    state.lenis = null;
    document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped', 'lenis-scrolling', 'lenis-smooth-touch');
  }
  function initLenis() {
    if (!window.Lenis || !gsapReady() || mediaReduced.matches || state.lenis) return false;
    try {
      if (triggerReady()) gsap.registerPlugin(ScrollTrigger);
      state.lenis = new window.Lenis({
        autoRaf: false,
        smoothWheel: !!mediaFine.matches,
        syncTouch: false,
        touchMultiplier: 1,
        wheelMultiplier: 0.92,
        lerp: 0.095,
        duration: 1.05,
        anchors: { offset: -72, onComplete: function () { if (triggerReady()) ScrollTrigger.refresh(); } },
        prevent: function (node) { return !!(node && node.closest && node.closest('[data-lenis-prevent], .overflow-y-auto, .custom-scrollbar, .modal-backdrop, .exam-overlay')); }
      });
      state.lenis.on('scroll', function () { if (triggerReady()) ScrollTrigger.update(); });
      state.ticker = function (time) { if (state.lenis) state.lenis.raf(time * 1000); };
      gsap.ticker.add(state.ticker);
      gsap.ticker.lagSmoothing(0);
      state.ready = true;
      return true;
    } catch (err) {
      console.warn('[Physics Hub Motion] Lenis fallback to native scroll:', err);
      cleanLenis();
      return false;
    }
  }
  function animateTab(tab) {
    if (!tab || !gsapReady() || mediaReduced.matches || tab === state.lastTab) return;
    state.lastTab = tab;
    try {
      gsap.killTweensOf(tab);
      gsap.fromTo(tab, { y: 9, autoAlpha: 0.82 }, { y: 0, autoAlpha: 1, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity,visibility' });
      if (triggerReady()) requestAnimationFrame(function () { ScrollTrigger.refresh(); });
    } catch (_) {}
  }
  function initScrollScenes() {
    if (!triggerReady() || mediaReduced.matches) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      const targets = gsap.utils.toArray('[data-gsap-reveal], #features .feature-card, #workflow .workflow-card, #trust .trust-card');
      targets.forEach(function (el) {
        if (el.dataset.hvGsapReady) return;
        el.dataset.hvGsapReady = '1';
        gsap.fromTo(el, { y: 20, autoAlpha: 0.25 }, {
          y: 0, autoAlpha: 1, duration: 0.62, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        });
      });
      const introTitle = document.querySelector('.intro-content .title-3d');
      if (introTitle && !introTitle.dataset.hvGsapReady) {
        introTitle.dataset.hvGsapReady = '1';
        gsap.fromTo(introTitle, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, delay: 0.12, ease: 'power3.out', clearProps: 'all' });
      }
    } catch (err) { console.warn('[Physics Hub Motion] Scroll scenes:', err); }
  }
  function observeTabs() {
    const app = document.getElementById('appShell') || document.body;
    const mo = new MutationObserver(function (records) {
      for (const r of records) {
        if (r.type !== 'attributes' || r.attributeName !== 'class') continue;
        const el = r.target;
        if (el.classList && el.classList.contains('tab-content') && !el.classList.contains('hidden')) { animateTab(el); break; }
      }
    });
    mo.observe(app, { subtree: true, attributes: true, attributeFilter: ['class'] });
    state.observers.push(mo);
  }
  function observeVisibility() {
    document.addEventListener('visibilitychange', function () {
      if (!state.lenis) return;
      if (document.hidden) state.lenis.stop(); else state.lenis.start();
    });
    window.addEventListener('pageshow', function () { if (state.lenis && !document.hidden) state.lenis.start(); });
    window.addEventListener('pagehide', function () { if (state.lenis) state.lenis.stop(); });
  }
  function onMotionPreferenceChange() {
    if (mediaReduced.matches) {
      cleanLenis();
      if (gsapReady()) { try { gsap.globalTimeline.timeScale(1); } catch (_) {} }
    } else {
      initLenis();
      initScrollScenes();
    }
  }
  function boot() {
    initLenis();
    initScrollScenes();
    observeTabs();
    observeVisibility();
    if (mediaReduced.addEventListener) mediaReduced.addEventListener('change', onMotionPreferenceChange);
    if (mediaFine.addEventListener) mediaFine.addEventListener('change', function () { cleanLenis(); initLenis(); });
    state.ready = true;
    window.dispatchEvent(new CustomEvent('hv:motion-ready', { detail: { lenis: !!state.lenis, gsap: gsapReady() } }));
  }
  window.HVMotion = {
    get lenis() { return state.lenis; },
    get ready() { return state.ready; },
    get reducedMotion() { return !!mediaReduced.matches; },
    scrollTo: function (target, options) {
      if (state.lenis) return state.lenis.scrollTo(target, options || {});
      if (typeof target === 'string') { const el = document.querySelector(target); if (el) el.scrollIntoView({ behavior: mediaReduced.matches ? 'auto' : 'smooth' }); }
      else if (target && target.scrollIntoView) target.scrollIntoView({ behavior: mediaReduced.matches ? 'auto' : 'smooth' });
    },
    refresh: function () { if (triggerReady()) ScrollTrigger.refresh(); },
    destroy: cleanLenis
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
})();
