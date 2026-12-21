/* ---------- icons ---------- */
const I = {
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  send: '<path d="M4 12l16-8-6 16-2-7z"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${I[n]}</svg>`;

/* ---------- shared state ---------- */
let user = { name: '', address: '', email: '', username: '', photo: null, report_count: 0 };
let csrfToken = '';
let limits = { upload_limit: 2 * 1048576, total_upload_limit: 8 * 1048576, max_files: 5 };

/* ---------- DOM & formatting helpers ---------- */
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const go = r => { location.href = r + '.html'; };

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------- form builders ---------- */
const f = (id, label, o = {}) => `<div class="field ${o.full ? 'full' : ''}">
  <label for="${id}">${label}</label>
  <input id="${id}" name="${id}" type="${o.type || 'text'}" value="${esc(o.value || '')}" placeholder="${esc(o.ph || '')}" autocomplete="${o.ac || 'off'}" ${o.extra || ''}>
  <div class="error" id="e-${id}" role="alert"></div></div>`;

const ta = (id, label, o = {}) => `<div class="field ${o.full ? 'full' : ''}">
  <label for="${id}">${label}</label>
  <textarea id="${id}" name="${id}" placeholder="${esc(o.ph || '')}"></textarea>
  <div class="error" id="e-${id}" role="alert"></div></div>`;

/* marks required fields; returns true when all pass */
function validate(root, rules) {
  let ok = true, first = null;
  for (const [id, msg] of Object.entries(rules)) {
    const el = root.querySelector('#' + id);
    const err = root.querySelector('#e-' + id);
    if (!el) continue;
    const v = el.value.trim();
    const bad = !v || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) || (el.dataset.min && v.length < +el.dataset.min);
    if (err) err.textContent = bad ? msg : '';
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (bad) { ok = false; first = first || el; }
  }
  if (first) first.focus();
  return ok;
}

function fileList(root, inputId, listId) {
  const inp = root.querySelector('#' + inputId);
  const list = root.querySelector('#' + listId);
  const files = [];
  const draw = () => {
    list.innerHTML = files.map((x, i) => `<li>${ic('file')}<span class="name">${esc(x.name)}</span><small>${fmt(x.size)}</small><button type="button" class="link" data-rm="${i}">Remove</button></li>`).join('');
  };
  inp.addEventListener('change', () => { [...inp.files].forEach(x => files.push(x)); inp.value = ''; draw(); });
  list.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { files.splice(+b.dataset.rm, 1); draw(); } });
  return files;
}

/* ---------- PHP API client ---------- */
async function api(action, values = {}, method = 'POST') {
  let url = 'backend/api.php';
  const options = { method, credentials: 'same-origin', cache: 'no-store' };
  if (method === 'GET') {
    url += '?' + new URLSearchParams({ action, ...values });
  } else {
    const body = values instanceof FormData ? values : new FormData();
    if (!(values instanceof FormData)) {
      Object.entries(values).forEach(([key, value]) => body.append(key, value));
    }
    body.set('action', action);
    options.body = body;
    options.headers = { 'X-CSRF-Token': csrfToken };
  }
  const response = await fetch(url, options);
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an unexpected response. Open the site through XAMPP and check the PHP configuration.');
  }
  if (!response.ok || !result.ok) {
    const error = new Error(result.message || 'The request failed.');
    error.status = response.status;
    throw error;
  }
  if (result.csrf) csrfToken = result.csrf;
  return result;
}

function formMessage(form, message) {
  let output = form.querySelector('.backend-message');
  if (!output) {
    output = document.createElement('p');
    output.className = 'error backend-message';
    output.setAttribute('role', 'alert');
    form.append(output);
  }
  output.textContent = message;
}

async function submitTask(form, task) {
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  formMessage(form, '');
  try {
    await task();
  } catch (error) {
    formMessage(form, error.message);
  } finally {
    button.disabled = false;
  }
}

function showPageError(root, error) {
  const output = document.createElement('p');
  output.className = 'wrap error backend-message';
  output.setAttribute('role', 'alert');
  output.textContent = error.message;
  root.prepend(output);
}