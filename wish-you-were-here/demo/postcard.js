{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  /* ---- The slide ---- */
  const rider = $('[data-rider]'), splash = $('.splash'), slide = $('.slide'), faces = $$('img', rider);
  const at = (top, left, turn, more) => ({ top: top + '%', left: left + '%', transform: `translate(-50%, -50%) rotate(${turn}deg)`, ...more });
  const ride = [
    at(43.5, 44.5, 2, { easing: 'ease-in-out' }), at(42, 43, -8, { offset: .13, easing: 'cubic-bezier(.5,0,.9,.7)' }),
    at(79, 80, 16, { offset: .74, easing: 'ease-out' }), at(74, 85, -24, { offset: .88, easing: 'ease-in' }), at(80, 86, -5),
  ];
  const burst = [
    { opacity: 0, transform: 'scale(.3,.1)' }, { opacity: 1, transform: 'scale(1.05,1.1)', offset: .22 },
    { opacity: 1, transform: 'scale(1.1,.8)', offset: .7 }, { opacity: 0, transform: 'scale(1.15,.2)' },
  ];
  let turn = 0, busy = false;
  function face(index) {
    turn = index;
    faces.forEach((img, i) => { img.hidden = i !== index; });
    rider.setAttribute('aria-label', `Send the ${faces[index].dataset.name} down the slip ’n slide`);
    $('[data-rider-name]').textContent = faces[index].dataset.name;
  }
  const splashUp = () => splash.animate(burst, { duration: 640 });

  rider.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try {
      if (calm.matches || !rider.animate) {
        Object.assign(rider.style, { top: '68%', left: '79%' }); splash.style.opacity = 1;
        await wait(900);
        rider.style.top = rider.style.left = splash.style.opacity = '';
      } else {
        const down = rider.animate(ride, { duration: 1700, fill: 'forwards' });
        setTimeout(splashUp, 1200);
        await down.finished;
        await wait(700);
        await rider.animate({ opacity: [1, 0] }, { duration: 140 }).finished;
        down.cancel();
        face((turn + 1) % faces.length);
        rider.animate([{ opacity: 0, transform: 'translate(-50%,-90%)' }, { opacity: 1, transform: 'translate(-50%,-50%) rotate(2deg)' }], { duration: 260, easing: 'ease-out' });
        busy = false;
        return;
      }
      face((turn + 1) % faces.length);
    } finally { busy = false; }
  });

  /* A yes sends all three down, one after another */
  async function parade() {
    if (calm.matches || !rider.animate) return;
    busy = true;
    face(0);
    rider.style.visibility = 'hidden';
    const rides = faces.map((img, i) => {
      const copy = document.createElement('div');
      copy.className = 'rider';
      const picture = img.cloneNode(); picture.hidden = false;
      copy.append(picture);
      copy.style.opacity = 0;
      slide.insertBefore(copy, splash);
      const delay = i * 820;
      setTimeout(splashUp, delay + 960);
      copy.animate({ opacity: [0, 1, 1, 0] , offset: [0, .1, .85, 1] }, { duration: 1700, delay });
      return copy.animate(ride, { duration: 1350, delay, fill: 'both' }).finished.then(() => wait(420)).then(() => copy.remove());
    });
    await Promise.all(rides);
    rider.style.visibility = '';
    busy = false;
  }

  /* ---- The back of the postcard ---- */
  const rsvp = $('#rsvp'), mark = $('.mark'), form = $('form'), name = $('#name');
  const jump = (el, top = 16) => scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - top), behavior: calm.matches ? 'instant' : 'smooth' });
  function card(which, to) {
    $$('[data-note]').forEach((n) => { n.hidden = n.dataset.note !== which; });
    $('[data-line=to]').hidden = !to;
    $('[data-to]').textContent = to || '';
    $('[data-line=where]').hidden = $('[data-line=bring]').hidden = which === 'keepsake';
    const shared = which === 'done' && to;
    $('[data-where]').textContent = shared ? '14 Clover Hill Road' : 'Address shared after you reply';
    if (shared) $('[data-where]').append(Object.assign(document.createElement('small'), { textContent: 'Demo location, not a real address' }));
    $('[data-album]').hidden = which !== 'keepsake';
  }
  function view(which) {
    $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === which)));
    rsvp.hidden = true;
    reset();
    card(which, which === 'keepsake' ? 'Everyone who came' : '');
  }
  $$('[data-view]').forEach((b) => b.addEventListener('click', () => view(b.dataset.view)));
  $('[data-write]').addEventListener('click', (e) => {
    e.preventDefault();
    rsvp.hidden = false;
    jump(rsvp);
    $('#rsvp-title').focus({ preventScroll: true });
  });
  $('[data-photos]').addEventListener('click', (e) => {
    const note = $('#album-note'); note.hidden = !note.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!note.hidden));
  });

  /* ---- Pretend reply: checked in the page, never sent or stored ---- */
  const going = () => $('[name=going]:checked').value === 'yes';
  const sync = () => $$('.party').forEach((f) => { f.hidden = !going(); });
  function nameError(on) {
    $('#name-err').hidden = !on;
    if (on) { name.setAttribute('aria-invalid', 'true'); name.setAttribute('aria-describedby', 'name-err'); }
    else { name.removeAttribute('aria-invalid'); name.removeAttribute('aria-describedby'); }
  }
  function reset() { form.reset(); sync(); nameError(false); }
  const clamp = (i) => { i.value = Math.min(+i.max, Math.max(+i.min, Math.round(+i.value) || 0)); };
  form.addEventListener('change', (e) => { sync(); if (e.target.type === 'number') clamp(e.target); });
  name.addEventListener('input', () => nameError(false));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => { const i = $('input', b.parentElement); i.value = +i.value + +b.dataset.step; clamp(i); }));
  const many = (c, one, more) => `${c} ${c === 1 ? one : more}`;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const who = name.value.trim(), yes = going();
    if (!who) { nameError(true); name.focus(); return; }
    const adults = +$('#adults').value, kids = +$('#kids').value;
    rsvp.hidden = true;
    card('done', yes ? who : '');
    $('#done-title').textContent = yes ? 'See you at the slide!' : 'We’ll miss you!';
    $('[data-thanks]').textContent = yes
      ? `You’re down for ${many(adults, 'adult', 'adults')}${kids ? ` and ${many(kids, 'child', 'children')}` : ''}, ${who}. Towels are on you, tacos are on me.`
      : `Thanks for writing back, ${who}. I’ll have a taco in your honor.`;
    $('#done-title').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' });
    if (!calm.matches) { mark.classList.remove('thump'); void mark.getBoundingClientRect(); mark.classList.add('thump'); }
    if (yes) { await wait(450); if (!busy) await parade(); }
  });
  $('[data-again]').addEventListener('click', () => { view('invite'); $('[data-write]').focus({ preventScroll: true }); });
  card('invite', '');
}
