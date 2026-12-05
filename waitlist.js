// Waiting list dialog of the placeholder landing page (taken from landing-entwurf/main.js). No libraries, no tracking.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- Waiting list ----------
  const dlg = $('.wl');
  const form = $('.wl-form');
  const done = $('.wl-done');
  let opener = null;

  function open(btn) {
    opener = btn;
    form.hidden = false;
    done.hidden = true;
    dlg.showModal();
    $('#wl-name').focus();
    if (reduced) return;
    // The dialog grows out of the button as a circle.
    const b = btn.getBoundingClientRect(), d = dlg.getBoundingClientRect();
    const x = b.left + b.width / 2 - d.left, y = b.top + b.height / 2 - d.top;
    const r = Math.hypot(Math.max(x, d.width - x), Math.max(y, d.height - y));
    dlg.animate([{ clipPath: `circle(24px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  function close() {
    if (!dlg.open) return;
    if (reduced) return dlg.close();
    dlg.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(0.98)' }], { duration: 180, easing: 'ease-in' }).onfinish = () => dlg.close();
  }
  dlg.addEventListener('close', () => opener?.focus());
  $$('[data-open-waitlist]').forEach((b) => b.addEventListener('click', () => open(b)));
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) close(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  const fieldErr = (name, msg) => {
    const input = form.elements[name];
    const err = $(`#${input.getAttribute('aria-describedby')}`);
    err.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  form.elements.firstName.addEventListener('input', () => fieldErr('firstName'));
  form.elements.email.addEventListener('input', () => fieldErr('email'));
  form.elements.consent.addEventListener('change', () => fieldErr('consent'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const formErr = $('.form-err');
    formErr.textContent = '';
    const okName = fieldErr('firstName', f.firstName.value.trim() ? '' : 'Wie heißt du?');
    const okMail = fieldErr('email', f.email.validity.valid && f.email.value.includes('.') ? '' : 'Die E-Mail-Adresse sieht nicht ganz richtig aus.');
    const okConsent = fieldErr('consent', f.consent.checked ? '' : 'Bitte setz noch den Haken, damit wir dir schreiben dürfen.');
    if (!okName || !okMail || !okConsent) {
      form.querySelector('[aria-invalid=true]')?.focus();
      return;
    }
    const body = {
      firstName: f.firstName.value.trim(),
      email: f.email.value.trim(),
      networks: $$('input[name=networks]:checked', form).map((c) => c.value),
      other: f.other.value.trim(),
      consent: true,
      website: f.website.value,
    };
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.firstChild.textContent = 'Einen Moment …';
    try {
      const api = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8084/api/waitlist' : form.dataset.api;
      const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field && f[data.field]) { fieldErr(data.field, data.error); f[data.field].focus(); }
        else formErr.textContent = data.error || 'Das hat nicht geklappt. Probier es gleich nochmal.';
        return;
      }
      success(body.firstName);
    } catch {
      formErr.textContent = 'Keine Verbindung. Probier es gleich nochmal.';
    } finally {
      btn.disabled = false;
      btn.firstChild.textContent = 'Eintragen';
    }
  });

  function success(name) {
    $('.done-name').textContent = name;
    form.hidden = true;
    done.hidden = false;
    $('strong', done).focus();
    form.reset();
    if (reduced) return;
    // A little burst of the tile colours around the pin.
    const colors = ['--color-yellow', '--color-lilac', '--color-mint', '--color-peach', '--color-blue', '--color-primary'];
    for (let k = 0; k < 22; k++) {
      const dot = document.createElement('span');
      dot.className = 'confetti';
      dot.style.background = `var(${colors[k % colors.length]})`;
      done.append(dot);
      const a = (k / 22) * Math.PI * 2, d = 70 + Math.random() * 110;
      dot.animate(
        [{ transform: 'translate(-50%, 0) scale(0.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), ${Math.sin(a) * d + 40}px) scale(1)`, opacity: 0 }],
        { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', delay: 250 }
      ).onfinish = () => dot.remove();
    }
  }
})();
