{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Arched lettering, matching the poster's BIRTHTOBERFEST */
  let n = 0;
  function arch(el, text = el.dataset.arch) {
    $('.arch', el)?.remove();
    const svg = $('#arch').content.firstElementChild.cloneNode(true), id = 'arc' + n++;
    const w = Number(el.dataset.w), size = 74, rise = w * 0.13;
    svg.setAttribute('viewBox', `0 0 ${w} ${size + rise + 14}`);
    const y = size + rise - 4, p = $('path', svg);
    p.id = id;
    p.setAttribute('d', `M8 ${y}Q${w / 2} ${y - rise * 2} ${w - 8} ${y}`);
    $('.drop', svg).setAttribute('transform', 'translate(-4 7)');
    for (const t of $$('text', svg)) t.setAttribute('font-size', size);
    for (const t of $$('textPath', svg)) { t.setAttribute('href', '#' + id); t.textContent = text; }
    el.append(svg);
    /* Fit the words to the curve once the slab font is in */
    document.fonts.load(`${size}px "Alfa Slab One"`).then(() => {
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${size}px "Alfa Slab One"`;
      const fit = Math.min(size, size * (w * 0.94) / c.measureText(text).width);
      for (const t of $$('text', svg)) t.setAttribute('font-size', fit);
    });
  }
  $$('[data-arch]').forEach((el) => arch(el));

  /* Invitation / Keepsake */
  const rsvp = $('#rsvp');
  function view(name) {
    for (const b of $$('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === name));
    $('#invite').hidden = name !== 'invite';
    $('#keepsake').hidden = name !== 'keepsake';
    if (name === 'keepsake') rsvp.hidden = true;
  }
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => view(b.dataset.view)));
  $$('[data-note]').forEach((b) => b.addEventListener('click', () => {
    const note = $('#' + b.dataset.note);
    note.hidden = !note.hidden;
    b.setAttribute('aria-expanded', String(!note.hidden));
  }));

  /* The accordion plays and pauses the song. Music only ever starts on a tap. */
  const audio = $('audio'), squeeze = $('.squeeze'), key = $('[data-music]'), bubble = $('.bubble');
  audio.volume = 0.6;
  const tune = () => {
    const on = !audio.paused;
    squeeze.classList.toggle('playing', on);
    key.setAttribute('aria-pressed', String(on));
    bubble.textContent = on ? 'Pause the oompah' : 'Play the oompah!';
  };
  audio.addEventListener('play', tune);
  audio.addEventListener('pause', tune);
  /* The bubble and accordion are one target; the button inside keeps it keyboard and screen-reader friendly. */
  squeeze.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(() => { tune(); bubble.textContent = 'No sound in this browser'; });
    else audio.pause();
  });

  /* The pour. window.scrollTo keeps a portfolio page around an embedded demo from jumping. */
  const pour = $('.pour'), beer = $('.beer');
  $$('.beer i').forEach((b, i) => { b.style.setProperty('--x', 6 + i * 11); b.style.setProperty('--s', 12 + (i * 7) % 22 + 'px'); });
  let pouring = false;
  const toForm = () => {
    rsvp.hidden = false;
    scrollTo({ top: rsvp.getBoundingClientRect().top + scrollY - 16, behavior: 'instant' });
    $('#rsvp-title').focus({ preventScroll: true });
  };
  $('[data-pour]').addEventListener('click', async (e) => {
    e.preventDefault();
    if (pouring) return;
    if (!$('[data-done]').hidden) reset();
    if (calm.matches || !beer.animate) return toForm();
    pouring = true;
    pour.hidden = false;
    const low = 'translateY(calc(100% + 24vh))';
    $$('.beer i').forEach((b, i) => b.animate([{ transform: 'none' }, { transform: `translateY(-${innerHeight + 60}px)` }], { duration: 1500 + (i * 230) % 700, delay: (i * 170) % 600, iterations: 2 }));
    try {
      await beer.animate([{ transform: low }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.3,.1,.25,1)', fill: 'forwards' }).finished;
      toForm();
      await new Promise((r) => setTimeout(r, 480));
      await beer.animate([{ transform: 'none' }, { transform: low }], { duration: 700, easing: 'cubic-bezier(.6,0,.8,.5)', fill: 'forwards' }).finished;
    } finally {
      pour.hidden = true;
      beer.getAnimations().forEach((a) => a.cancel());
      pouring = false;
    }
  });

  /* Pretend RSVP: checked in the page, never sent or stored */
  const form = $('form'), ask = $('[data-ask]'), done = $('[data-done]'), name = $('#name'), send = $('[type=submit]', form);
  const going = () => $('[name=going]:checked').value === 'yes';
  const sync = () => $$('.party', form).forEach((f) => { f.hidden = !going(); });
  function nameError(on) {
    $('#name-err').hidden = !on;
    if (on) { name.setAttribute('aria-invalid', 'true'); name.setAttribute('aria-describedby', 'name-err'); }
    else { name.removeAttribute('aria-invalid'); name.removeAttribute('aria-describedby'); }
  }
  function reset() { form.reset(); sync(); nameError(false); done.hidden = true; ask.hidden = false; }
  const clamp = (i) => { i.value = Math.min(+i.max, Math.max(+i.min, Math.round(+i.value) || 0)); };
  form.addEventListener('change', (e) => { sync(); if (e.target.type === 'number') clamp(e.target); });
  name.addEventListener('input', () => nameError(false));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => {
    const i = $('input', b.parentElement);
    i.value = +i.value + +b.dataset.step; clamp(i);
  }));
  const many = (c, one, more) => `${c} ${c === 1 ? one : more}`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const who = name.value.trim();
    if (!who) { nameError(true); name.focus(); return; }
    send.disabled = true; send.textContent = 'Pouring…';
    setTimeout(() => {
      send.disabled = false; send.textContent = 'Send RSVP';
      const yes = going(), words = yes ? 'See you there!' : 'Next time!', title = $('#done-title');
      $('.sr', title).textContent = words;
      title.dataset.w = yes ? 560 : 440;
      arch(title, words);
      $('[data-thanks]').textContent = yes ? `Danke, ${who}! We’ll save you a pretzel.` : `Thanks for letting us know, ${who}.`;
      $('[data-party]').textContent = `${many(+$('#adults').value, 'adult', 'adults')}, ${many(+$('#kids').value, 'child', 'children')}`;
      $$('[data-yes]').forEach((r) => { r.hidden = !yes; });
      $('.pretzels').innerHTML = Array.from({ length: yes ? 7 : 1 }, (_, i) => `<img src="assets/pretzel.png" alt="" style="--i:${i};--r:${[-14, 9, -6, 12, -10, 7, 15][i]}deg">`).join('');
      ask.hidden = true; done.hidden = false;
      scrollTo({ top: rsvp.getBoundingClientRect().top + scrollY - 16, behavior: 'instant' });
      title.focus({ preventScroll: true });
    }, 600);
  });
  $('[data-again]').addEventListener('click', () => { reset(); rsvp.hidden = true; scrollTo({ top: 0, behavior: 'instant' }); $('[data-pour]').focus({ preventScroll: true }); });
}
