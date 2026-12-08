document.addEventListener("DOMContentLoaded", () => {
  // ===== Hamburger menu (phone) =====
  const btn = document.querySelector(".menu-btn");
  const sb = document.querySelector(".sidebar");

  if (btn && sb) {
    btn.addEventListener("click", () => sb.classList.toggle("open"));
  }

  // ===== Form validation =====
  document.querySelectorAll("form[data-validate]").forEach((f) => {
    f.addEventListener("submit", (e) => {
      const err = f.querySelector(".error");
      let msg = "";

      // 1. Required fields
      f.querySelectorAll("[required]").forEach((i) => {
        if (!i.value.trim()) {
          msg = "Please fill in all required fields.";
        }
      });

      // 2. Email format
      const em = f.querySelector("input[type=email]");
      if (!msg && em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value)) {
        msg = "Enter a valid email address.";
      }

      // 3. Password length
      const pw = f.querySelector(
        "input[name=password], input[name=new_password]"
      );
      if (!msg && pw && pw.value.length < 8) {
        msg = "Password must be at least 8 characters.";
      }

      // 4. Confirm password match
      const rp = f.querySelector("input[name=confirm_password]");
      if (!msg && rp && pw && rp.value !== pw.value) {
        msg = "Passwords do not match.";
      }

      // 5. 6-digit authentication code
      const code = f.querySelector("input[name=code]");
      if (!msg && code && !/^\d{6}$/.test(code.value)) {
        msg = "Enter the 6-digit code.";
      }

      // Stop submit and show error if something is wrong
      if (msg) {
        e.preventDefault();
        err.textContent = msg;
      }
    });
  });
});