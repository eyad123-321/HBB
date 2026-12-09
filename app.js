/* HBB public site behavior: nav, reveals, and application form. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => Array.from(r.querySelectorAll(s));

  const header = $('site-header');
  const toggle = $('nav-toggle');
  const nav = $('site-nav');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- header / nav ---------- */
  const onScroll = () => { if (header) header.classList.toggle('scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { if (window.innerWidth > 760) openNav(false); syncActiveNav(); }, { passive: true });
  onScroll();

  function openNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  }
  if (toggle) toggle.addEventListener('click', () => openNav(toggle.getAttribute('aria-expanded') !== 'true'));
  if (nav) qa('a', nav).forEach(a => a.addEventListener('click', () => openNav(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openNav(false); });
  document.addEventListener('click', (e) => {
    if (!toggle || !nav) return;
    if (toggle.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) openNav(false);
  });

  /* ---------- active nav ---------- */
  const sectionLinks = qa('.site-nav a[href^="#"]');
  const sectionTargets = sectionLinks
    .map(a => { try { return q(a.getAttribute('href')); } catch { return null; } })
    .filter(Boolean);
  let activeNavId = '';
  let navTicking = false;
  function syncActiveNav() {
    let id = '';
    const y = window.scrollY + 140;
    sectionTargets.forEach(sec => { if (sec.offsetTop <= y) id = '#' + sec.id; });
    if (id === activeNavId) return;
    activeNavId = id;
    sectionLinks.forEach(a => {
      const active = a.getAttribute('href') === id;
      a.classList.toggle('is-active', active);
      if (active && !a.classList.contains('nav-cta')) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current');
    });
  }
  function requestNavSync() {
    if (navTicking) return;
    navTicking = true;
    window.requestAnimationFrame(() => { navTicking = false; syncActiveNav(); });
  }
  window.addEventListener('scroll', requestNavSync, { passive: true });
  window.addEventListener('resize', requestNavSync, { passive: true });
  window.addEventListener('load', syncActiveNav);

  /* ---------- hero tilt (subtle, reduced-motion aware) ---------- */
  const heroCard = q('.hero-glass-card');
  const heroVisual = q('.hero-visual');
  if (heroCard && heroVisual && !reduceMotion.matches && window.matchMedia('(pointer:fine)').matches) {
    let tiltTicking = false;
    heroVisual.addEventListener('pointermove', (e) => {
      if (tiltTicking) return;
      tiltTicking = true;
      const ev = { x: e.clientX, y: e.clientY };
      window.requestAnimationFrame(() => {
        tiltTicking = false;
        const r = heroVisual.getBoundingClientRect();
        const x = (ev.x - r.left) / r.width - 0.5;
        const y = (ev.y - r.top) / r.height - 0.5;
        heroCard.style.transform = 'perspective(1200px) rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg) translateY(-2px)';
      });
    });
    heroVisual.addEventListener('pointerleave', () => { heroCard.style.transform = ''; });
  }

  /* ---------- reveal ---------- */
  const revealEls = qa('[data-reveal], [data-reveal-stagger]');
  function revealNow(el) { el.classList.add('is-visible'); }
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach(revealNow);
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { revealNow(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  }
  // hero elements: reveal immediately on load for a calm entrance
  window.addEventListener('load', () => {
    qa('.hero [data-reveal]').forEach((el, i) => {
      if (reduceMotion.matches) { revealNow(el); return; }
      setTimeout(() => revealNow(el), 100 + i * 120);
    });
  });

  /* ---------- form ---------- */
  const form = $('apply-form');
  if (!form) return;
  const steps = qa('.form-step', form);
  const total = steps.length;
  const btnNext = $('btn-next');
  const btnBack = $('btn-back');
  const btnSubmit = $('btn-submit');
  const progress = $('form-progress-bar');
  const stepCurrent = $('step-current');
  const stepTotal = $('step-total');
  const feedback = $('form-feedback');
  const success = $('form-success');
  const successMeta = $('success-meta');
  const motivation = $('motivation');
  const motivationCount = $('motivation-count');

  let current = 1;
  if (stepTotal) stepTotal.textContent = String(total);

  function showStep(n) {
    current = Math.max(1, Math.min(total, n));
    steps.forEach((s) => s.classList.toggle('is-active', Number(s.dataset.step) === current));
    if (stepCurrent) stepCurrent.textContent = String(current);
    if (progress) progress.style.width = ((current / total) * 100) + '%';
    if (btnBack) btnBack.disabled = current === 1;
    if (btnNext) btnNext.classList.toggle('is-hidden', current === total);
    if (btnSubmit) btnSubmit.classList.toggle('is-visible', current === total);
    clearFeedback();
  }

  function clearFeedback() {
    if (!feedback) return;
    feedback.textContent = '';
    feedback.className = 'form-feedback';
  }
  function showFeedback(msg, type) {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.className = 'form-feedback is-' + (type || 'error');
  }

  function setError(id, msg) {
    const el = $(id);
    const input = id.replace('err-', '');
    const field = $(input);
    if (el) el.textContent = msg || '';
    if (field) field.classList.toggle('has-error', !!msg);
  }
  function clearError(name) { setError('err-' + name, ''); }

  function value(name) { const el = form.elements.namedItem(name); return el ? String(el.value).trim() : ''; }
  function checked(name) { const el = form.elements.namedItem(name); return !!(el && el.checked); }

  function getSkills() {
    const picked = qa('input[name="skill"]:checked', form).map(i => i.value);
    const other = value('skillOther');
    if (other) picked.push(other);
    return [...new Set(picked)].join(', ');
  }

  function validateStep(step) {
    let ok = true;
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const urlRe = /^https?:\/\/.+/i;

    if (step === 1) {
      const fullName = value('fullName');
      const email = value('email');
      const age = value('age');
      const country = value('country');
      if (fullName.length < 2) { setError('err-fullName', 'Please enter your full name.'); ok = false; } else clearError('fullName');
      if (!emailRe.test(email)) { setError('err-email', 'Please enter a valid email address.'); ok = false; } else clearError('email');
      const ageN = Number(age);
      if (!age || !Number.isInteger(ageN) || ageN < 13 || ageN > 120) { setError('err-age', 'Please enter a valid age.'); ok = false; } else clearError('age');
      if (country.length < 2) { setError('err-country', 'Please enter your country or location.'); ok = false; } else clearError('country');
    }

    if (step === 2) {
      const skills = getSkills();
      const level = value('experienceLevel');
      if (skills.length < 2) { setError('err-skills', 'Please choose at least one skill or interest.'); ok = false; } else clearError('skills');
      if (!level) { setError('err-experienceLevel', 'Please select your experience level.'); ok = false; } else clearError('experienceLevel');
    }

    if (step === 3) {
      const motivationVal = value('motivation');
      const portfolio = value('portfolio');
      const consent = checked('consent');
      if (motivationVal.length < 20) { setError('err-motivation', 'Please write a bit more (at least 20 characters).'); ok = false; }
      else if (motivationVal.length > 1200) { setError('err-motivation', 'Please keep this under 1200 characters.'); ok = false; }
      else clearError('motivation');
      if (portfolio && !urlRe.test(portfolio)) { setError('err-portfolio', 'Please enter a valid URL starting with https://'); ok = false; } else clearError('portfolio');
      if (!consent) { setError('err-consent', 'Please agree so we can contact you about your application.'); ok = false; } else clearError('consent');
    }
    return ok;
  }

  function focusFirstError(step) {
    const stepEl = q('.form-step[data-step="' + step + '"]', form);
    if (!stepEl) return;
    const invalid = q('.has-error, [aria-invalid="true"]', stepEl) || q('.field-error:not(:empty)', stepEl);
    if (invalid) {
      const input = invalid.classList.contains('field-input') ? invalid : invalid.closest('.field')?.querySelector('input,select,textarea');
      if (input && input.focus) input.focus({ preventScroll: false });
    }
  }

  // clear errors on input
  qa('input, select, textarea', form).forEach((el) => {
    el.addEventListener('input', () => {
      const name = el.name === 'skill' || el.name === 'skillOther' ? 'skills' : el.name;
      clearError(name);
      clearFeedback();
    });
    el.addEventListener('change', () => {
      const name = el.name === 'skill' || el.name === 'skillOther' ? 'skills' : el.name;
      clearError(name);
      clearFeedback();
    });
  });

  if (motivation && motivationCount) {
    const updateCount = () => { motivationCount.textContent = motivation.value.length + ' / 1200'; };
    motivation.addEventListener('input', updateCount);
    updateCount();
  }

  if (btnNext) btnNext.addEventListener('click', () => {
    if (!validateStep(current)) { focusFirstError(current); return; }
    showStep(current + 1);
    const card = q('.apply-form');
    if (card) {
      const top = card.getBoundingClientRect().top + window.scrollY - 100;
      if (top < window.scrollY) window.scrollTo({ top, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
  });
  if (btnBack) btnBack.addEventListener('click', () => showStep(current - 1));

  /* ---------- submit ---------- */
  function getPayload() {
    return {
      fullName: value('fullName'),
      email: value('email'),
      age: value('age'),
      country: value('country'),
      skills: getSkills(),
      experienceLevel: value('experienceLevel'),
      motivation: value('motivation'),
      portfolio: value('portfolio'),
      consent: checked('consent'),
      company: value('company') // honeypot
    };
  }

  function isAppsScript(base) {
    return /script\.google\.com\/macros\/s\//i.test(base || '') || /\/exec(\?|$)/i.test(base || '');
  }
  async function postJson(base, path, payload) {
    if (isAppsScript(base)) {
      // Apps Script web app: single endpoint, action in body. Use text/plain body to avoid CORS preflight issues.
      const res = await fetch(base, { method: 'POST', body: JSON.stringify(payload) });
      const text = await res.text();
      let data = null;
      try { data = JSON.parse(text); } catch (e) { data = null; }
      return { res, data, rawText: text };
    }
    const res = await fetch(base.replace(/\/$/, '') + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  }

  async function submitApplication(e) {
    e.preventDefault();
    clearFeedback();
    // validate all steps (in case user jumped)
    for (let s = 1; s <= total; s++) {
      if (!validateStep(s)) { showStep(s); focusFirstError(s); showFeedback('Please fix the highlighted fields before sending.', 'error'); return; }
    }

    const conn = backendReady();
    if (!conn.ok) {
      updateConnectionNote();
      showFeedback(conn.reason === 'local-on-remote'
        ? 'Live submissions are not connected on this published site yet. No information was submitted.'
        : 'Applications are not connected to the live backend yet. Please try again after the HBB backend is configured (no information was submitted).', 'error');
      return;
    }
    const payload = getPayload();

    // Honeypot: do not block genuine users client-side (autofill can populate hidden fields).
    // Backend also enforces honeypot; we still send the field.

    btnSubmit.classList.add('is-loading');
    btnSubmit.disabled = true;
    showFeedback('Sending your application...', 'info');

    try {
      const { res, data } = await postJson(conn.base, '/api/applications', Object.assign({ action: 'submitApplication' }, payload));
      const appsScript = isAppsScript(conn.base);

      // Never treat non-JSON/ambiguous Apps Script responses as success.
      if (appsScript && (!data || typeof data !== 'object' || Array.isArray(data))) {
        throw new Error('invalid_server_response');
      }
      if ((!appsScript && !res.ok) || (data && data.ok === false)) {
        const err = data && (data.error || data.message) || 'submit_failed';
        if (res.status === 409 || err === 'duplicate_submission') {
          showFeedback('We already received an application from this email recently. If you need to update it, just reply when we contact you.', 'error');
          return;
        }
        if ((res.status === 400 || err === 'validation_error') && data && data.details && typeof data.details === 'object') {
          // map server field errors
          const map = { fullName: 'fullName', email: 'email', age: 'age', country: 'country', skills: 'skills', experienceLevel: 'experienceLevel', motivation: 'motivation', portfolio: 'portfolio', consent: 'consent' };
          let firstStep = null;
          Object.keys(data.details).forEach((k) => { if (map[k]) setError('err-' + map[k], data.details[k]); });
          if (data.details.fullName || data.details.email || data.details.age || data.details.country) firstStep = 1;
          else if (data.details.skills || data.details.experienceLevel) firstStep = 2;
          else firstStep = 3;
          showStep(firstStep);
          showFeedback('Please review the highlighted fields.', 'error');
          return;
        }
        if (res.status === 429 || err === 'rate_limited') { showFeedback('Too many attempts right now. Please wait a few minutes and try again.', 'error'); return; }
        throw new Error(err);
      }

      // success (only after real backend confirmation)
      if (!data || data.ok !== true) throw new Error('submit_not_confirmed');
      form.hidden = true;
      form.reset();
      if (successMeta) {
        const ref = data && data.application && data.application.id ? String(data.application.id).slice(0, 8).toUpperCase() : '';
        successMeta.textContent = ref ? 'Reference: ' + ref : '';
      }
      if (success) {
        success.hidden = false;
        success.focus({ preventScroll: false });
        const top = success.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
      clearFeedback();
    } catch (err) {
      console.error('HBB application submit failed:', err);
      showFeedback('We could not send your application right now. Please check your connection and try again. No information was saved.', 'error');
    } finally {
      btnSubmit.classList.remove('is-loading');
      btnSubmit.disabled = false;
    }
  }

  form.addEventListener('submit', submitApplication);

  // reset
  const btnReset = $('btn-reset');
  if (btnReset) btnReset.addEventListener('click', () => {
    form.reset();
    qa('.field-error').forEach(el => { el.textContent = ''; });
    qa('.has-error').forEach(el => el.classList.remove('has-error'));
    clearFeedback();
    if (motivationCount) motivationCount.textContent = '0 / 1200';
    showStep(1);
    if (success) success.hidden = true;
    form.hidden = false;
    const top = form.getBoundingClientRect().top + window.scrollY - 100;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  });

  // footer year
  const year = $('footer-year');
  if (year) year.textContent = String(new Date().getFullYear());

  // connection status note (no fake submission)
  const connNote = $('form-connection-note');
  function isLocalApi(base) {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(base || '');
  }
  function backendReady() {
    const cfg = window.HBB_CONFIG || {};
    const base = (cfg.API_BASE || '').replace(/\/$/, '');
    const accepting = cfg.ACCEPTING_APPLICATIONS !== false;
    if (!base || !accepting) return { ok: false, base };
    // Prevent a static GitHub Pages deployment from trying to submit to someone's localhost.
    const host = location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1' && isLocalApi(base)) return { ok: false, base, reason: 'local-on-remote' };
    return { ok: true, base };
  }
  function updateConnectionNote() {
    if (!connNote) return;
    const state = backendReady();
    if (!state.ok) {
      connNote.className = 'form-connection-note is-warn';
      connNote.textContent = state.reason === 'local-on-remote'
        ? 'Live submissions are not connected on this published site yet. The form will be enabled after the secure backend/Google database is configured. No information is submitted.'
        : 'Live submissions are not connected yet. This form will be enabled after the secure backend/Google database is configured.';
    } else {
      connNote.className = 'form-connection-note is-ok';
      connNote.textContent = 'Applications are sent securely to the HBB backend.';
    }
  }
  updateConnectionNote();

  showStep(1);

  /* ---------- contact form ---------- */
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const cFeedback = document.getElementById('contact-feedback');
    const cSuccess = document.getElementById('contact-success');
    const cSubmit = document.getElementById('contact-submit');
    const cFields = {
      name: document.getElementById('contactName'),
      email: document.getElementById('contactEmail'),
      subject: document.getElementById('contactSubject'),
      message: document.getElementById('contactMessage'),
      website: document.getElementById('contactWebsite')
    };
    function cSetError(id, msg) {
      const el = document.getElementById(id);
      const input = el ? el.previousElementSibling : null;
      if (el) el.textContent = msg || '';
      if (input && input.classList) input.classList.toggle('has-error', !!msg);
    }
    function cClear() {
      ['err-contactName','err-contactEmail','err-contactSubject','err-contactMessage'].forEach(function(id){ cSetError(id,''); });
      if (cFeedback) { cFeedback.textContent = ''; cFeedback.className = 'form-feedback'; }
    }
    function cShow(msg, type) {
      if (!cFeedback) return;
      cFeedback.textContent = msg;
      cFeedback.className = 'form-feedback is-' + (type || 'info');
    }
    function cValidate() {
      cClear();
      let ok = true;
      const name = (cFields.name.value || '').trim();
      const email = (cFields.email.value || '').trim().toLowerCase();
      const subject = (cFields.subject.value || '').trim();
      const message = (cFields.message.value || '').trim();
      if (name.length < 2 || name.length > 80) { cSetError('err-contactName', 'Enter your full name (2-80 characters).'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) { cSetError('err-contactEmail', 'Enter a valid email address.'); ok = false; }
      if (subject.length < 3 || subject.length > 120) { cSetError('err-contactSubject', 'Enter a subject (3-120 characters).'); ok = false; }
      if (message.length < 10 || message.length > 2000) { cSetError('err-contactMessage', 'Please write a message (10-2000 characters).'); ok = false; }
      return { ok: ok, data: { name: name, email: email, subject: subject, message: message, website: (cFields.website.value || '').trim() } };
    }
    contactForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      const v = cValidate();
      if (!v.ok) { cShow('Please fix the highlighted fields before sending.', 'error'); return; }
      const conn = backendReady();
      if (!conn.ok) { cShow('Messages are not connected to the live backend yet. No information was submitted.', 'error'); return; }
      cSubmit.classList.add('is-loading');
      cSubmit.disabled = true;
      cShow('Sending your message...', 'info');
      try {
        const result = await postJson(conn.base, '/api/messages', Object.assign({ action: 'submitMessage' }, v.data));
        const res = result.res; const data = result.data;
        const appsScript = isAppsScript(conn.base);
        if (appsScript && (!data || typeof data !== 'object' || Array.isArray(data))) throw new Error('invalid_server_response');
        if ((!appsScript && !res.ok) || (data && data.ok === false)) {
          const err = data && (data.error || data.message) || 'submit_failed';
          if (err === 'rate_limited' || res.status === 429) { cShow('Too many attempts right now. Please wait a few minutes and try again.', 'error'); return; }
          if (err === 'not_found' || err === 'unknown_action' || res.status === 404 || res.status === 501) {
            cShow('The contact form is being connected to the live HBB inbox. For now, please email us directly at eyad.mostafa.marzok@gmail.com. No information was submitted.', 'error');
            return;
          }
          if ((res.status === 400 || err === 'validation_error') && data && data.details) {
            if (data.details.name) cSetError('err-contactName', data.details.name);
            if (data.details.email) cSetError('err-contactEmail', data.details.email);
            if (data.details.subject) cSetError('err-contactSubject', data.details.subject);
            if (data.details.message) cSetError('err-contactMessage', data.details.message);
            cShow('Please review the highlighted fields.', 'error'); return;
          }
          throw new Error(err);
        }
        if (!data || data.ok !== true) throw new Error('submit_not_confirmed');
        contactForm.hidden = true;
        contactForm.reset();
        cClear();
        if (cSuccess) { cSuccess.hidden = false; cSuccess.focus({ preventScroll: false }); }
      } catch (err) {
        console.error('HBB contact submit failed:', err);
        cShow('We could not send your message right now. Please check your connection and try again, or email us directly.', 'error');
      } finally {
        cSubmit.classList.remove('is-loading');
        cSubmit.disabled = false;
      }
    });
    const cAgain = document.getElementById('contact-send-another');
    if (cAgain) cAgain.addEventListener('click', function() {
      contactForm.reset(); cClear();
      if (cSuccess) cSuccess.hidden = true;
      contactForm.hidden = false;
    });
  }

  /* ---------- GSAP scroll enhancement (progressive) ---------- */
  function initGsap() {
    if (reduceMotion.matches) return;
    if (!window.gsap || !window.ScrollTrigger) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      // soften ambient orbs
      gsap.to('.ambient-orb-a', { y: 80, x: -30, ease: 'none', scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1.2 } });
      gsap.to('.ambient-orb-b', { y: -60, x: 40, ease: 'none', scrollTrigger: { trigger: 'body', start: 'top top', end: 'bottom bottom', scrub: 1.4 } });
      // section headings
      qa('.section-title, .hero-title').forEach((el) => {
        if (el.closest('.hero')) return;
        gsap.fromTo(el, { y: 24, opacity: 0.92 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      });
      // floating cards
      qa('.service-card, .value-card, .step, .contact-card, .why-item').forEach((el, i) => {
        gsap.fromTo(el, { y: 18 }, { y: 0, duration: 0.7, ease: 'power2.out', delay: (i % 4) * 0.03,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      // hero parallax visual
      const hv = document.querySelector('.hero-visual');
      if (hv) gsap.to(hv, { y: -28, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } });
    } catch (e) { /* no-op */ }
  }
  if (document.readyState === 'complete') initGsap();
  else window.addEventListener('load', initGsap);
})();
