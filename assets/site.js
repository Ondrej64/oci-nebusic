// Doplní hodnoty z config.js do všech stránek (e-mail, provozovatel, doba uchování).
(function () {
  var cfg = window.OCI_CONFIG || {};
  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    var key = el.getAttribute("data-cfg");
    if (!cfg[key]) return;
    el.textContent = cfg[key];
    if (key === "email" && el.tagName === "A" && cfg.email.indexOf("@") > 0) {
      el.href = "mailto:" + cfg.email;
    }
  });
})();
