// Obrazec za naročilo. F1: demo način (shrani v brskalnik). F4: vpis v Supabase tabelo `orders`.
import { CONFIG } from './config.js';
import { t, getLang } from './i18n.js';
import { local, session, KEYS } from './store.js';

const REF_RE = /^RX-[A-Z0-9]{4,8}$/;

/** Koda priporočila iz povezave (?ref=RX-XXXX) se zapomni za ta obisk in vpiše v obrazec. */
export function captureReferral() {
  const raw = new URLSearchParams(location.search).get('ref');
  const code = raw ? raw.trim().toUpperCase() : '';
  if (REF_RE.test(code)) session.set(KEYS.ref, code);
  return session.get(KEYS.ref);
}

/** Edina točka oddaje. V F4 se tukaj priklopi Supabase. */
async function submitOrder(order) {
  if (CONFIG.demo) {
    const list = local.get(KEYS.demoOrders, []);
    list.unshift({ ...order, id: `demo-${Date.now()}` });
    local.set(KEYS.demoOrders, list.slice(0, 20));
    await new Promise((r) => setTimeout(r, 500));
    return { ok: true };
  }
  // F4 (osnutek):
  // const { error } = await supabase.from('orders').insert({ ...order, status: 'novo' });
  // if (error) throw error;
  // return { ok: true };
  throw new Error('Supabase ni nastavljen (CONFIG.demo = false brez povezave).');
}

export function initForm({ form, status, submit, thanks, again, phoneHint, mail }) {
  const phone = form.elements.phone;
  const refInput = form.elements.ref;

  const ref = captureReferral();
  if (ref && !refInput.value) refInput.value = ref;

  const replyIsCall = () => form.elements.reply.value === 'call';
  function syncPhone() {
    const call = replyIsCall();
    phone.required = call;
    phoneHint.dataset.i18n = call ? 'form.phoneReq' : 'form.phoneOpt';
    phoneHint.textContent = t(phoneHint.dataset.i18n);
  }
  form.addEventListener('change', (e) => { if (e.target.name === 'reply') syncPhone(); });
  document.addEventListener('rx:lang', syncPhone);
  syncPhone();

  // Označevanje napak šele po prvem poskusu oddaje.
  form.addEventListener('input', (e) => {
    if (e.target.matches('[aria-invalid="true"]') && e.target.checkValidity()) e.target.removeAttribute('aria-invalid');
  });

  const setStatus = (msg, ok = false) => { status.textContent = msg; status.classList.toggle('ok', ok); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('');

    // Skrito polje: roboti ga izpolnijo, ljudje ne. Tiho »uspe«.
    if (form.elements.website.value) { showThanks(); return; }

    // Normalizacija kode priporočila.
    refInput.value = refInput.value.trim().toUpperCase();
    refInput.setCustomValidity(refInput.value && !REF_RE.test(refInput.value) ? t('form.errInvalid') : '');
    phone.setCustomValidity(replyIsCall() && !phone.value.trim() ? t('form.errPhone') : '');

    const invalid = [...form.elements].filter((el) => el.willValidate && !el.checkValidity());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (invalid.length) {
      invalid.forEach((el) => el.setAttribute('aria-invalid', 'true'));
      const phoneMissing = invalid.length === 1 && invalid[0] === phone;
      setStatus(phoneMissing ? t('form.errPhone') : t('form.errInvalid'));
      invalid[0].focus();
      return;
    }

    // Omejitev pogostosti (na strani odjemalca; v F4 še na strežniku).
    const lastAt = local.get(KEYS.lastOrder, 0);
    if (Date.now() - lastAt < CONFIG.form.rateLimitSeconds * 1000) { setStatus(t('form.errRate')); return; }

    const fd = new FormData(form);
    const order = {
      name: fd.get('name').trim(),
      email: fd.get('email').trim(),
      phone: (fd.get('phone') || '').trim() || null,
      reply: fd.get('reply'),
      what: fd.get('what'),
      wishes: fd.get('wishes').trim(),
      deadline: fd.get('deadline') || null,
      budget: fd.get('budget') || null,
      link: (fd.get('link') || '').trim() || null,
      ref_code: refInput.value || null,
      consent: true,
      lang: getLang(),
      created_at: new Date().toISOString()
    };

    submit.disabled = true;
    submit.textContent = t('form.sending');
    try {
      await submitOrder(order);
      local.set(KEYS.lastOrder, Date.now());
      showThanks(CONFIG.demo ? order : null);
    } catch (err) {
      console.error(err);
      setStatus(t('form.errSend'));
    } finally {
      submit.disabled = false;
      submit.textContent = t('form.submit');
    }
  });

  const L = {
    sl: ['Ime', 'E-pošta', 'Telefon', 'Odgovor', 'Kaj potrebujete', 'Želje', 'Rok', 'Proračun', 'Povezava', 'Koda priporočila'],
    en: ['Name', 'Email', 'Phone', 'Reply by', 'What you need', 'Wishes', 'Deadline', 'Budget', 'Link', 'Referral code']
  };
  function mailHref(o) {
    const l = L[getLang()] || L.sl;
    const v = [o.name, o.email, o.phone, o.reply, o.what, o.wishes, o.deadline, o.budget, o.link, o.ref_code];
    const body = l.map((k, i) => (v[i] ? `${k}: ${v[i]}` : '')).filter(Boolean).join('\n');
    const subject = `RAXDEV · ${o.what || ''} · ${o.name}`;
    return `mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function showThanks(order = null) {
    // Demo način: naročilo se pošlje po e-pošti (mailto), dokler ni povezan strežnik.
    const mailMode = !!(order && mail);
    if (mailMode) mail.href = mailHref(order);
    if (mail) mail.hidden = !mailMode;
    thanks.querySelector('h3').dataset.i18n = mailMode ? 'form.mailTitle' : 'form.thanksTitle';
    thanks.querySelector('p').dataset.i18n = mailMode ? 'form.mailText' : 'form.thanksText';
    thanks.querySelector('h3').textContent = t(mailMode ? 'form.mailTitle' : 'form.thanksTitle');
    thanks.querySelector('p').textContent = t(mailMode ? 'form.mailText' : 'form.thanksText');
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  }

  again.addEventListener('click', () => {
    form.reset();
    const r = session.get(KEYS.ref);
    if (r) refInput.value = r;
    syncPhone();
    setStatus('');
    thanks.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
}
