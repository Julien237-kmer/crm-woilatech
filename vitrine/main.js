/* WoilaTech — vitrine : animations & interactions */
(function () {
  'use strict';
  var root = document.documentElement;

  // Filet de sécurité : si les libs manquent, tout reste visible
  if (typeof gsap === 'undefined') { root.classList.remove('js'); return; }

  // Année footer
  var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();

  // ── Icônes (lucide-style) injectées dans les cartes ──
  var ICONS = {
    users:  '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    kanban: '<path d="M6 5v11"/><path d="M12 5v6"/><path d="M18 5v14"/>',
    check:  '<path d="M11 3 8 6 6.5 4.5"/><path d="M20 6H10"/><path d="M20 12H10"/><path d="M20 18H10"/><path d="m4 12 1.5 1.5L8 11"/><path d="m4 18 1.5 1.5L8 17"/>',
    chat:   '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
    chart:  '<path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="13" width="3" height="4" rx="1"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'
  };
  document.querySelectorAll('[data-ico]').forEach(function (el) {
    var k = el.getAttribute('data-ico');
    if (ICONS[k]) el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</svg>';
  });

  gsap.registerPlugin(ScrollTrigger);

  // ── Scroll fluide (Lenis) synchronisé avec ScrollTrigger ──
  var lenis = null;
  if (typeof Lenis !== 'undefined' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  // ── Liens d'ancrage → scroll animé ──
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -70 });
      else t.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // ── Nav : état "scrolled" ──
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ── Hero : révélation de l'accroche mot à mot ──
  gsap.set('[data-word]', { yPercent: 108, opacity: 0 });
  gsap.set('.hero-copy [data-reveal]', { y: 20 });
  var intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
  intro.to('[data-word]', { yPercent: 0, opacity: 1, duration: 0.95, stagger: 0.11 }, 0.15)
       .to('.hero-copy [data-reveal]', { y: 0, opacity: 1, duration: 0.7, stagger: 0.09 }, 0.5);

  // ── Maquette produit : entrée + flottement ──
  gsap.from('[data-mock] .mock-card, [data-mock] .mock-float', {
    opacity: 0, y: 34, scale: 0.96, duration: 1, stagger: 0.14, ease: 'power3.out', delay: 0.35
  });
  var floats = [['.mock-kpis', 0], ['.mock-pipe', -2], ['.mock-toast', -3.4]];
  floats.forEach(function (f) {
    gsap.to(f[0], { y: -12, duration: 5.5, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: f[1] });
  });

  // ── Révélations au scroll ──
  gsap.utils.toArray('[data-reveal]').forEach(function (el) {
    if (el.closest('.hero-copy')) return; // déjà animé par l'intro
    gsap.set(el, { y: 28 });
    gsap.to(el, {
      y: 0, opacity: 1, duration: 0.85, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 86%' }
    });
  });

  // ── Compteurs animés ──
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var end = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: function () {
        var o = { v: 0 };
        gsap.to(o, { v: end, duration: 1.5, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
      }
    });
  });
})();
