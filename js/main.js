
/* ---------- icons ---------- */
const I = {
  wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  send:'<path d="M4 12l16-8-6 16-2-7z"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  left:'<path d="M15 5l-7 7 7 7"/>',
  right:'<path d="M9 5l7 7-7 7"/>',
  ext:'<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  logout:'<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
};
const ic = (n, cls='') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}">${I[n]}</svg>`;

/* ---------- content ---------- */
const PROGRAMMES = [
  {code:'MK', name:'MyKasih', tag:'Government aid portal',
   desc:'The official MyKasih portal for government aid programmes, with eligibility information and the latest aid updates.',
   url:'https://www.mykasih.com.my'},
  {code:'MARA', name:'MARA Education Financing', tag:'Scholarships & education',
   desc:'Explore MARA education financing and scholarship opportunities for eligible Malaysian students. Visit the official MARA website for current programmes, requirements and application details.',
   url:'https://www.mara.gov.my/'},
  {code:'BM', name:'BUDI MADANI', tag:'Fuel subsidy',
   desc:'The official BUDI MADANI portal for the government\u2019s fuel subsidy programme, including registration and eligibility.',
   url:'https://www.budimadani.gov.my'}
];
let user = {name:'', address:'', email:'', username:'', photo:null, report_count:0};

/* ---------- helpers ---------- */
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = b => b > 1048576 ? (b/1048576).toFixed(1)+' MB' : Math.max(1, Math.round(b/1024))+' KB';
const initials = n => n.split(/\s+/).filter(Boolean).slice(0,2).map(w => w[0].toUpperCase()).join('');
function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2800); }
const f = (id, label, o = {}) => `<div class="field ${o.full?'full':''}">
  <label for="${id}">${label}</label>
  <input id="${id}" name="${id}" type="${o.type||'text'}" value="${esc(o.value||'')}" placeholder="${esc(o.ph||'')}" autocomplete="${o.ac||'off'}" ${o.extra||''}>
  <div class="error" id="e-${id}" role="alert"></div></div>`;
const sel = (id, label, opts, o = {}) => `<div class="field ${o.full?'full':''}">
  <label for="${id}">${label}</label>
  <select id="${id}" name="${id}">${opts.map((v,i) => `<option value="${esc(v)}">${i===0 ? 'Select one' : esc(v)}</option>`).join('')}</select>
  <div class="error" id="e-${id}" role="alert"></div></div>`;
const ta = (id, label, o = {}) => `<div class="field ${o.full?'full':''}">
  <label for="${id}">${label}</label>
  <textarea id="${id}" name="${id}" placeholder="${esc(o.ph||'')}"></textarea>
  <div class="error" id="e-${id}" role="alert"></div></div>`;
/* marks required fields; returns true when all pass */
function validate(root, rules){
  let ok = true, first = null;
  for (const [id, msg] of Object.entries(rules)){
    const el = root.querySelector('#' + id), err = root.querySelector('#e-' + id);
    if (!el) continue;
    const v = el.value.trim();
    const bad = !v || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) || (el.dataset.min && v.length < +el.dataset.min);
    if (err) err.textContent = bad ? msg : '';
    el.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (bad){ ok = false; first = first || el; }
  }
  if (first) first.focus();
  return ok;
}
function fileList(root, inputId, listId){
  const inp = root.querySelector('#' + inputId), list = root.querySelector('#' + listId), files = [];
  const draw = () => list.innerHTML = files.map((x, i) => `<li>${ic('file')}<span class="name">${esc(x.name)}</span><small>${fmt(x.size)}</small><button type="button" class="link" data-rm="${i}">Remove</button></li>`).join('');
  inp.addEventListener('change', () => { [...inp.files].forEach(x => files.push(x)); inp.value = ''; draw(); });
  list.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b){ files.splice(+b.dataset.rm, 1); draw(); } });
  return files;
}
const go = r => { location.href = r + '.html'; };

/* ---------- information board slider ---------- */
function slider(root){
  const viewport = root.querySelector('.viewport'), track = root.querySelector('.track');
  const slides = [...track.children], dots = document.querySelector('#board .dots');
  const GAP = 22;
  let perView = 2, idx = 0, step = 0, count = 0, timer = null, hover = false;
  const maxIdx = () => Math.max(0, slides.length - perView);

  function size(){
    perView = innerWidth < 640 ? 1 : 2;
    const w = (viewport.clientWidth - 8 - GAP * (perView - 1)) / perView;
    slides.forEach(s => { s.style.width = w + 'px'; s.style.marginRight = GAP + 'px'; });
    step = w + GAP;
    if (idx > maxIdx()) idx = 0;
    dots.innerHTML = Array.from({length: maxIdx() + 1}, (_, i) => `<button type="button" aria-label="Show programme set ${i+1}"></button>`).join('');
    [...dots.children].forEach((d, i) => d.addEventListener('click', () => { go2(i); restart(); }));
    show(false);
  }
  function show(animate = true){
    track.style.transition = animate ? '' : 'none';
    track.style.transform = `translateX(${-idx * step}px)`;
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    if (!animate) requestAnimationFrame(() => track.style.transition = '');
  }
  function go2(i){ idx = i; show(); }
  function next(){ idx = idx >= maxIdx() ? 0 : idx + 1; show(); }
  function prev(){ idx = idx <= 0 ? maxIdx() : idx - 1; show(); }
  function restart(){ clearInterval(timer); if (!hover) timer = setInterval(next, 4500); }

  root.querySelector('.next').addEventListener('click', () => { next(); restart(); });
  root.querySelector('.prev').addEventListener('click', () => { prev(); restart(); });
  root.addEventListener('mouseenter', () => { hover = true; clearInterval(timer); });
  root.addEventListener('mouseleave', () => { hover = false; restart(); });
  root.addEventListener('focusin', () => { hover = true; clearInterval(timer); });
  root.addEventListener('focusout', () => { hover = false; restart(); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (root.isConnected) size(); }, 120); });
  size(); restart();
  window._sliderStop = () => clearInterval(timer);
}

/* ---------- pages ---------- */
function home(){
  return `
  <section class="hero"><div class="wrap hero-center"><div class="hero-board">
    <span class="eyebrow">Property Maintenance and resident well-being</span>
    <h1>Welcome to <span>ResiCare</span></h1>
    <p class="sub" style="color:#737373;text-align:center;direction:ltr;font-size:22px;line-height:1.55;line-height:round(down, 1.55em, 1px);font-family:'YAFcf7zkXN0,0'"><canva-richtext style="display:contents"><span style="font-weight:600;font-kerning:normal">Your Gateway to Financial Assistance and Support.</span></canva-richtext></p>
    <p class="desc">ResiCare is an online community portal that makes it easier for residents to stay connected with their community. Our goal is to give everyone a simple, friendly way to speak up, get support and stay informed.</p>
    <div class="hero-actions">
      <a class="btn cyan" href="#board" data-scroll="board">Explore Financial Assistance</a>
      <a class="btn ghost" href="report.html">Submit a Report</a>
    </div>
  </div></div></section>

  <section class="board band" id="board"><div class="wrap">
    <h2 class="board-title reveal">Information Board</h2>
    <p class="board-sub reveal" style="color:#5a6b82;text-align:center;direction:ltr;letter-spacing:0.035em;font-size:18px;line-height:1.55;line-height:round(down, 1.55em, 1px)"><canva-richtext style="display:contents"><span style="font-kerning:normal">Browse current notices and financial support information. S</span><span style="font-kerning:normal">t</span><span style="font-kerning:normal">ay upd</span><span style="font-kerning:normal">at</span><span style="font-kerning:normal">ed</span><span style="font-kerning:normal"> with</span><span style="font-kerning:normal"> </span><span style="font-kerning:normal">the la</span><span style="font-kerning:normal">test res</span><span style="font-kerning:normal">ident</span><span style="font-kerning:normal">ial announc</span><span style="font-kerning:normal">ement</span><span style="font-kerning:normal">s</span><span style="font-kerning:normal">.</span></canva-richtext></p>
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
  </div></section>
`;
}
function report(){
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Submit a report</h1>
    <p style="max-width:none">Describe the issue and attach any photos or videos that help us understand it.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap" style="max-width:820px">
    <div id="rep-form">
      <form class="panel" id="repForm" novalidate>
        <h3>Report details</h3><p class="sub">Fields marked with a missing value will be highlighted before you submit.</p>
        <div class="form-grid">
          ${f('rp-title','Report title or subject',{full:true, ph:'e.g. Broken streetlight near Block C'})}
          <div class="field"><label for="rp-cat">Category</label>
            <select id="rp-cat" name="rp-cat" class="canva-dropdown" required aria-describedby="e-rp-cat">
              <option value="">Select one</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Safety">Safety</option>
              <option value="Health">Health</option>
              <option value="Community">Community</option>
              <option value="Other">Other</option>
            </select>
            <div class="error" id="e-rp-cat" role="alert"></div>
          </div>
          ${f('rp-loc','Location',{ph:'Block, unit or area'})}
          ${ta('rp-desc','Report description',{full:true, ph:'Describe what happened, where it happened and when. Include anything that helps us act quickly.'})}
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
const FIN_PROGRAMMES = [
  {name:'BUDI MADANI', cat:'Fuel subsidy', type:'Targeted fuel subsidy for eligible vehicle owners and registered smallholders.', who:'Eligible Malaysians, including private diesel-vehicle owners and registered small farmers. Conditions differ by category.', url:'https://www.budimadani.gov.my', img:'https://budidiesel.gov.my/images/Popup_BUDI_Madani_V6.png', alt:'Hand holding a green fuel nozzle at a petrol station'},
  {name:'SARA (Sumbangan Asas Rahmah)', cat:'Cash aid', type:'Monthly credit linked to your MyKad for approved essential purchases.', who:'Approved Sumbangan Asas Rahmah (STR) recipients under the current scheme.', url:'https://sara.gov.my', img:'https://www.sara.gov.my/images/open-graph-sara2026.jpg', alt:'Hands exchanging Malaysian ringgit notes'},
  {name:'MyKasih Foundation', cat:'Food aid', type:'Food aid programmes and support for the SARA scheme.', who:'Eligible low-income households. Selection depends on the programme.', url:'https://www.mykasih.com.my', img:'https://mykasih.com.my/wp-content/uploads/2026/10/MyKasih-LMS.png', alt:'Volunteer organising food donations at a community centre'},
  {name:'PTPTN Student Loan', cat:'Education loan', type:'Repayable loan for higher education in approved courses.', who:'Malaysian students aged 45 or below in approved courses, subject to income and other conditions.', url:'https://www.ptptn.gov.my', img:'https://www.ptptn.gov.my/wp-content/uploads/2026/10/Banner-Portal-Belanjawan-2027-1024x569.jpeg', alt:'Two students studying together in a library'},
  {name:'MARA Education Financing', cat:'Scholarship and loan', type:'Education loans for study in Malaysia and abroad.', who:'Eligible Bumiputera students in MARA-approved programmes.', url:'https://www.mara.gov.my', img:'https://mara.b-cdn.net/wp-content/uploads/2026/09/60ThnMARA_1500x630_pixel-portalMARA.jpg_edited-scaled.jpg', alt:'Students discussing a textbook in a university library'},
  {name:'JPA Government Scholarship', cat:'Scholarship', type:'Government sponsorship for study, including some convertible loans.', who:'Eligible Malaysian students. Academic, income and study-level requirements vary by scheme.', url:'https://www.jpa.gov.my', img:'https://epelanggan.jpa.gov.my/images/imagedited/logo.png?v=2.0.1', fit:'contain', alt:'Jabatan Perkhidmatan Awam (JPA) logo'},
  {name:'Khazanah Scholarship', cat:'Scholarship', type:'Funding for high-achieving students, including overseas study and leadership development.', who:'High-achieving students. Eligibility varies by award; the Global Scholarship is for Malaysians studying abroad.', url:'https://www.yayasankhazanah.com.my', img:'https://apply.yayasankhazanah.com.my/img/YK%20Master%20Brand%20Logo.png', fit:'contain', alt:'Students focused on studying in a university library'},
  {name:'TEKUN Nasional', cat:'Business financing', type:'Repayable financing to start or grow a small business.', who:'Bumiputera entrepreneurs with qualifying businesses. Eligibility varies by scheme.', url:'https://www.tekun.gov.my', img:'https://www.tekun.gov.my/wp-content/uploads/2025/05/TEKUN-Banner-1536x895.png', alt:'Female shop owner turning her sign at a florist'},
  {name:'JKM Child and Disability Aid', cat:'Welfare aid', type:'Welfare assistance for children and persons with disabilities.', who:'Eligible families caring for children, and eligible persons with disabilities or their carers, depending on the scheme.', url:'https://www.jkm.gov.my', img:'https://www.jkm.gov.my/images/01-Utama/slides/banner-oku.png', alt:'Parents helping their daughter with homework at home'},
  {name:'PERKESO (SOCSO)', cat:'Social security', type:'Protection for employment injury and invalidity, with benefits set by each scheme.', who:'Covered employees and, under separate schemes, eligible self-employed people and housewives.', url:'https://www.perkeso.gov.my', img:'https://images.pexels.com/photos/37556455/pexels-photo-37556455.jpeg', alt:'Construction worker wearing a hard hat and reflective vest'}
];
function financial(){
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Financial support in Malaysia</h1>
    <p style="max-width:none;white-space:nowrap">Ten government, scholarship and welfare programmes you can explore. Select Visit website to open the official site.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap">
    <div class="fs-grid">
      ${FIN_PROGRAMMES.map(p => `<article class="fs-card card">
        <div class="fs-img"><img src="${p.img}" alt="${esc(p.alt)}" loading="lazy" style="object-fit:${p.fit||'cover'}${p.fit ? ';padding:36px;box-sizing:border-box' : ''}"></div>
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
function contact(){
  const tel = n => 'tel:' + n.replace(/[^\d+]/g, '');
  const person = (p, cls) => `<div class="org-node ${cls}">
      <h3>${p.name}</h3>
      <div class="role">${p.role}</div>
      <div class="c"><a href="mailto:${p.email}">${p.email}</a><a href="${tel(p.phone)}">${p.phone}</a></div></div>`;
  const ceo = {name:'Ahmad Nasihin Shaharudin', role:'Director (Chief Executive Officer)', email:'ahmad.nasihin@resicare.com.my', phone:'+60 3-2100 4500'};
  const dirs = [
    {name:'Iffa Irdiena Ismail', role:'Director, Operations', email:'iffa.irdiena@resicare.com.my', phone:'+60 3-2100 4511'},
    {name:'Ain Akasyah Omar', role:'Director, Community Support', email:'ain.akasyah@resicare.com.my', phone:'+60 3-2100 4522'},
    {name:'Muneswari A/P Jeyaraja', role:'Director, Finance and Admin', email:'muneswari.jeyaraja@resicare.com.my', phone:'+60 3-2100 4533'}
  ];
  const mgrs = [
    {name:'Sawsan Ahmed Saed', role:'Manager, Operations', email:'sawsan.ahmed@resicare.com.my', phone:'+60 3-2100 4544'},
    {name:'Jawharah Mutee Abdul Salaam', role:'Manager, Community Support', email:'jawharah.mutee@resicare.com.my', phone:'+60 3-2100 4555'},
    {name:'Yahye Mohamed Elmi Ahmed', role:'Manager, Finance and Admin', email:'yahye.elmi@resicare.com.my', phone:'+60 3-2100 4566'}
  ];
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Our management team</h1>
    <p>Reach the right person, or write to us and our team will reply.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap">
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

function facilities(){
  const items = [
    {name:'Swimming pool', icon:'🏊', hours:'10 a.m. - 10 p.m.', note:'Every day', video:'Pool.mp4'},
    {name:'Gym', icon:'🏋️', hours:'10 a.m. - 10 p.m.', note:'Every day', video:'Gym.mp4'},
    {name:'Games room', icon:'🎱', hours:'10 a.m. - 10 p.m.', note:'Every day', video:'Game.mp4'},
    {name:'Playground', icon:'🛝', hours:'10 a.m. - 10 p.m.', note:'Every day', video:'Playground.mp4'},
    {name:'BBQ area', icon:'♨️', hours:'10 a.m. - 10 p.m.', note:'Every day', video:'BBQ Area.mp4'}
  ];
  return `
  <div class="wrap page-top"><h1>Facilities</h1>
    <p>Find a convenient time to enjoy the shared spaces in your community.</p></div>
  <section class="band canva-section" style="padding-top:28px"><div class="wrap">
    <p class="notice canva-banner">Indicative operating hours. Please check with building management for current hours, closures and booking requirements.</p>
    <div class="facilities-grid canva-list">${items.map((item, index) => `
      <article id="facility-${index + 1}" class="card facility-card canva-card">
        <div class="facility-icon" aria-hidden="true">${item.icon}</div>
        <div><h2>${item.name}</h2><p><strong>Operating hours:</strong> ${item.hours}</p><p>${item.note}</p></div>
      </article>`).join('')}</div>
    <section id="facilities-video" class="panel facility-video canva-panel" aria-labelledby="facilities-video-title">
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

function notification(){
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Notifications</h1>
    <p>Check here for updates about the status of your Report Form.</p></div>
  <section class="band canva-section" style="padding-top:28px"><div class="wrap notification-panel">
    <div class="panel notification-empty canva-panel"><div class="ic" aria-hidden="true">${ic('mail')}</div><div>
      <h2>No report status updates yet</h2>
      <p>When a report status update is available, it will appear here. For help with an existing report, contact the team and include your reference number.</p>
      <a class="btn ghost canva-button" href="contact.html">Contact Us</a>
    </div></div>
  </div></section>`;
}
function profile(){
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Your profile</h1>
    <p>Keep your details up to date so we can reach you about your reports.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap profile">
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
      <div class="kv"><div><span>Reports submitted</span><span>${esc(user.report_count)}</span></div></div><a class="btn ghost" href="my-reports.html">My Reports</a>
    </aside>
    <form class="panel" id="profForm" novalidate style="margin-top:0">
      <h3>Account details</h3><p class="sub">Update your information below.</p>
      <div class="form-grid">
        ${f('pr-name','Full name',{value:user.name, ac:'name', full:true})}
        ${f('pr-addr','Address',{value:user.address, ac:'street-address', full:true})}
        ${f('pr-email','Email',{type:'email', value:user.email, ac:'email'})}
        ${f('pr-user','Username',{value:user.username, ac:'username'})}
      </div>
      <div class="actions"><button class="btn" type="submit">Update Profile</button></div>
    </form>
  </div></section>`;
}
function password(){
  return `
  <div class="wrap page-top"><span class="eyebrow">Account security</span><h1 style="font-size:40px">Change password</h1>
    <p>Choose a new password with at least 8 characters.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap" style="max-width:640px">
    <form class="panel" id="pwForm" novalidate>
      <div class="form-grid">
        ${f('pw-current','Current Password',{type:'password', ac:'current-password', full:true})}
        ${f('pw-new','New Password',{type:'password', ph:'At least 8 characters', extra:'data-min="8"', ac:'new-password', full:true})}
        ${f('pw-re','Re-enter Password',{type:'password', ph:'Type the new password again', ac:'new-password', full:true})}
      </div>
      <div class="actions"><button class="btn" type="submit">Save</button><a class="link" href="profile.html">Cancel</a></div>
    </form>
  </div></section>`;
}
function signup(){
  return `<div class="auth"><div class="auth-card">
    <div class="auth-badge">${ic('user')}</div>
    <h1>Create your account</h1>
    <p>Register once to submit and track reports.</p>
    <form id="suForm" novalidate>
      ${f('su-name','Name',{ph:'Your full name', ac:'name'})}
      ${f('su-addr','Address',{ph:'Street, area, postcode and city', ac:'street-address'})}
      ${f('su-email','Email',{type:'email', ph:'name@example.com', ac:'email'})}
      ${f('su-user','Username',{ph:'Choose a username', ac:'username'})}
      ${f('su-pass','Password',{type:'password', ph:'At least 8 characters', extra:'data-min="8"', ac:'new-password'})}
      <button class="btn" type="submit">Sign Up</button>
    </form>
    <p class="foot">Already have an account? <a class="link" href="login.html">Log in</a></p>
  </div></div>`;
}
function login(){
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img class="auth-logo canva-image" src="assets/resicare-logo.webp" alt="ResiCare circular house logo" width="144" height="144"><div class="auth-wordmark" style="font-family:'YAFdJn7BSYQ,0';color:#14a4ab;font-weight:800;font-size:28px;letter-spacing:-0.01em;line-height:1.2">ResiCare</div></div>
    <h1>Log in</h1>
    <p>Welcome back. Log in to manage your reports.</p>
    <form id="loForm" novalidate>
      ${f('lo-user','Username',{ph:'Your username', ac:'username'})}
      ${f('lo-pass','Password',{type:'password', ph:'Your password', ac:'current-password'})}
      <div class="row-link"><a class="link" href="forgot.html">Forgot Password?</a></div>
      <button class="btn" type="submit">Login</button>
    </form>
    <p class="foot">New to ResiCare? <a class="link" href="signup.html">Create an account</a></p>
  </div></div>`;
}
function auth(){
  const boxes = [0,1,2,3,4,5].map(i => `<input type="text" inputmode="numeric" maxlength="1" autocomplete="one-time-code" aria-label="Digit ${i+1}" data-otp="${i}">`).join('');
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
function forgot(){
  return `<div class="auth"><div class="auth-card">
    <div class="auth-brand"><img class="auth-logo canva-image" src="assets/resicare-logo.webp" alt="ResiCare circular house logo" width="144" height="144"><div class="auth-wordmark" style="font-family:'YAFdJn7BSYQ,0';color:#14a4ab;font-weight:800;font-size:28px;letter-spacing:-0.01em;line-height:1.2">ResiCare</div></div>
    <h1>Forgot password</h1>
    <p>Enter your email and we will send you a reset link.</p>
    <div id="fp-step">
      <form id="fpForm" novalidate>
        ${f('fp-email','Email',{type:'email', ph:'name@example.com', ac:'email'})}
        <button class="btn" type="submit">Send Reset Link</button>
      </form>
    </div>
    <div id="fp-done" hidden>
      <div class="notice">${ic('check')}<div><b>Please check your inbox for the reset link.</b><div class="muted" id="fp-to" style="margin-top:4px;font-size:15px"></div></div></div>
      <a class="btn ghost" href="login.html">Back to login</a>
    </div>
    <p class="foot"><a class="link" href="login.html">Back to login</a></p>
  </div></div>`;
}

function privacy(){
  const block = (t, b) => `<h3 style="margin-bottom:8px">${t}</h3><p class="muted" style="margin-bottom:24px">${b}</p>`;
  return `
  <div class="wrap page-top"><h1 style="font-size:40px">Privacy Policy</h1>
    <p>How ResiCare looks after the information you give us.</p></div>
  <section class="band" style="padding-top:28px"><div class="wrap" style="max-width:820px"><div class="panel">
    ${block('What we collect', 'The details you enter when you create an account, submit a report, apply for financial support or update your profile, such as your name, address, email and documents you upload.')}
    ${block('How we use it', 'We use your information only to manage your account, review your reports and applications, and contact you about them.')}
    ${block('Who can see it', 'Only ResiCare staff who handle your request can see your information. We do not sell it or share it for marketing.')}
    ${block('Your choices', 'You can update your details or change your password from your profile at any time. To ask for your information to be removed, contact us through the Contact Us page.')}
  </div></div></section>`;
}

/* ---------- binding ---------- */

/* ---------- PHP integration ---------- */
let csrfToken = '';
let limits = {upload_limit: 2 * 1048576, total_upload_limit: 8 * 1048576, max_files: 5};

async function api(action, values = {}, method = 'POST') {
  let url = 'backend/api.php';
  const options = {method, credentials: 'same-origin', cache: 'no-store'};
  if (method === 'GET') {
    url += '?' + new URLSearchParams({action, ...values});
  } else {
    const body = values instanceof FormData ? values : new FormData();
    if (!(values instanceof FormData)) {
      Object.entries(values).forEach(([key, value]) => body.append(key, value));
    }
    body.set('action', action);
    options.body = body;
    options.headers = {'X-CSRF-Token': csrfToken};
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
          ${['Pending','In Progress','Resolved','Rejected'].map(status => `<option>${status}</option>`).join('')}
        </select></label>
        <a class="btn" href="report.html">New report</a>
      </div>
      <p id="report-message" role="status"></p>
      <div id="report-records" aria-live="polite">Loading reports…</div>
    </div></section>`;
}

function myreports() {
  return reportsPage('My Reports', 'View, edit and track the reports you have submitted.');
}

function admin() {
  return reportsPage('Report Administration', 'Review resident reports, open attachments and update their status.');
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
        ${['Pending','In Progress','Resolved','Rejected'].map(status => `<option ${status === report.status ? 'selected' : ''}>${status}</option>`).join('')}
      </select></label>
      <label>Update note (optional)<textarea name="note" maxlength="1000" aria-label="Update note for ${esc(report.reference)}"></textarea></label>
      <button class="btn" type="submit">Save status</button>
    </form>` : `<div class="actions"><a class="btn ghost" href="report.html?id=${encodeURIComponent(report.id)}">Edit</a></div>`}
    <button class="btn danger-ghost delete-report" type="button" data-id="${esc(report.id)}">Delete report</button>
  </article>`;
}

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
          await api('report-delete', {id: button.dataset.id});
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
  // Replacing these properties keeps one active filter handler after a mutation.
  search.oninput = draw;
  status.onchange = draw;
  draw();
}

function showPageError(root, error) {
  const output = document.createElement('p');
  output.className = 'wrap error backend-message';
  output.setAttribute('role', 'alert');
  output.textContent = error.message;
  root.prepend(output);
}


const bind = {
  home(root){
    const items = document.querySelectorAll('#board .reveal');
    if ('IntersectionObserver' in window){
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), {threshold: .15});
      items.forEach(el => io.observe(el));
    } else items.forEach(el => el.classList.add('in'));
    root.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById(a.dataset.scroll).scrollIntoView({behavior:'smooth', block:'start'});
    }));
    const s = root.querySelector('#boardSlider');
    slider(s);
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
        window.scrollTo({top: 0, behavior: 'smooth'});
      });
    });
    root.querySelector('#rep-again').addEventListener('click', () => go('report'));
    if (editId) {
      button.disabled = true;
      try {
        const {report: saved} = await api('report-get', {id: editId}, 'GET');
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
  async myreports(root) {
    await loadReportList(root, false);
  },
  async admin(root) {
    await loadReportList(root, true);
  },
  async notification(root) {
    const {updates} = await api('notifications', {}, 'GET');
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
      if (!validate(form, {'lo-user': 'Enter your username.', 'lo-pass': 'Enter your password.'})) return;
      submitTask(form, async () => {
        const result = await api('login', {
          username: form.querySelector('#lo-user').value,
          password: form.querySelector('#lo-pass').value
        });
        go(result.user.role === 'admin' ? 'admin' : 'home');
      });
    });
  },
  auth(root) {
    // Optional email OTP is not part of the local username/password login flow.
    const card = root.querySelector('.auth-card');
    card.innerHTML = '<h1>Account access</h1><p>Use your username and password to sign in.</p><a class="btn" href="login.html">Log in</a>';
  },
  forgot(root) {
    root.querySelector('#fpForm').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      if (!validate(form, {'fp-email': 'Enter a valid email.'})) return;
      submitTask(form, () => api('forgot', {email: form.querySelector('#fp-email').value}));
    });
  }
};

const pages = {home, report, financial, facilities, contact, notification, profile, password, signup, login, auth, forgot, privacy, myreports, admin};
const titles = {home:'ResiCare', report:'Report Form', financial:'Financial Support', facilities:'Facilities',
  contact:'Contact Us', notification:'Notifications', profile:'Profile', password:'Change Password',
  signup:'Sign Up', login:'Log in', auth:'Authentication', forgot:'Forgot Password',
  privacy:'Privacy Policy', myreports:'My Reports', admin:'Report Administration'};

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
    if (page === 'auth') {
      go(result.user ? 'home' : 'login');
      return;
    }
    const protectedPages = ['report', 'myreports', 'profile', 'password', 'notification', 'admin'];
    if (protectedPages.includes(page) && !result.user) {
      go('login');
      return;
    }
    if (page === 'admin' && result.user.role !== 'admin') {
      app.innerHTML = '<div class="wrap page-top"><h1>Administrator access required</h1><a class="btn" href="my-reports.html">My Reports</a></div>';
      return;
    }
    await render();
  } catch (error) {
    // Public information stays readable while a local database is being set up.
    if (['home','financial','facilities','contact','privacy'].includes(page)) await render();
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

