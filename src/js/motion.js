/* Grande Conquista · movimento (GSAP + ScrollTrigger, Lenis só com ponteiro fino).
   Se algo aqui falhar, o main.js tira a classe "js" e todo o conteúdo aparece parado. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) { root.classList.remove('js'); return; }

  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });
  var desktop = window.matchMedia('(min-width: 1024px)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EASE = 'expo.out'; // próximo de cubic-bezier(0.22, 1, 0.36, 1)
  var Y = desktop ? 22 : 12;
  var DUR = desktop ? 0.65 : 0.42;
  var STAG = desktop ? 0.08 : 0.04;

  /* ---------- Rolagem suave só no desktop com mouse ---------- */
  if (fine && desktop && window.Lenis) {
    var lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.GClenis = lenis;
    // Âncoras internas passam pelo Lenis, com o desconto do header
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.hasAttribute('data-focus-search')) return;
      var id = a.getAttribute('href').slice(1);
      var el = id && document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -100, duration: 1 });
      el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
    });
  }

  root.classList.add('motion-ready');

  /* ---------- Entrada do hero (foto visível na hora) ---------- */
  var heroBits = ['.hero h1', '.hero .lead', '.hero-ctas', '.hero-trust', '.search-panel'];
  var delays = [0, 0.08, 0.12, 0.12, 0.16];
  heroBits.forEach(function (sel, i) {
    var el = document.querySelector(sel);
    if (!el) return;
    gsap.fromTo(el, { autoAlpha: 0, y: i === 0 ? 14 : 8 }, { autoAlpha: 1, y: 0, duration: i === 0 ? 0.6 : 0.45, delay: delays[i], ease: EASE, clearProps: 'transform' });
  });
  var pageLine = document.querySelector('.page-hero .line');
  if (pageLine) gsap.fromTo(pageLine, { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'expo.inOut', delay: 0.1 });
  var goldFrame = document.querySelector('.hero-media .gold-frame');
  if (goldFrame && desktop) gsap.fromTo(goldFrame, { x: 28, y: -28, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 1.1, delay: 0.2, ease: EASE });

  /* ---------- Galeria horizontal dos imóveis ---------- */
  var gallery = document.querySelector('.gallery');
  if (gallery) {
    var pin = gallery.querySelector('.gallery-pin');
    var track = gallery.querySelector('.gallery-track');
    var bar = gallery.querySelector('.gallery-progress span');
    var count = gallery.querySelector('.gallery-count');
    var cards = track ? track.querySelectorAll('.prop-card') : [];
    var total = cards.length;
    gallery.classList.add('js-horizontal');
    var excess = function () { return Math.max(0, track.scrollWidth - document.documentElement.clientWidth); };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var lastN = 0;
    var tween = gsap.to(track, {
      x: function () { return -excess(); },
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        pin: true,
        start: 'top top',
        end: function () { return '+=' + Math.round(excess() * (desktop ? 1 : 1.15)); },
        scrub: 0.6,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: function (self) {
          if (bar) bar.style.transform = 'scaleX(' + Math.max(0.04, self.progress) + ')';
          var n = Math.min(total, Math.max(1, Math.round(self.progress * (total - 1)) + 1));
          if (count && n !== lastN) { count.textContent = pad(n) + ' / ' + pad(total); lastN = n; }
        }
      }
    });
    // Cards entram com um leve atraso de profundidade ao passar
    if (desktop) {
      cards.forEach(function (card) {
        var img = card.querySelector('.prop-media img');
        if (!img) return;
        gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        gsap.set(img, { scale: 1.12 });
      });
    }
    // Foco por teclado dentro da galeria leva a rolagem até o card
    track.addEventListener('focusin', function (e) {
      var card = e.target.closest('.prop-card, .gallery-end');
      if (!card || !tween.scrollTrigger) return;
      var st = tween.scrollTrigger;
      var ratio = Math.min(1, Math.max(0, (card.offsetLeft - 40) / Math.max(1, excess())));
      var y = st.start + (st.end - st.start) * ratio;
      if (window.GClenis) window.GClenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
    });
  }

  /* ---------- Entradas em lote (uma vez, ao entrar 12%) ---------- */
  ST.batch('.reveal', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.to(els, { autoAlpha: 1, y: 0, duration: DUR, stagger: STAG, ease: EASE, overwrite: true });
    }
  });
  gsap.set('.reveal', { y: Y });

  /* ---------- Cortina das fotos editoriais ---------- */
  gsap.utils.toArray('.img-reveal').forEach(function (box) {
    var curtain = box.querySelector('.curtain');
    var img = box.querySelector('img');
    if (!curtain) return;
    var tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
    tl.to(curtain, { yPercent: -100, duration: desktop ? 0.85 : 0.6, ease: 'expo.inOut' });
    if (img) tl.fromTo(img, { scale: 1.055 }, { scale: 1, duration: 1.1, ease: EASE }, 0);
  });

  /* ---------- Parallax leve ---------- */
  var amp = desktop ? 24 : 12;
  gsap.utils.toArray('[data-parallax]').forEach(function (el) {
    var box = el.closest('[data-parallax-box]') || el.parentElement;
    gsap.fromTo(el, { y: -amp }, { y: amp, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  // Foto do hero no celular desce mais devagar que o texto
  var heroImg = document.querySelector('.hero-media img');
  if (heroImg) {
    gsap.to(heroImg, { yPercent: desktop ? 6 : 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- Linha de ouro dos títulos de seção ---------- */
  gsap.utils.toArray('.referral-line, .owner-line').forEach(function (l) {
    gsap.fromTo(l, { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 0.9, ease: 'expo.inOut', scrollTrigger: { trigger: l, start: 'top 90%', once: true } });
  });

  /* ---------- Blog: leitura, grifo e frases que acendem ---------- */
  var readBar = document.querySelector('.read-bar span');
  var artBody = document.querySelector('.art-body');
  if (readBar && artBody) {
    gsap.to(readBar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: artBody, start: 'top 60%', end: 'bottom bottom', scrub: 0.2 } });
    gsap.utils.toArray('.hl').forEach(function (h) {
      ST.create({ trigger: h, start: 'top 78%', once: true, onEnter: function () { h.classList.add('is-in'); } });
    });
    gsap.utils.toArray('[data-acende]').forEach(function (q) {
      var words = q.textContent.trim().split(/\s+/);
      q.textContent = '';
      var spans = words.map(function (w, i) {
        var s = document.createElement('span');
        s.textContent = w;
        if (i) q.appendChild(document.createTextNode(' '));
        q.appendChild(s);
        return s;
      });
      gsap.fromTo(spans, { opacity: 0.16 }, { opacity: 1, stagger: 0.5, ease: 'none', scrollTrigger: { trigger: q, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } });
    });
    var cover = document.querySelector('.art-cover img');
    if (cover) gsap.fromTo(cover, { scale: 1.1 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.art-cover', start: 'top bottom', end: 'bottom top', scrub: true } });
    var links = document.querySelectorAll('.art-toc a');
    links.forEach(function (a) {
      var sec = document.getElementById(a.getAttribute('href').slice(1));
      if (sec) ST.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', onToggle: function (self) { a.classList.toggle('is-on', self.isActive); } });
    });
  }

  /* ---------- Botões magnéticos (só o conteúdo interno se move) ---------- */
  if (fine) {
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      var inner = btn.querySelector('.btn-inner');
      if (!inner) return;
      var qx = gsap.quickTo(inner, 'x', { duration: 0.26, ease: 'power3.out' });
      var qy = gsap.quickTo(inner, 'y', { duration: 0.26, ease: 'power3.out' });
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        qx(((e.clientX - r.left) / r.width - 0.5) * 8);
        qy(((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      btn.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  }

  /* ---------- API usada pelo main.js ---------- */
  window.GCmotion = {
    menuIn: function (menu) {
      var items = menu.querySelectorAll('nav li, .mobile-extra a, .mobile-menu-foot > *');
      gsap.fromTo(items, { autoAlpha: 0, x: 24 }, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.04, ease: EASE, delay: 0.08, clearProps: 'all' });
    }
  };

  /* ---------- Recalcula depois das fontes e das fotos ---------- */
  ST.sort();
  var refresh = function () { ST.refresh(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener('load', refresh);
})();
