/* ==========================================================
   Gelaí — casca das áreas logadas (menu, seção ativa, sair)
   ========================================================== */
(function () {
  "use strict";
  var G = window.GELAI;

  /* Mostra só a seção indicada pelo hash e marca o item do menu */
  G.iniciarSecoes = function (padrao) {
    function mostrar() {
      var alvo = (location.hash || "#" + padrao).replace("#", "");
      var achou = false;
      G.$$("[data-secao-conteudo]").forEach(function (s) {
        var ativa = s.getAttribute("data-secao-conteudo") === alvo;
        s.hidden = !ativa;
        if (ativa) achou = true;
      });
      if (!achou) mostrar.naoAchou = true;
      G.$$("[data-secao]").forEach(function (a) {
        if (a.getAttribute("data-secao") === alvo) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });
      if (!achou) location.hash = "#" + padrao;
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    window.addEventListener("hashchange", mostrar);
    mostrar();
  };

  /* Preenche o nome e liga o botão de sair */
  G.iniciarCasca = function (papelEsperado) {
    var sessao = G.exigirPapel(papelEsperado);
    if (!sessao) return null;
    var nome = G.$("#usuario-nome");
    if (nome) nome.textContent = sessao.nome;
    var primeiro = G.$("#primeiro-nome");
    if (primeiro) primeiro.textContent = sessao.nome.split(" ")[0];
    var sair = G.$("#btn-sair");
    if (sair) sair.addEventListener("click", G.sair);
    return sessao;
  };
})();
