/* ==========================================================
   Gelaí — script compartilhado
   Menu, animações leves, analytics (placeholder), sessão de teste,
   persistência local e utilitários.
   ========================================================== */

(function () {
  "use strict";

  var G = (window.GELAI = window.GELAI || {});

  /* ---------- Utilitários ---------- */
  G.$ = function (sel, raiz) { return (raiz || document).querySelector(sel); };
  G.$$ = function (sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); };

  G.brl = function (valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  G.data = function (iso) {
    var partes = iso.split("-");
    return partes[2] + "/" + partes[1] + "/" + partes[0];
  };

  G.escapar = function (texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  };

  G.toast = function (mensagem) {
    var el = G.$(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = mensagem;
    el.classList.add("is-visible");
    clearTimeout(G._toastTimer);
    G._toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 3200);
  };

  /* ---------- Analytics (GA4) ----------
     Substitua o ID abaixo pelo "Measurement ID" do Google Analytics quando tiver.
     Enquanto for o placeholder, nada é enviado ao Google; os eventos ficam
     em localStorage para o painel administrativo mostrar o funil. */
  G.GA_MEASUREMENT_ID = "G-XXXXXXXXXX";

  G.iniciarAnalytics = function () {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (G.GA_MEASUREMENT_ID.indexOf("XXXX") === -1) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + G.GA_MEASUREMENT_ID;
      document.head.appendChild(s);
      window.gtag("js", new Date());
      window.gtag("config", G.GA_MEASUREMENT_ID);
    }
  };

  G.registrarEvento = function (nome, params) {
    var registro = { evento: nome, pagina: location.pathname, em: new Date().toISOString(), params: params || {} };
    try {
      var lista = JSON.parse(localStorage.getItem("gelai:eventos") || "[]");
      lista.push(registro);
      localStorage.setItem("gelai:eventos", JSON.stringify(lista.slice(-300)));
    } catch (e) { /* armazenamento indisponível: segue sem registrar */ }
    if (window.gtag) window.gtag("event", nome, params || {});
  };

  G.eventos = function () {
    try { return JSON.parse(localStorage.getItem("gelai:eventos") || "[]"); } catch (e) { return []; }
  };

  /* Captura UTM uma vez por sessão (usado na campanha de SEM) */
  G.capturarUTM = function () {
    var params = new URLSearchParams(location.search);
    var utm = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) {
      if (params.get(k)) utm[k] = params.get(k);
    });
    if (Object.keys(utm).length) sessionStorage.setItem("gelai:utm", JSON.stringify(utm));
    try { return JSON.parse(sessionStorage.getItem("gelai:utm") || "{}"); } catch (e) { return {}; }
  };

  /* ---------- Sessão de teste ---------- */
  G.sessao = function () {
    try { return JSON.parse(localStorage.getItem("gelai:sessao") || "null"); } catch (e) { return null; }
  };

  G.login = function (email, senha) {
    var extras = [];
    try { extras = JSON.parse(localStorage.getItem("gelai:contas-extras") || "[]"); } catch (e) { extras = []; }
    var conta = G.contas.concat(extras).find(function (c) {
      return c.email === email.trim().toLowerCase() && c.senha === senha;
    });
    if (!conta) return null;
    var sessao = { id: conta.id, papel: conta.papel, nome: conta.nome, email: conta.email, em: new Date().toISOString() };
    localStorage.setItem("gelai:sessao", JSON.stringify(sessao));
    G.registrarEvento("login", { papel: conta.papel });
    return sessao;
  };

  G.sair = function () {
    localStorage.removeItem("gelai:sessao");
    location.href = G.caminhoRaiz() + "login.html";
  };

  G.caminhoRaiz = function () {
    return location.pathname.indexOf("/app/") !== -1 ? "../" : "";
  };

  /* Protege áreas logadas: sem sessão ou com papel errado, volta para o login */
  G.exigirPapel = function (papel) {
    var s = G.sessao();
    if (!s || s.papel !== papel) {
      location.replace(G.caminhoRaiz() + "login.html?destino=" + encodeURIComponent(location.pathname));
      return null;
    }
    return s;
  };

  /* ---------- Persistência de pedidos e equipamentos ---------- */
  G.pedidos = function () {
    var salvo = localStorage.getItem("gelai:pedidos");
    if (!salvo) {
      localStorage.setItem("gelai:pedidos", JSON.stringify(G.pedidosIniciais));
      return JSON.parse(JSON.stringify(G.pedidosIniciais));
    }
    return JSON.parse(salvo);
  };
  G.salvarPedidos = function (lista) { localStorage.setItem("gelai:pedidos", JSON.stringify(lista)); };

  G.equipamentos = function (clienteId) {
    try { return JSON.parse(localStorage.getItem("gelai:equip:" + clienteId) || "[]"); } catch (e) { return []; }
  };
  G.salvarEquipamentos = function (clienteId, lista) {
    localStorage.setItem("gelai:equip:" + clienteId, JSON.stringify(lista));
  };

  /* Taxa configurável pelo admin, limitada a 20%–30% */
  G.taxaAtual = function () {
    var salva = parseFloat(localStorage.getItem("gelai:taxa"));
    if (isNaN(salva)) return G.TAXA_PLATAFORMA;
    return Math.min(0.30, Math.max(0.20, salva));
  };
  G.salvarTaxa = function (fracao) {
    localStorage.setItem("gelai:taxa", String(Math.min(0.30, Math.max(0.20, fracao))));
  };
  G.taxa = function (valor) { return Math.round(valor * G.taxaAtual() * 100) / 100; };
  G.repasse = function (valor) { return Math.round((valor - G.taxa(valor)) * 100) / 100; };

  /* Técnicos: lista padrão com alterações do admin (ex.: aprovação de documentos) */
  G.tecnicosAtuais = function () {
    var salvo = localStorage.getItem("gelai:tecnicos");
    if (salvo) { try { return JSON.parse(salvo); } catch (e) { /* cai no padrão */ } }
    return JSON.parse(JSON.stringify(G.tecnicos));
  };
  G.salvarTecnicos = function (lista) { localStorage.setItem("gelai:tecnicos", JSON.stringify(lista)); };

  /* Equipamentos de demonstração para a cliente de teste */
  G.equipamentosDemo = function (clienteId) {
    var lista = G.equipamentos(clienteId);
    if (!lista.length && clienteId === "cli-01") {
      lista = [
        { id: "eq-1", nome: "Sala", btu: 12000, modelo: "Split inverter" },
        { id: "eq-2", nome: "Quarto do Gabriel", btu: 9000, modelo: "Split inverter" },
        { id: "eq-3", nome: "Quarto da Laura", btu: 9000, modelo: "Split convencional" }
      ];
      G.salvarEquipamentos(clienteId, lista);
    }
    return lista;
  };

  /* Reinicia dados locais do protótipo */
  G.restaurarDemo = function () {
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf("gelai:") === 0) localStorage.removeItem(k);
    });
    Object.keys(sessionStorage).forEach(function (k) {
      if (k.indexOf("gelai:") === 0) sessionStorage.removeItem(k);
    });
  };

  /* ---------- Menu mobile ---------- */
  /* ---------- Movimento ---------- */
  function iniciarReveal() {
    var alvos = G.$$(".reveal, .linha-tempo, [data-contar]");
    if (!("IntersectionObserver" in window)) {
      alvos.forEach(function (el) { el.classList.add("is-visivel"); });
      return;
    }
    document.documentElement.classList.add("anim");
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-visivel");
        if (e.target.hasAttribute("data-contar")) contar(e.target);
        obs.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    alvos.forEach(function (el) { obs.observe(el); });
  }
  function contar(el) {
    var fim = parseFloat(el.getAttribute("data-contar"));
    var pre = el.getAttribute("data-prefixo") || "", suf = el.getAttribute("data-sufixo") || "";
    var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduz) { el.textContent = pre + fim + suf; return; }
    var t0 = null, dur = 900;
    function passo(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(fim * e) + suf;
      if (p < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }
  function iniciarProgresso() {
    var barra = G.$(".progresso-leitura");
    if (!barra) return;
    function atualizar() {
      var h = document.documentElement.scrollHeight - innerHeight;
      barra.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")";
    }
    addEventListener("scroll", atualizar, { passive: true });
    atualizar();
  }

  function iniciarMenu() {
    var botao = G.$(".nav__toggle");
    var nav = G.$(".nav");
    if (!botao || !nav) return;
    botao.addEventListener("click", function () {
      var aberto = nav.classList.toggle("is-open");
      botao.setAttribute("aria-expanded", String(aberto));
    });
  }

  /* ---------- Sub-navegação com destaque da seção visível ---------- */
  function iniciarSubnav() {
    var links = G.$$(".subnav a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var alvos = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); }).filter(Boolean);
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle("is-atual", a.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-140px 0px -60% 0px" });
    alvos.forEach(function (el) { obs.observe(el); });
  }

  /* ---------- Modal ---------- */
  G.abrirModal = function (id) {
    var m = document.getElementById(id);
    if (!m) return;
    m.classList.add("is-open");
    var primeiro = m.querySelector("input, select, textarea, button");
    if (primeiro) primeiro.focus();
  };
  G.fecharModal = function (id) {
    var m = document.getElementById(id);
    if (m) m.classList.remove("is-open");
  };

  function iniciarModais() {
    G.$$("[data-fechar-modal]").forEach(function (b) {
      b.addEventListener("click", function () { G.fecharModal(b.getAttribute("data-fechar-modal")); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") G.$$(".modal-fundo.is-open").forEach(function (m) { m.classList.remove("is-open"); });
    });
  }

  /* ---------- Ano no rodapé ---------- */
  function iniciarAno() {
    G.$$("[data-ano]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Rastreio de cliques em CTAs (funil) ---------- */
  function iniciarRastreioCTA() {
    G.$$("[data-evento]").forEach(function (el) {
      el.addEventListener("click", function () {
        G.registrarEvento(el.getAttribute("data-evento"), { destino: el.getAttribute("href") || "" });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    G.iniciarAnalytics();
    G.capturarUTM();
    iniciarMenu();
    iniciarReveal();
    iniciarProgresso();
    iniciarSubnav();
    iniciarModais();
    iniciarAno();
    iniciarRastreioCTA();
    G.registrarEvento("page_view", { titulo: document.title });
  });

  /* Dados globais usados pelas telas (definidos em data.js) */
  G.contas = G.contas || [];
  G.pedidosIniciais = G.pedidosIniciais || [];
  G.TAXA_PLATAFORMA = G.TAXA_PLATAFORMA || 0.25;
  G.PRAZO_REPASSE_HORAS = G.PRAZO_REPASSE_HORAS || 24;
})();
