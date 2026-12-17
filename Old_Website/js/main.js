document.addEventListener("DOMContentLoaded", () => {
  const API = "backend/api.php";
  const menuButton = document.querySelector(".menu-btn");
  const sidebar = document.querySelector(".sidebar");
  if (menuButton && sidebar) menuButton.addEventListener("click", () => sidebar.classList.toggle("open"));
  const currentPage = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".sidebar a[href]").forEach(link => {
    if (link.getAttribute("href") === currentPage) { link.classList.add("active"); link.setAttribute("aria-current", "page"); }
  });
  const message = (form, text, good=false) => {
    const el = form.querySelector(".error");
    if (el) { el.textContent = text; el.style.color = good ? "#18733b" : ""; }
  };
  async function request(data, method="POST") {
    const options = { method, credentials: "same-origin" };
    let url = API;
    if (method === "GET") url += "?" + new URLSearchParams(data);
    else if (data instanceof FormData) options.body = data;
    else { options.headers = {"Content-Type":"application/x-www-form-urlencoded"}; options.body = new URLSearchParams(data); }
    const response = await fetch(url, options);
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || "Request failed.");
    return result;
  }
  const actions = { login:"login", signup:"signup", forgot:"forgot", report:"report-create", profile:"profile", "change-password":"change-password", financial:"financial" };
  document.querySelectorAll("form[data-validate]").forEach(form => {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      message(form, "");
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const editingReportId = form.dataset.demo === "report" ? new URLSearchParams(location.search).get("id") : null;
      const action = form.dataset.demo === "report" && editingReportId ? "report-update" : actions[form.dataset.demo];
      if (!action) return message(form, "This form is not connected to the backend.");
      if (editingReportId) data.set("id", editingReportId);
      data.set("action", action);
      const button = form.querySelector('[type="submit"]');
      if (button) button.disabled = true;
      try {
        const result = await request(data);
        message(form, result.message || "Saved successfully.", true);
        const destinations = {login:"dashboard.html",signup:"dashboard.html",forgot:"reset-sent.html",report:"my-reports.html",profile:"profile.html","change-password":"profile.html",financial:"financial-links.html"};
        if (destinations[form.dataset.demo]) setTimeout(() => location.href = destinations[form.dataset.demo], 650);
      } catch (error) { message(form, error.message); }
      finally { if (button) button.disabled = false; }
    });
  });
  // If the report form is opened with ?id=..., load that report for editing.
  const reportForm = document.querySelector('form[data-demo="report"]');
  if (reportForm) {
    const editId = new URLSearchParams(location.search).get("id");
    if (editId) {
      const submitButton = document.getElementById("report-submit");
      if (submitButton) submitButton.textContent = "Update Report";
      const heading = reportForm.closest("section")?.querySelector("h2");
      if (heading) heading.textContent = "Edit Report";
      request({action:"report-get", id:editId}, "GET").then(({report}) => {
        reportForm.elements.namedItem("id").value = report.id;
        reportForm.elements.namedItem("title").value = report.title;
        reportForm.elements.namedItem("description").value = report.description;
        const mediaLabel = reportForm.querySelector('label[for="media"]');
        if (mediaLabel && report.attachment) {
          const note = document.createElement("small");
          note.textContent = "Current attachment: " + report.attachment + " (choose a new file only if you want to add one; existing attachment is retained).";
          mediaLabel.insertAdjacentElement("afterend", note);
        }
      }).catch(error => {
        message(reportForm, error.message);
        const submitButton = document.getElementById("report-submit");
        if (submitButton) submitButton.disabled = true;
      });
    }
  }
  // Load signed-in user's profile and welcome message.
  if (["dashboard.html","profile.html"].includes(currentPage)) {
    request({action:"me"}, "GET").then(({user}) => {
      const welcome = document.getElementById("welcome-message"); if (welcome) welcome.textContent = `Welcome, ${user.name}.`;
      const form = document.querySelector('form[data-demo="profile"]');
      if (form) Object.entries(user).forEach(([key,value]) => { const field=form.elements.namedItem(key); if(field) field.value=value; });
    }).catch(() => { location.href = "login.html"; });
  }
  // Fetch and render reports owned by the current user.
  const tbody = document.getElementById("reports-body");
  if (tbody) request({action:"reports"}, "GET").then(({reports}) => {
    tbody.replaceChildren();
    if (!reports.length) { const tr=document.createElement("tr"); const td=document.createElement("td"); td.colSpan=4; td.textContent="You have not submitted any reports."; tr.append(td); tbody.append(tr); return; }
    reports.forEach(report => {
      const tr=document.createElement("tr");
      [report.title,report.date,report.status].forEach(value => { const td=document.createElement("td");td.textContent=value;tr.append(td); });
      const actions=document.createElement("td");
      const edit=document.createElement("a");edit.className="btn small";edit.textContent="Edit";
      edit.href = `report.html?id=${encodeURIComponent(report.id)}`;
      const del=document.createElement("button");del.className="btn small danger";del.textContent="Delete";
      del.addEventListener("click",async()=>{if(!confirm("Delete this report permanently?"))return;try{await request({action:"report-delete",id:report.id});location.reload();}catch(e){alert(e.message);}});
      actions.append(edit," ",del);tr.append(actions);tbody.append(tr);
    });
  }).catch(error => { tbody.textContent=error.message; });
  // Logout links end the PHP session before returning to login.
  document.querySelectorAll('.sidebar a[href="login.html"]').forEach(link => link.addEventListener("click", async event => {
    event.preventDefault(); try { await request({action:"logout"}); } finally { location.href="login.html"; }
  }));
});
