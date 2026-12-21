/* ---------- static content ---------- */
const PROGRAMMES = [
  {
    code: 'MK', name: 'MyKasih', tag: 'Government aid portal',
    desc: 'The official MyKasih portal for government aid programmes, with eligibility information and the latest aid updates.',
    url: 'https://www.mykasih.com.my'
  },
  {
    code: 'MARA', name: 'MARA Education Financing', tag: 'Scholarships & education',
    desc: 'Explore MARA education financing and scholarship opportunities for eligible Malaysian students. Visit the official MARA website for current programmes, requirements and application details.',
    url: 'https://www.mara.gov.my/'
  },
  {
    code: 'BM', name: 'BUDI MADANI', tag: 'Fuel subsidy',
    desc: 'The official BUDI MADANI portal for the government\u2019s fuel subsidy programme, including registration and eligibility.',
    url: 'https://www.budimadani.gov.my'
  }
];

const FIN_PROGRAMMES = [
  { name: 'BUDI MADANI', cat: 'Fuel subsidy', type: 'Targeted fuel subsidy for eligible vehicle owners and registered smallholders.', who: 'Eligible Malaysians, including private diesel-vehicle owners and registered small farmers. Conditions differ by category.', url: 'https://www.budimadani.gov.my', img: 'https://budidiesel.gov.my/images/Popup_BUDI_Madani_V6.png', alt: 'Hand holding a green fuel nozzle at a petrol station' },
  { name: 'SARA (Sumbangan Asas Rahmah)', cat: 'Cash aid', type: 'Monthly credit linked to your MyKad for approved essential purchases.', who: 'Approved Sumbangan Asas Rahmah (STR) recipients under the current scheme.', url: 'https://sara.gov.my', img: 'https://www.sara.gov.my/images/open-graph-sara2026.jpg', alt: 'Hands exchanging Malaysian ringgit notes' },
  { name: 'MyKasih Foundation', cat: 'Food aid', type: 'Food aid programmes and support for the SARA scheme.', who: 'Eligible low-income households. Selection depends on the programme.', url: 'https://www.mykasih.com.my', img: 'https://mykasih.com.my/wp-content/uploads/2026/10/MyKasih-LMS.png', alt: 'Volunteer organising food donations at a community centre' },
  { name: 'PTPTN Student Loan', cat: 'Education loan', type: 'Repayable loan for higher education in approved courses.', who: 'Malaysian students aged 45 or below in approved courses, subject to income and other conditions.', url: 'https://www.ptptn.gov.my', img: 'https://www.ptptn.gov.my/wp-content/uploads/2026/10/Banner-Portal-Belanjawan-2027-1024x569.jpeg', alt: 'Two students studying together in a library' },
  { name: 'MARA Education Financing', cat: 'Scholarship and loan', type: 'Education loans for study in Malaysia and abroad.', who: 'Eligible Bumiputera students in MARA-approved programmes.', url: 'https://www.mara.gov.my', img: 'https://mara.b-cdn.net/wp-content/uploads/2026/09/60ThnMARA_1500x630_pixel-portalMARA.jpg_edited-scaled.jpg', alt: 'Students discussing a textbook in a university library' },
  { name: 'JPA Government Scholarship', cat: 'Scholarship', type: 'Government sponsorship for study, including some convertible loans.', who: 'Eligible Malaysian students. Academic, income and study-level requirements vary by scheme.', url: 'https://www.jpa.gov.my', img: 'https://epelanggan.jpa.gov.my/images/imagedited/logo.png?v=2.0.1', fit: 'contain', alt: 'Jabatan Perkhidmatan Awam (JPA) logo' },
  { name: 'Khazanah Scholarship', cat: 'Scholarship', type: 'Funding for high-achieving students, including overseas study and leadership development.', who: 'High-achieving students. Eligibility varies by award; the Global Scholarship is for Malaysians studying abroad.', url: 'https://www.yayasankhazanah.com.my', img: 'https://apply.yayasankhazanah.com.my/img/YK%20Master%20Brand%20Logo.png', fit: 'contain', alt: 'Students focused on studying in a university library' },
  { name: 'TEKUN Nasional', cat: 'Business financing', type: 'Repayable financing to start or grow a small business.', who: 'Bumiputera entrepreneurs with qualifying businesses. Eligibility varies by scheme.', url: 'https://www.tekun.gov.my', img: 'https://www.tekun.gov.my/wp-content/uploads/2025/05/TEKUN-Banner-1536x895.png', alt: 'Female shop owner turning her sign at a florist' },
  { name: 'JKM Child and Disability Aid', cat: 'Welfare aid', type: 'Welfare assistance for children and persons with disabilities.', who: 'Eligible families caring for children, and eligible persons with disabilities or their carers, depending on the scheme.', url: 'https://www.jkm.gov.my', img: 'https://www.jkm.gov.my/images/01-Utama/slides/banner-oku.png', alt: 'Parents helping their daughter with homework at home' },
  { name: 'PERKESO (SOCSO)', cat: 'Social security', type: 'Protection for employment injury and invalidity, with benefits set by each scheme.', who: 'Covered employees and, under separate schemes, eligible self-employed people and housewives.', url: 'https://www.perkeso.gov.my', img: 'https://images.pexels.com/photos/37556455/pexels-photo-37556455.jpeg', alt: 'Construction worker wearing a hard hat and reflective vest' }
];

/* ---------- shared report helpers ---------- */
function reportFileLinks(report, editable = false) {
  const files = report.attachments.map(file => `<li>
    <a href="${esc(file.url)}" target="_blank" rel="noopener">${esc(file.original_name)}</a>
    <small>${fmt(file.size_bytes)}</small>
    ${editable ? `<label><input type="checkbox" name="remove_attachments[]" value="${esc(file.id)}"> Remove</label>` : ''}
  </li>`).join('');
  const legacy = report.legacy_attachment
    ? `<li><a href="${esc(report.legacy_attachment)}" target="_blank" rel="noopener">Original attachment</a></li>` : '';
  return files || legacy ? `<ul class="stored-files">${files}${legacy}</ul>` : '<p class="muted">No attachments.</p>';
}

function reportsPage(title, description) {
  return `<div class="wrap page-top"><h1>${title}</h1><p>${description}</p></div>
    <section class="band"><div class="wrap">
      <div class="report-toolbar">
        <label>Search reports<input type="search" id="report-search" placeholder="Title, reference or location"></label>
        <label>Status<select id="report-status"><option value="">All statuses</option>
          ${['Pending', 'In Progress', 'Resolved', 'Rejected'].map(status => `<option>${status}</option>`).join('')}
        </select></label>
        <a class="btn" href="report.html">New report</a>
      </div>
      <p id="report-message" role="status"></p>
      <div id="report-records" aria-live="polite">Loading reports…</div>
    </div></section>`;
}

function reportCard(report, isAdmin) {
  return `<article class="panel report-record">
    <div class="report-heading"><div><small>${esc(report.reference)}</small><h2>${esc(report.title)}</h2></div>
      <span class="status-pill">${esc(report.status)}</span></div>
    <p class="muted">${esc(report.category)} · ${esc(report.location || 'Location not specified')} · ${esc(report.created_at)}</p>
    ${isAdmin ? `<p>Submitted by ${esc(report.owner_name)} (${esc(report.owner_email)})</p>` : ''}
    <p class="report-description">${esc(report.description)}</p>
    <details><summary>Attachments (${report.attachments.length + (report.legacy_attachment ? 1 : 0)})</summary>
      ${reportFileLinks(report)}</details>
    ${isAdmin ? `<form class="admin-status-form" data-id="${esc(report.id)}" data-version="${esc(report.version)}">
      <label>Status<select name="status" aria-label="Status for ${esc(report.reference)}">
        ${['Pending', 'In Progress', 'Resolved', 'Rejected'].map(status => `<option ${status === report.status ? 'selected' : ''}>${status}</option>`).join('')}
      </select></label>
      <label>Update note (optional)<textarea name="note" maxlength="1000" aria-label="Update note for ${esc(report.reference)}"></textarea></label>
      <button class="btn" type="submit">Save status</button>
    </form>
    <div class="actions report-card-actions admin-only">
      <button class="btn danger-ghost delete-report" type="button" data-id="${esc(report.id)}">Delete report</button>
    </div>` : `<div class="actions report-card-actions">
      <a class="btn ghost" href="report.html?id=${encodeURIComponent(report.id)}">Edit</a>
      <button class="btn danger-ghost delete-report" type="button" data-id="${esc(report.id)}">Delete report</button>
    </div>`}
  </article>`;
}

/* ---------- page views ---------- */
function home() {
  return `
  <section class="hero"><div class="wrap hero-center"><div class="hero-board">
    <span class="eyebrow">Property Maintenance and resident well-being</span>
    <h1>Welcome to <span>ResiCare</span></h1>
    <p class="sub hero-sub-clean">Your Gateway to Financial Assistance and Support.</p>
    <p class="desc">ResiCare is an online community portal that makes it easier for residents to stay connected with their community. Our goal is to give everyone a simple, friendly way to speak up, get support and stay informed.</p>
    <div class="hero-actions">
      <a class="btn cyan" href="#board" data-scroll="board">Explore Financial Assistance</a>
      <a class="btn ghost" href="report.html">Submit a Report</a>
    </div>
  </div></div></section>

  <section class="board band" id="board"><div class="wrap">
    <h2 class="board-title reveal">Information Board</h2>
    <p class="board-sub reveal">Browse current notices and financial support information. Stay updated with the latest residential announcements.</p>
    <div class="slider reveal" id="boardSlider">
      <button class="arrow prev" type="button" aria-label="Previous programme">${ic('left')}</button>
      <div class="viewport"><div class="track">
        <article class="prog notice-card">
          <div class="prog-top">
            <img class="board-logo notice-board-logo" src="assets/notice-logo.webp" alt="Important announcement">
            <div><h3>Notice</h3><span class="tag">Important announcement</span></div>
          </div>
          <p class="notice-title">Water disruption notice</p>
          <dl class="notice-info">
            <div><dt>Date</dt><dd>Sunday, 20 December 2026</dd></div>
            <div><dt>Time</dt><dd>10:00 am to 4:00 pm</dd></div>
            <div><dt>Details</dt><dd>Scheduled pipe maintenance for Blocks A to C. Water supply will be off during this time. Please store water in advance.</dd></div>
          </dl>
        </article>
        ${PROGRAMMES.map(p => `<article class="prog">
          <div class="prog-top">
            ${p.code === 'MK' ? `<img class="board-logo mykasih-board-logo" src="assets/mykasih-logo.webp" alt="MyKasih logo">` : p.code === 'MARA' ? `<img class="board-logo mara-board-logo" src="assets/mara-logo.webp" alt="MARA logo">` : `<img class="board-logo budi-board-logo" src="assets/budi-madani-logo.webp" alt="BUDI MADANI logo">`}
            <div><h3>${p.name}</h3><span class="tag">${p.tag}</span></div>
          </div>
          <p>${p.desc}</p>
          <a class="btn sm" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit Website ${ic('ext')}</a>
          <a class="stretch" href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="Open ${p.name} official website"></a>
        </article>`).join('')}
      </div></div>
      <button class="arrow next" type="button" aria-label="Next programme">${ic('right')}</button>
    </div>
    <div class="dots"></div>
  </div></section>`;
}

function report() {
  return `
  <div class="wrap page-top"><h1>Submit a report</h1>
    <p>Describe the issue and attach any photos or videos that help us understand it.</p></div>
  <section class="band band-tight"><div class="wrap wrap-narrow">
    <div id="rep-form">
      <form class="panel" id="repForm" novalidate>
        <h3>Report details</h3><p class="sub">Fields marked with a missing value will be highlighted before you submit.</p>
        <div class="form-grid">
          ${f('rp-title', 'Report title or subject', { full: true, ph: 'e.g. Broken streetlight near Block C' })}
          <div class="field"><label for="rp-cat">Category</label>
            <select id="rp-cat" name="rp-cat" required aria-describedby="e-rp-cat">
              <option value="">Select one</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety">Safety</option>
              <option value="Health">Health</option>
              <option value="Community">Community</option>
              <option value="Other">Other</option>
            </select>
            <div class="error" id="e-rp-cat" role="alert"></div>
          </div>
          ${f('rp-loc', 'Location', { ph: 'Block, unit or area' })}
          ${ta('rp-desc', 'Report description', { full: true, ph: 'Describe what happened, where it happened and when. Include anything that helps us act quickly.' })}
        </div>
        <div class="field"><span class="lbl">Image or video attachment</span>
          <label class="drop" for="rp-files">
            <span class="ci">${ic('upload')}</span><strong>Choose photos or videos</strong><span class="hint">JPG, PNG or MP4, up to 50 MB each</span>
            <input id="rp-files" type="file" accept="image/*,video/*" multiple>
          </label>
          <ul class="files" id="rp-list"></ul>
        </div>
        <div class="actions"><button class="btn" type="submit">Submit report</button><a class="link" href="home.html">Cancel</a></div>
      </form>
    </div>
    <section class="panel success" id="rep-done" hidden>
      <div class="ok">${ic('check')}</div>
      <h2>Report submitted</h2>
      <p>Thank you. Your reference is <strong id="rep-ref"></strong>. Track your report in My Reports.</p>
      <div class="row"><a class="btn" href="my-reports.html">My Reports</a><button class="btn ghost" type="button" id="rep-again">Submit another</button></div>
    </section>
  </div></section>`;
}

function financial() {
  return `
  <div class="wrap page-top"><h1>Financial support in Malaysia</h1>
    <p>Ten government, scholarship and welfare programmes you can explore. Select Visit website to open the official site.</p></div>
  <section class="band band-tight"><div class="wrap">
    <div class="fs-grid">
      ${FIN_PROGRAMMES.map(p => `<article class="fs-card card">
        <div class="fs-img"><img src="${p.img}" alt="${esc(p.alt)}" loading="lazy" class="${p.fit === 'contain' ? 'img-contain' : ''}"></div>
        <div class="fs-body">
          <span class="fs-cat">${p.cat}</span>
          <h3>${p.name}</h3>
          <p><b>Type of support:</b> ${p.type}</p>
          <p><b>Who is eligible:</b> ${p.who}</p>
          <a class="btn ghost sm" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit website ${ic('ext')}</a>
        </div>
      </article>`).join('')}
    </div>
  </div></section>`;
}

function contact() {
  const tel = n => 'tel:' + n.replace(/[^\d+]/g, '');
  const person = (p, cls) => `<div class="org-node ${cls}">
      <h3>${p.name}</h3>
      <div class="role">${p.role}</div>
      <div class="c"><a href="mailto:${p.email}">${p.email}</a><a href="${tel(p.phone)}">${p.phone}</a></div></div>`;
  const ceo = { name: 'Ahmad Nasihin Shaharudin', role: 'Director (Chief Executive Officer)', email: 'ahmad.nasihin@resicare.com.my', phone: '+60 3-2100 4500' };
  const dirs = [
    { name: 'Iffa Irdiena Ismail', role: 'Director, Operations', email: 'iffa.irdiena@resicare.com.my', phone: '+60 3-2100 4511' },
    { name: 'Ain Akasyah Omar', role: 'Director, Community Support', email: 'ain.akasyah@resicare.com.my', phone: '+60 3-2100 4522' },
    { name: 'Muneswari A/P Jeyaraja', role: 'Director, Finance and Admin', email: 'muneswari.jeyaraja@resicare.com.my', phone: '+60 3-2100 4533' }
  ];
  const mgrs = [
    { name: 'Sawsan Ahmed Saed', role: 'Manager, Operations', email: 'sawsan.ahmed@resicare.com.my', phone: '+60 3-2100 4544' },
    { name: 'Jawharah Mutee Abdul Salaam', role: 'Manager, Community Support', email: 'jawharah.mutee@resicare.com.my', phone: '+60 3-2100 4555' },
    { name: 'Yahye Mohamed Elmi Ahmed', role: 'Manager, Finance and Admin', email: 'yahye.elmi@resicare.com.my', phone: '+60 3-2100 4566' }
  ];
  return `
  <div class="wrap page-top"><h1>Our management team</h1>
    <p>Reach the right person, or write to us and our team will reply.</p></div>
  <section class="band band-tight"><div class="wrap">
    <div class="panel org-panel">
      <h3>Organisation chart</h3><p class="sub">Select an email or phone number to contact that person directly.</p>
      <div class="org">
        <div class="org-row first">${person(ceo, 'chief')}</div>
        <div class="org-row multi lvl2">${dirs.map(d => person(d, 'dir')).join('')}</div>
        <div class="org-row multi">${mgrs.map(m => person(m, 'mgr')).join('')}</div>
      </div>
    </div>
    <div class="contact-grid">
      <a class="card ci-card" href="mailto:info@resicare.com.my"><div class="ic">${ic('mail')}</div><div><b>Email</b><span>info@resicare.com.my</span><div class="hint" style="margin-top:6px">We reply within 2 working days</div></div></a>
      <a class="card ci-card" href="tel:+60321004000"><div class="ic">${ic('phone')}</div><div><b>Phone</b><span>+60 3-2100 4000</span><div class="hint" style="margin-top:6px">Mon to Fri, 9:00 am to 5:30 pm</div></div></a>
      <div class="card ci-card"><div class="ic">${ic('pin')}</div><div><b>Office</b><span>Level 8, Menara Harmoni, 50450 Kuala Lumpur</span><div class="hint" style="margin-top:6px">Visits by appointment</div></div></div>
    </div>
  </div></section>`;
}

function facilities() {
  const items = [
    { name: 'Swimming pool', icon: '🏊', hours: '10 a.m. - 10 p.m.', note: 'Every day', video: 'Pool.mp4' },
    { name: 'Gym', icon: '🏋️', hours: '10 a.m. - 10 p.m.', note: 'Every day', video: 'Gym.mp4' },
    { name: 'Games room', icon: '🎱', hours: '10 a.m. - 10 p.m.', note: 'Every day', video: 'Game.mp4' },
    { name: 'Playground', icon: '🛝', hours: '10 a.m. - 10 p.m.', note: 'Every day', video: 'Playground.mp4' },
    { name: 'BBQ area', icon: '♨️', hours: '10 a.m. - 10 p.m.', note: 'Every day', video: 'BBQ Area.mp4' }
  ];
  return `
  <div class="wrap page-top"><h1>Facilities</h1>
    <p>Find a convenient time to enjoy the shared spaces in your community.</p></div>
  <section class="band band-tight"><div class="wrap">
    <p class="notice">Indicative operating hours. Please check with building management for current hours, closures and booking requirements.</p>
    <div class="facilities-grid">${items.map((item, index) => `
      <article id="facility-${index + 1}" class="card facility-card">
        <div class="facility-icon" aria-hidden="true">${item.icon}</div>
        <div><h2>${item.name}</h2><p><strong>Operating hours:</strong> ${item.hours}</p><p>${item.note}</p></div>
      </article>`).join('')}</div>
    <section id="facilities-video" class="panel facility-video" aria-labelledby="facilities-video-title">
      <h2 id="facilities-video-title">Facilities video tour</h2>
      <p class="sub">Take a look at the shared facilities available in the community.</p>
      <div class="facility-video-grid">
        ${items.map(item => `
          <article class="facility-video-card">
            <h3>${item.name}</h3>
            <p class="facility-hours"><strong>Operation hours:</strong> 10 a.m. - 10 p.m. every day</p>
            <video controls playsinline preload="metadata" aria-label="${item.name} facilities video">
              <source src="assets/${item.video}" type="video/mp4">
              Your browser does not support HTML video.
            </video>
          </article>`).join('')}
      </div>
    </section>
  </div></section>`;
}

function notification() {
  return `
  <div class="wrap page-top"><h1>Notifications</h1>
    <p>Check here for updates about the status of your Report Form.</p></div>
  <section class="band band-tight"><div class="wrap notification-panel">
    <div class="panel notification-empty"><div class="ic" aria-hidden="true">${ic('mail')}</div><div>
      <h2>No report status updates yet</h2>
      <p>When a report status update is available, it will appear here. For help with an existing report, contact the team and include your reference number.</p>
      <a class="btn ghost" href="contact.html">Contact Us</a>
    </div></div>
  </div></section>`;
}

function profile() {
  return `
  <div class="wrap page-top"><h1>Your profile</h1>
    <p>Keep your details up to date so we can reach you about your reports.</p></div>
  <section class="band band-tight"><div class="wrap profile">
    <aside class="panel" style="margin-top:0">
      <div class="who">
        <div class="avatar" id="avatar">${user.photo ? `<img src="${esc(user.photo)}" alt="Profile picture">` : initials(user.name)}</div>
        <h2>${esc(user.name)}</h2><p>@${esc(user.username)}</p>
      </div>
      <div class="side-btns">
        <label class="btn ghost" style="cursor:pointer">${ic('camera')}Change picture<input id="photo" type="file" accept="image/*" hidden></label>
        <a class="btn ghost" href="password.html">${ic('key')}Change Password</a>
        <a class="btn danger-ghost" href="login.html" id="logout">${ic('logout')}Log out</a>
      </div>
      <div class="kv"><div><span>Reports submitted</span><span>${esc(user.report_count)}</span></div></div>
      <a class="btn ghost block" href="my-reports.html" style="margin-top:16px">My Reports</a>
    </aside>
    <form class="panel" id="profForm" novalidate style="margin-top:0">
      <h3>Account details</h3><p class="sub">Update your information below.</p>
      <div class="form-grid">
        ${f('pr-name', 'Full name', { value: user.name, ac: 'name', full: true })}
        ${f('pr-addr', 'Address', { value: user.address, ac: 'street-address', full: true })}
        ${f('pr-email', 'Email', { type: 'email', value: user.email, ac: 'email' })}
        ${f('pr-user', 'Username', { value: user.username, ac: 'username' })}
      </div>
      <div class="actions"><button class="btn" type="submit">Update Profile</button></div>
    </form>
  </div></section>`;
}

function password() {
  return `
  <div class="wrap page-top"><span class="eyebrow">Account security</span><h1>Change password</h1>
    <p>Choose a new password with at least 8 characters.</p></div>
  <section class="band band-tight"><div class="wrap wrap-form">
    <form class="panel" id="pwForm" novalidate>
      <div class="form-grid">
        ${f('pw-current', 'Current Password', { type: 'password', ac: 'current-password', full: true })}
        ${f('pw-new', 'New Password', { type: 'password', ph: 'At least 8 characters', extra: 'data-min="8"', ac: 'new-password', full: true })}
        ${f('pw-re', 'Re-enter Password', { type: 'password', ph: 'Type the new password again', ac: 'new-password', full: true })}
      </div>
      <div class="actions"><button class="btn" type="submit">Save</button><a class="link" href="profile.html">Cancel</a></div>
    </form>
  </div></section>`;
}

function signup() {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-badge">${ic('user')}</div>
    <h1>Create your account</h1>
    <p>Register once to submit and track reports.</p>
    <form id="suForm" novalidate>
      ${f('su-name', 'Name', { ph: 'Your full name', ac: 'name' })}
      ${f('su-addr', 'Address', { ph: 'Street, area, postcode and city', ac: 'street-address' })}
      ${f('su-email', 'Email', { type: 'email', ph: 'name@example.com', ac: 'email' })}
      ${f('su-user', 'Username', { ph: 'Choose a username', ac: 'username' })}
      ${f('su-pass', 'Password', { type: 'password', ph: 'At least 8 characters', extra: 'data-min="8"', ac: 'new-password' })}
      <button class="btn" type="submit">Sign Up</button>
    </form>
    <p class="foot">Already have an account? <a class="link" href="login.html">Log in</a></p>
  </div></div>`;
}

function login() {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img class="auth-logo" src="assets/resicare-logo.webp" alt="ResiCare circular house logo" width="144" height="144"><div class="auth-wordmark">ResiCare</div></div>
    <h1>Log in</h1>
    <p>Welcome back. Log in to manage your reports.</p>
    <form id="loForm" novalidate>
      ${f('lo-user', 'Username', { ph: 'Your username', ac: 'username' })}
      ${f('lo-pass', 'Password', { type: 'password', ph: 'Your password', ac: 'current-password' })}
      <div class="row-link"><a class="link" href="forgot.html">Forgot Password?</a></div>
      <button class="btn" type="submit">Login</button>
    </form>
    <p class="foot">New to ResiCare? <a class="link" href="signup.html">Create an account</a></p>
  </div></div>`;
}

function auth() {
  const boxes = [0, 1, 2, 3, 4, 5].map(i => `<input type="text" inputmode="numeric" maxlength="1" autocomplete="one-time-code" aria-label="Digit ${i + 1}" data-otp="${i}">`).join('');
  return `<div class="auth"><div class="auth-card" style="text-align:center">
    <div class="auth-badge" style="margin-left:auto;margin-right:auto">${ic('mail')}</div>
    <h1>Authentication code</h1>
    <p>Please enter 6-digit authentication code.</p>
    <form id="otpForm" novalidate>
      <div class="otp" id="otp">${boxes}</div>
      <div class="otp-err error" id="e-otp" role="alert"></div>
      <button class="btn cyan" type="submit">Verify and continue</button>
    </form>
    <p class="foot">Didn\u2019t get a code? <button class="link" type="button" id="resend">Resend code</button></p>
  </div></div>`;
}

function forgot() {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img class="auth-logo" src="assets/resicare-logo.webp" alt="ResiCare circular house logo" width="144" height="144"><div class="auth-wordmark">ResiCare</div></div>
    <h1>Forgot password</h1>
    <p>Enter your email and we will send you a reset link.</p>
    <div id="fp-step">
      <form id="fpForm" novalidate>
        ${f('fp-email', 'Email', { type: 'email', ph: 'name@example.com', ac: 'email' })}
        <button class="btn" type="submit">Send Reset Link</button>
      </form>
    </div>
    <div id="fp-done" hidden>
      <div class="notice">${ic('check')}<div><b>Please check your inbox for the reset link.</b><div class="muted" id="fp-to" style="margin-top:4px;font-size:15px"></div></div></div>
    </div>
    <p class="foot"><a class="link" href="login.html">Back to login</a></p>
  </div></div>`;
}

function privacy() {
  const block = (t, b) => `<h3 style="margin-bottom:8px">${t}</h3><p class="muted" style="margin-bottom:24px">${b}</p>`;
  return `
  <div class="wrap page-top"><h1>Privacy Policy</h1>
    <p>How ResiCare looks after the information you give us.</p></div>
  <section class="band band-tight"><div class="wrap wrap-narrow"><div class="panel">
    ${block('What we collect', 'The details you enter when you create an account, submit a report, apply for financial support or update your profile, such as your name, address, email and documents you upload.')}
    ${block('How we use it', 'We use your information only to manage your account, review your reports and applications, and contact you about them.')}
    ${block('Who can see it', 'Only ResiCare staff who handle your request can see your information. We do not sell it or share it for marketing.')}
    ${block('Your choices', 'You can update your details or change your password from your profile at any time. To ask for your information to be removed, contact us through the Contact Us page.')}
  </div></div></section>`;
}

function myreports() {
  return reportsPage('My Reports', 'View, edit and track the reports you have submitted.');
}

function admin() {
  return reportsPage('Report Administration', 'Review resident reports, open attachments and update their status.');
}

function resetpassword() {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img class="auth-logo" src="assets/resicare-logo.webp" alt="ResiCare circular house logo" width="144" height="144"><div class="auth-wordmark">ResiCare</div></div>
    <h1>Reset password</h1>
    <p>Choose a new password with at least 8 characters.</p>
    <div id="rp-step">
      <form id="resetPwForm" novalidate>
        ${f('rp-new', 'New Password', { type: 'password', ph: 'At least 8 characters', extra: 'data-min="8"', ac: 'new-password' })}
        ${f('rp-re', 'Confirm New Password', { type: 'password', ph: 'Type the new password again', ac: 'new-password' })}
        <button class="btn" type="submit">Update Password</button>
      </form>
    </div>
    <div id="rp-done" hidden>
      <div class="notice">${ic('check')}<div><b>Your password has been updated.</b><div class="muted" style="margin-top:4px;font-size:15px">You can now log in with your new password.</div></div></div>
    </div>
    <p class="foot"><a class="link" href="login.html">Back to login</a></p>
  </div></div>`;
}
