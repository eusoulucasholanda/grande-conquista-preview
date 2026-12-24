/* Grande Conquista · comportamento do site (sem dependências).
   Tudo aqui funciona mesmo se a biblioteca de animação falhar. */
(function () {
  'use strict';
  var GC = window.GC || {};
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Utilidades ---------- */
  function buildWhatsAppUrl(message) {
    return 'https://wa.me/' + GC.whatsapp + '?text=' + encodeURIComponent(message);
  }
  // Eventos preparados: só saem se um dia houver consentimento de analytics
  function track(name, params) {
    if (!window.GC_CONSENT_ANALYTICS) return;
    (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name, page_path: location.pathname }, params || {}));
  }
  window.GCtrack = track;
  var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  function onlyDigits(s) { return String(s || '').replace(/\D/g, ''); }

  /* ---------- Preloader: 1ª visita da sessão, nunca espera a página ---------- */
  var pre = document.querySelector('.preloader');
  if (pre) {
    var seen = false;
    try { seen = sessionStorage.getItem('gc-intro') === '1'; sessionStorage.setItem('gc-intro', '1'); } catch (e) {}
    if (seen || reduce) { pre.remove(); }
    else {
      var mobile = window.innerWidth < 768;
      requestAnimationFrame(function () { pre.classList.add('is-on'); });
      var hide = function () { pre.classList.add('is-off'); setTimeout(function () { pre.remove(); }, 320); };
      setTimeout(hide, mobile ? 450 : 760);
      setTimeout(function () { if (pre.isConnected) pre.remove(); }, 1500);
    }
  }

  /* ---------- Header sólido ao rolar ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() { if (header) header.classList.toggle('is-solid', window.scrollY > 64); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu-mobile');
  if (toggle && menu) {
    var closeBtn = menu.querySelector('.menu-close');
    var lastFocus = null;
    var focusables = function () { return menu.querySelectorAll('a[href], button:not([disabled])'); };
    var open = function () {
      lastFocus = document.activeElement;
      menu.classList.add('is-open'); menu.removeAttribute('inert');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden'; if (window.GClenis) window.GClenis.stop();
      if (window.GCmotion && window.GCmotion.menuIn) window.GCmotion.menuIn(menu);
      setTimeout(function () { closeBtn.focus(); }, reduce ? 0 : 60);
    };
    var close = function () {
      menu.classList.remove('is-open'); menu.setAttribute('inert', '');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = ''; if (window.GClenis) window.GClenis.start();
      if (lastFocus) lastFocus.focus();
    };
    toggle.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        var f = focusables(); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Botão "Encontrar meu imóvel" leva o foco à busca ---------- */
  document.querySelectorAll('[data-focus-search]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var form = document.getElementById('busca');
      if (!form) return;
      e.preventDefault();
      var y = form.getBoundingClientRect().top + window.scrollY - (header ? header.offsetHeight : 0) - 24;
      if (window.GClenis) window.GClenis.scrollTo(y, { duration: 0.9 }); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(function () { var s = form.querySelector('select'); if (s) s.focus({ preventScroll: true }); }, reduce ? 0 : 700);
    });
  });

  /* ---------- Busca integrada → catálogo da Chave7 ---------- */
  function buildCatalogUrl(f) {
    var url = new URL(GC.catalog + '/imoveis');
    var supported = GC.filters || [];
    var map = { tipo: f.tipo, bairro: f.bairro, quartos: f.quartos, valorMin: f.precoMin, valorMax: f.precoMax };
    var unsupported = [];
    Object.keys(map).forEach(function (k) {
      if (!map[k]) return;
      if (supported.indexOf(k) === -1) { unsupported.push(k); return; }
      url.searchParams.set(k, map[k]);
    });
    return { url: url.toString(), unsupported: unsupported };
  }
  window.buildCatalogUrl = buildCatalogUrl;
  document.querySelectorAll('form[data-search]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var faixa = (form.faixa.value || '').split('-');
      var r = buildCatalogUrl({ tipo: form.tipo.value, bairro: form.bairro.value, quartos: form.quartos.value, precoMin: faixa[0] || '', precoMax: faixa[1] || '' });
      var warn = form.querySelector('.search-warn');
      if (r.unsupported.length && warn) { warn.hidden = false; }
      track('catalog_search', { section: form.dataset.search });
      window.open(r.url, '_blank', 'noopener');
    });
  });

  /* ---------- Máscara de telefone ---------- */
  document.querySelectorAll('input[type="tel"]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var d = onlyDigits(inp.value).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
      var out = d;
      if (d.length > 2) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
      inp.value = out;
    });
  });

  /* ---------- Formulários que preparam a mensagem do WhatsApp ---------- */
  function setError(field, msg) {
    var wrap = field.closest('.field') || field.closest('.check-wrap');
    var err = wrap && wrap.querySelector('.field-error');
    if (msg) {
      wrap.classList.add('has-error'); field.setAttribute('aria-invalid', 'true');
      if (err) err.textContent = msg;
    } else {
      wrap.classList.remove('has-error'); field.removeAttribute('aria-invalid');
    }
    return !msg;
  }
  var DDD = /^(1[1-9]|2[1247-8]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/;
  function validate(form, moveFocus) {
    var first = null;
    form.querySelectorAll('[data-rule]').forEach(function (f) {
      var rule = f.dataset.rule, v = (f.type === 'checkbox') ? f.checked : f.value.trim(), msg = '';
      if (rule === 'nome' && v.length < 2) msg = 'Informe seu nome.';
      if (rule === 'tel') { var d = onlyDigits(v); if (d.length < 10 || d.length > 11 || !DDD.test(d.slice(0, 2))) msg = 'Informe um telefone com DDD válido.'; }
      if (rule === 'tipo' && !v) msg = 'Selecione o tipo de imóvel.';
      if (rule === 'bairro' && v.length < 2) msg = 'Informe o bairro.';
      if (rule === 'motivo' && !v) msg = 'Selecione o motivo do contato.';
      if (rule === 'aceite' && !v) msg = 'Leia e confirme o aviso de privacidade para continuar.';
      if (!setError(f, msg) && !first) first = f;
    });
    if (first && moveFocus !== false) first.focus();
    return !first;
  }
  document.querySelectorAll('form[data-wa-form]').forEach(function (form) {
    form.querySelectorAll('[data-rule]').forEach(function (f) {
      f.addEventListener(f.type === 'checkbox' || f.tagName === 'SELECT' ? 'change' : 'blur', function () {
        if ((f.closest('.field') || f.closest('.check-wrap')).classList.contains('has-error')) validate(form, false);
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      if (!validate(form)) { status.className = 'form-status'; return; }
      var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
      var kind = form.dataset.waForm, msg;
      if (kind === 'proprietario') {
        msg = 'Olá! Gostaria de anunciar um imóvel com a Grande Conquista.\n\nMeu nome: ' + v('nome') + '\nWhatsApp: ' + v('telefone') + '\nTipo de imóvel: ' + v('tipo') + '\nBairro: ' + v('bairro');
        if (v('valor')) msg += '\nValor pretendido: ' + v('valor');
        if (v('info')) msg += '\nInformações adicionais: ' + v('info');
        track('owner_contact', { section: 'anuncie' });
      } else {
        msg = 'Olá! Gostaria de falar com a equipe da Grande Conquista.\n\nMeu nome: ' + v('nome') + '\nWhatsApp: ' + v('telefone') + '\nMotivo: ' + v('motivo');
        if (v('mensagem')) msg += '\nMensagem: ' + v('mensagem');
        track('whatsapp_click', { section: 'contato', cta_type: 'formulario' });
      }
      var url = buildWhatsAppUrl(msg);
      status.className = 'form-status is-ready';
      status.innerHTML = 'Sua mensagem está pronta. Continue no WhatsApp para enviá-la à nossa equipe. <a href="' + url + '" target="_blank" rel="noopener">Abrir o WhatsApp de novo</a>';
      window.open(url, '_blank', 'noopener');
    });
  });

  /* ---------- Valores em reais nos campos ---------- */
  function parseBRL(s) { var d = onlyDigits(s); return d ? Number(d) / 100 : 0; }
  document.querySelectorAll('input[data-money]').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var d = onlyDigits(inp.value);
      inp.value = d ? brl.format(Number(d) / 100) : '';
    });
  });

  /* ---------- Calculadora de valor a financiar (só no navegador) ---------- */
  var calc = document.querySelector('form[data-calc]');
  if (calc) {
    var out = calc.querySelector('.calc-result');
    var share = calc.querySelector('[name="compartilhar"]');
    var waBtn = document.querySelector('[data-fin-wa]');
    var baseMsg = 'Olá! Gostaria de receber orientação sobre financiamento imobiliário com a Grande Conquista.';
    var last = null;
    var updateWa = function () {
      if (!waBtn) return;
      var m = baseMsg;
      if (last && share && share.checked) m += '\n\nFiz uma estimativa no site:\nValor do imóvel: ' + brl.format(last.imovel) + '\nEntrada: ' + brl.format(last.entrada) + (last.fgts ? '\nFGTS: ' + brl.format(last.fgts) : '') + '\nValor estimado a financiar: ' + brl.format(last.saldo);
      waBtn.href = buildWhatsAppUrl(m);
    };
    calc.addEventListener('submit', function (e) {
      e.preventDefault();
      var imovelEl = calc.elements.imovel, entradaEl = calc.elements.entrada;
      var imovel = Math.round(parseBRL(imovelEl.value) * 100), entrada = Math.round(parseBRL(entradaEl.value) * 100), fgts = Math.round(parseBRL(calc.elements.fgts.value) * 100);
      var ok = setError(imovelEl, imovel > 0 ? '' : 'Informe um valor válido.');
      ok = setError(entradaEl, entrada + fgts > imovel && imovel > 0 ? 'O valor da entrada não pode superar o valor do imóvel.' : '') && ok;
      if (!ok) { out.classList.remove('is-on'); (imovel > 0 ? entradaEl : imovelEl).focus(); last = null; updateWa(); return; }
      var saldo = imovel - entrada - fgts; // centavos, sem erro de ponto flutuante
      out.querySelector('.value').textContent = brl.format(saldo / 100);
      out.classList.add('is-on');
      last = { imovel: imovel / 100, entrada: entrada / 100, fgts: fgts / 100, saldo: saldo / 100 };
      updateWa();
      track('financing_calculation', { section: 'financiamento' });
    });
    if (share) share.addEventListener('change', updateWa);
  }

  /* ---------- Mapa só carrega com clique ---------- */
  document.querySelectorAll('[data-map]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('.map-box');
      var f = document.createElement('iframe');
      f.src = btn.dataset.map; f.title = 'Mapa com a localização da Grande Conquista'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      box.appendChild(f);
      box.querySelector('.map-cover').remove();
      f.focus();
    });
  });

  /* ---------- Filtro local da página Comprar ---------- */
  var chips = document.querySelectorAll('[data-filter]');
  if (chips.length) {
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
        var t = c.dataset.filter, n = 0;
        document.querySelectorAll('.cat-grid .prop-card').forEach(function (card) {
          var show = t === 'todos' || card.dataset.tipo === t;
          card.hidden = !show; if (show) n++;
        });
        var live = document.getElementById('cat-count');
        if (live) live.textContent = n + (n === 1 ? ' imóvel nesta seleção' : ' imóveis nesta seleção');
      });
    });
  }

  /* ---------- Rastreio de cliques em links de contato ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-ev]');
    if (a) track(a.dataset.ev, { section: a.dataset.sec || '', property_reference: a.dataset.ref || undefined });
  });

  /* ---------- WhatsApp flutuante some sobre o rodapé e quando o teclado abre ---------- */
  var fab = document.querySelector('.wa-float');
  var foot = document.querySelector('.site-footer');
  if (fab && foot && 'IntersectionObserver' in window) {
    var footVisible = false, typing = false;
    var sync = function () { fab.classList.toggle('is-hidden', footVisible || typing); };
    new IntersectionObserver(function (en) { footVisible = en[0].isIntersecting; sync(); }).observe(foot);
    document.addEventListener('focusin', function (e) { if (e.target.matches('input, select, textarea')) { typing = window.innerWidth < 1024; sync(); } });
    document.addEventListener('focusout', function () { typing = false; sync(); });
  }

  /* ---------- Se a animação não carregar, nada fica escondido ---------- */
  window.addEventListener('load', function () {
    setTimeout(function () { if (!root.classList.contains('motion-ready')) root.classList.remove('js'); }, 1200);
  });
})();
