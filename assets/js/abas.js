/* Abas acessíveis (setas do teclado) com transição suave do painel. */
(function () {
  var abas = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function ativar(aba, foco) {
    abas.forEach(function (b) {
      var ativo = b === aba;
      b.setAttribute("aria-selected", String(ativo));
      b.tabIndex = ativo ? 0 : -1;
      var painel = document.getElementById(b.getAttribute("aria-controls"));
      painel.hidden = !ativo;
      if (ativo) {
        painel.classList.remove("painel--entrando");
        void painel.offsetWidth;
        painel.classList.add("painel--entrando");
        painel.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-visivel"); });
      }
    });
    if (foco) aba.focus();
    if (window.GELAI) window.GELAI.registrarEvento("ver_persona", { persona: aba.id.replace("tab-", "") });
  }
  abas.forEach(function (b, i) {
    b.addEventListener("click", function () { ativar(b, true); });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      ativar(abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length], true);
    });
  });
})();
