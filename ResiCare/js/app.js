/* ---------- information board slider ---------- */
function slider(root) {
  const viewport = root.querySelector('.viewport');
  const track = root.querySelector('.track');
  const slides = [...track.children];
  const dots = document.querySelector('#board .dots');
  const GAP = 22;
  let perView = 2, idx = 0, step = 0, timer = null, hover = false;
  const maxIdx = () => Math.max(0, slides.length - perView);

  function size() {
    perView = innerWidth < 640 ? 1 : 2;
    const w = (viewport.clientWidth - 8 - GAP * (perView - 1)) / perView;
    slides.forEach(s => { s.style.width = w + 'px'; s.style.marginRight = GAP + 'px'; });
    step = w + GAP;
    if (idx > maxIdx()) idx = 0;
    dots.innerHTML = Array.from({ length: maxIdx() + 1 }, (_, i) => `<button type="button" aria-label="Show programme set ${i + 1}"></button>`).join('');
    [...dots.children].forEach((d, i) => d.addEventListener('click', () => { go2(i); restart(); }));
    show(false);
  }
  function show(animate = true) {
    track.style.transition = animate ? '' : 'none';
    track.style.transform = `translateX(${-idx * step}px)`;
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    if (!animate) requestAnimationFrame(() => track.style.transition = '');
  }
  function go2(i) { idx = i; show(); }
  function next() { idx = idx >= maxIdx() ? 0 : idx + 1; show(); }
  function prev() { idx = idx <= 0 ? maxIdx() : idx - 1; show(); }
  function restart() { clearInterval(timer); if (!hover) timer = setInterval(next, 4500); }

  root.querySelector('.next').addEventListener('click', () => { next(); restart(); });
  root.querySelector('.prev').addEventListener('click', () => { prev(); restart(); });
  root.addEventListener('mouseenter', () => { hover = true; clearInterval(timer); });
  root.addEventListener('mouseleave', () => { hover = false; restart(); });
  root.addEventListener('focusin', () => { hover = true; clearInterval(timer); });
  root.addEventListener('focusout', () => { hover = false; restart(); });
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (root.isConnected) size(); }, 120); });
  size();
  restart();
  window._sliderStop = () => clearInterval(timer);
}

/* ---------- shared report list loader ---------- */
async function loadReportList(root, isAdmin) {
  const container = root.querySelector('#report-records');
  const result = await api(isAdmin ? 'admin-reports' : 'reports', {}, 'GET');
  const search = root.querySelector('#report-search');
  const status = root.querySelector('#report-status');
  const draw = () => {
    const text = search.value.trim().toLowerCase();
    const reports = result.reports.filter(report =>
      (!status.value || report.status === status.value) &&
      [report.title, report.reference, report.location, report.owner_name || '']
        .join(' ').toLowerCase().includes(text)
    );
    container.innerHTML = reports.length
      ? reports.map(report => reportCard(report, isAdmin)).join('')
      : '<div class="panel"><p>No matching reports.</p></div>';
    root.querySelector('#report-message').textContent = `${reports.length} report(s)`;
    container.querySelectorAll('.delete-report').forEach(button => {
      button.addEventListener('click', async () => {
        if (!confirm('Permanently delete this report and its attachments?')) return;
        button.disabled = true;
        try {
          await api('report-delete', { id: button.dataset.id });
          await loadReportList(root, isAdmin);
        } catch (error) {
          root.querySelector('#report-message').textContent = error.message;
          button.disabled = false;
        }
      });
    });
    container.querySelectorAll('.admin-status-form').forEach(form => {
      form.addEventListener('submit', event => {
        event.preventDefault();
        submitTask(form, async () => {
          await api('admin-status', {
            id: form.dataset.id, version: form.dataset.version,
            status: form.elements.status.value, note: form.elements.note.value
          });
          await loadReportList(root, true);
          toast('Status saved. The resident can see the update in Notifications.');
        });
      });
    });
  };
  search.oninput = draw;
  status.onchange = draw;
  draw();
}

/* ---------- page bindings ---------- */
const bind = {
  home(root) {
    const items = document.querySelectorAll('#board .reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      }), { threshold: .15 });
      items.forEach(el => io.observe(el));
    } else items.forEach(el => el.classList.add('in'));
    root.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById(a.dataset.scroll).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    slider(root.querySelector('#boardSlider'));
  },

  async report(root) {
    const form = root.querySelector('#repForm');
    const button = form.querySelector('[type="submit"]');
    const selectedFiles = fileList(root, 'rp-files', 'rp-list');
    let existingFiles = 0;
    let version = null;
    const editId = new URLSearchParams(location.search).get('id');
    const hint = root.querySelector('.drop .hint');
    hint.textContent = `JPG, PNG or MP4, up to ${fmt(limits.upload_limit)} per file. Maximum ${limits.max_files} files, ${fmt(limits.total_upload_limit || limits.upload_limit * limits.max_files)} combined.`;
    root.querySelector('#rp-files').accept = 'image/jpeg,image/png,video/mp4';

    form.addEventListener('submit', event => {
      event.preventDefault();
      const valid = validate(form, {
        'rp-title': 'Please enter a title.',
        'rp-cat': 'Please choose a category.',
        'rp-loc': 'Please enter the location.',
        'rp-desc': 'Please describe the issue.'
      });
      if (!valid) return;
      submitTask(form, async () => {
        const removals = [...form.querySelectorAll('[name="remove_attachments[]"]:checked')];
        if (existingFiles - removals.length + selectedFiles.length > limits.max_files) {
          throw new Error(`Select at most ${limits.max_files} attachments in total.`);
        }
        if (selectedFiles.some(file => file.size > limits.upload_limit)) {
          throw new Error(`Each file must be at most ${fmt(limits.upload_limit)}.`);
        }
        const total = selectedFiles.reduce((sum, file) => sum + file.size, 0);
        if (limits.total_upload_limit && total + 65536 > limits.total_upload_limit) {
          throw new Error('The combined upload is too large. Select fewer or smaller files.');
        }
        const data = new FormData();
        data.set('title', form.querySelector('#rp-title').value);
        data.set('category', form.querySelector('#rp-cat').value);
        data.set('location', form.querySelector('#rp-loc').value);
        data.set('description', form.querySelector('#rp-desc').value);
        selectedFiles.forEach(file => data.append('attachments[]', file));
        removals.forEach(box => data.append('remove_attachments[]', box.value));
        if (editId) {
          data.set('id', editId);
          data.set('version', version);
        }
        const result = await api(editId ? 'report-update' : 'report-create', data);
        if (editId) {
          location.href = 'my-reports.html';
          return;
        }
        root.querySelector('#rep-ref').textContent = result.report.reference;
        root.querySelector('#rep-form').hidden = true;
        root.querySelector('#rep-done').hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    root.querySelector('#rep-again').addEventListener('click', () => go('report'));
    if (editId) {
      button.disabled = true;
      try {
        const { report: saved } = await api('report-get', { id: editId }, 'GET');
        if (Number(saved.user_id) !== Number(user.id)) {
          throw new Error('Use the Admin page to review another resident’s report.');
        }
        version = saved.version;
        existingFiles = saved.attachments.length + (saved.legacy_attachment ? 1 : 0);
        root.querySelector('h1').textContent = 'Edit report';
        button.textContent = 'Save changes';
        form.querySelector('#rp-title').value = saved.title;
        form.querySelector('#rp-cat').value = saved.category;
        form.querySelector('#rp-loc').value = saved.location;
        form.querySelector('#rp-desc').value = saved.description;
        const savedFiles = document.createElement('section');
        savedFiles.className = 'current-attachments';
        savedFiles.innerHTML = '<h3>Current attachments</h3>' + reportFileLinks(saved, true);
        form.querySelector('.actions').before(savedFiles);
        button.disabled = false;
      } catch (error) {
        formMessage(form, error.message);
      }
    }
  },

  async myreports(root) { await loadReportList(root, false); },
  async admin(root) { await loadReportList(root, true); },

  async notification(root) {
    const { updates } = await api('notifications', {}, 'GET');
    if (!updates.length) return;
    const panel = root.querySelector('.notification-panel');
    panel.innerHTML = updates.map(update => `<article class="panel">
      <h2>${esc(update.title)}</h2>
      <p><span class="status-pill">${esc(update.new_status)}</span> · ${esc(update.created_at)}</p>
      ${update.previous_status ? `<p>Previous status: ${esc(update.previous_status)}</p>` : ''}
      ${update.note ? `<p class="report-description">${esc(update.note)}</p>` : ''}
      <a class="link" href="my-reports.html">View my reports</a>
    </article>`).join('');
  },

  profile(root) {
    root.querySelector('#photo').addEventListener('change', async event => {
      const file = event.target.files[0];
      if (!file) return;
      const form = root.querySelector('#profForm');
      try {
        if (file.size > limits.upload_limit) throw new Error('The profile image exceeds the server upload limit.');
        const data = new FormData();
        data.set('photo', file);
        await api('profile-photo', data);
        await refreshSession();
        await render();
        toast('Profile picture saved.');
      } catch (error) {
        formMessage(form, error.message);
      }
    });
    root.querySelector('#profForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, {
        'pr-name': 'Please enter your name.', 'pr-addr': 'Please enter your address.',
        'pr-email': 'Please enter a valid email.', 'pr-user': 'Please enter a username.'
      })) return;
      submitTask(form, async () => {
        await api('profile', {
          name: form.querySelector('#pr-name').value,
          address: form.querySelector('#pr-addr').value,
          email: form.querySelector('#pr-email').value,
          username: form.querySelector('#pr-user').value
        });
        await refreshSession();
        await render();
        toast('Profile saved.');
      });
    });
    root.querySelector('#logout').addEventListener('click', event => {
      event.preventDefault();
      api('logout').then(() => go('login')).catch(error => toast(error.message));
    });
  },

  password(root) {
    root.querySelector('#pwForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, {
        'pw-current': 'Enter your current password.',
        'pw-new': 'Use at least 8 characters.',
        'pw-re': 'Confirm the new password.'
      })) return;
      submitTask(form, async () => {
        await api('change-password', {
          current_password: form.querySelector('#pw-current').value,
          new_password: form.querySelector('#pw-new').value,
          confirm_password: form.querySelector('#pw-re').value
        });
        go('profile');
      });
    });
  },

  signup(root) {
    root.querySelector('#suForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, {
        'su-name': 'Enter your name.', 'su-addr': 'Enter your address.',
        'su-email': 'Enter a valid email.', 'su-user': 'Choose a username.',
        'su-pass': 'Use at least 8 characters.'
      })) return;
      submitTask(form, async () => {
        await api('signup', {
          name: form.querySelector('#su-name').value,
          address: form.querySelector('#su-addr').value,
          email: form.querySelector('#su-email').value,
          username: form.querySelector('#su-user').value,
          password: form.querySelector('#su-pass').value
        });
        go('login');
      });
    });
  },

  login(root) {
    root.querySelector('#loForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, { 'lo-user': 'Enter your username.', 'lo-pass': 'Enter your password.' })) return;
      submitTask(form, async () => {
        const result = await api('login', {
          username: form.querySelector('#lo-user').value,
          password: form.querySelector('#lo-pass').value
        });
        if (result.require_otp) {
          go('auth');
          return;
        }
        go(result.user.role === 'admin' ? 'admin' : 'home');
      });
    });
  },

  auth(root) {
    const inputs = [...root.querySelectorAll('[data-otp]')];
    const form = root.querySelector('#otpForm');
    if (inputs[0]) inputs[0].focus();
    inputs.forEach((inp, i) => {
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '').slice(0, 1);
        if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
      });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !inp.value && inputs[i - 1]) inputs[i - 1].focus();
      });
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const code = inputs.map(i => i.value).join('');
      const err = root.querySelector('#e-otp');
      if (code.length !== 6) {
        err.textContent = 'Please enter all 6 digits.';
        return;
      }
      err.textContent = '';
      submitTask(form, async () => {
        const result = await api('verify-otp', { code });
        go(result.user.role === 'admin' ? 'admin' : 'home');
      });
    });
    root.querySelector('#resend').addEventListener('click', () => {
      api('resend-otp')
        .then(() => toast('A new code has been sent.'))
        .catch(error => toast(error.message));
    });
  },

  forgot(root) {
    root.querySelector('#fpForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, { 'fp-email': 'Enter a valid email.' })) return;
      submitTask(form, async () => {
        const email = form.querySelector('#fp-email').value.trim();
        await api('forgot', { email });
        root.querySelector('#fp-to').textContent = `Sent to ${email} (check Apache error.log locally)`;
        root.querySelector('#fp-step').hidden = true;
        root.querySelector('#fp-done').hidden = false;
      });
    });
  },

  resetpassword(root) {
    const token = new URLSearchParams(location.search).get('token') || '';
    const form = root.querySelector('#resetPwForm');
    if (!token) {
      formMessage(form, 'Missing reset token. Please open the full link from Apache error.log.');
      form.querySelector('[type="submit"]').disabled = true;
      return;
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validate(form, {
        'rp-new': 'Use at least 8 characters.',
        'rp-re': 'Please confirm your new password.'
      })) return;
      submitTask(form, async () => {
        await api('reset-password', {
          token,
          new_password: form.querySelector('#rp-new').value,
          confirm_password: form.querySelector('#rp-re').value
        });
        root.querySelector('#rp-step').hidden = true;
        root.querySelector('#rp-done').hidden = false;
      });
    });
  }
};

/* ---------- router & startup ---------- */
const pages = {
  home, report, financial, facilities, contact, notification, profile, password,
  signup, login, auth, forgot, resetpassword, privacy, myreports, admin
};
const titles = {
  home: 'ResiCare', report: 'Report Form', financial: 'Financial Support', facilities: 'Facilities',
  contact: 'Contact Us', notification: 'Notifications', profile: 'Profile', password: 'Change Password',
  signup: 'Sign Up', login: 'Log in', auth: 'Authentication', forgot: 'Forgot Password',
  resetpassword: 'Reset Password', privacy: 'Privacy Policy', myreports: 'My Reports', admin: 'Report Administration'
};

async function render() {
  const name = document.body.dataset.page || 'home';
  const page = pages[name] ? name : 'home';
  document.body.classList.toggle('notification-view', page === 'notification');
  if (window._sliderStop) window._sliderStop();
  app.innerHTML = pages[page]();
  document.title = titles[page] + ' | ResiCare';
  document.querySelectorAll('[data-r]').forEach(link => {
    const on = link.dataset.r === page;
    if (link.closest('.nav')) link.classList.toggle('active', on);
    if (link.id === 'profBtn' || link.id === 'notificationBtn') link.classList.toggle('on', on);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.getElementById('hdr').classList.remove('open');
  document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
  if (bind[page]) {
    try {
      await bind[page](app);
    } catch (error) {
      showPageError(app, error);
    }
  }
}

async function refreshSession() {
  const result = await api('bootstrap', {}, 'GET');
  if (result.user) user = result.user;
  limits = result;
  const adminLink = document.getElementById('adminLink');
  if (adminLink) adminLink.hidden = !result.user || result.user.role !== 'admin';
  return result;
}

async function start() {
  const page = document.body.dataset.page || 'home';
  try {
    const result = await refreshSession();
    const protectedPages = ['report', 'myreports', 'profile', 'password', 'notification', 'admin'];
    if (protectedPages.includes(page) && !result.user) {
      go('login');
      return;
    }
    if (page === 'auth' && !result.pending_otp) {
      go(result.user ? 'home' : 'login');
      return;
    }
    if (page === 'admin' && result.user.role !== 'admin') {
      app.innerHTML = '<div class="wrap page-top"><h1>Administrator access required</h1><a class="btn" href="my-reports.html">My Reports</a></div>';
      return;
    }
    await render();
  } catch (error) {
    if (['home', 'financial', 'facilities', 'contact', 'privacy'].includes(page)) await render();
    else app.innerHTML = '<div class="wrap page-top"><h1>Connection unavailable</h1><p id="connection-error" role="alert"></p></div>';
    const output = document.getElementById('connection-error');
    if (output) output.textContent = error.message;
    else toast(error.message);
  }
}

document.getElementById('menuBtn').addEventListener('click', () => {
  const open = document.getElementById('hdr').classList.toggle('open');
  document.getElementById('menuBtn').setAttribute('aria-expanded', String(open));
});

start();
