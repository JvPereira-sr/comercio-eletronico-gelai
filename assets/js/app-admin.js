/* ==========================================================
   Gelaí — painel administrativo / dev
   Métricas, funil, aprovação de técnicos, repasses, taxa e logs.
   ========================================================== */
(function () {
  "use strict";
  var G = window.GELAI;
  var sessao = G.iniciarCasca("admin");
  if (!sessao) return;
  G.iniciarSecoes("visao");

  var STATUS_ORDEM = ["aguardando-pagamento", "pago-retido", "agendado", "em-execucao", "aguardando-validacao", "concluido", "repassado"];

  function nomeTecnico(id) {
    var t = G.tecnicosAtuais().find(function (x) { return x.id === id; });
    return t ? t.nome : id;
  }
  function statusHTML(st) {
    var s = G.statusPedido[st] || { rotulo: st, classe: "selo" };
    return '<span class="selo ' + s.classe + '">' + G.escapar(s.rotulo) + '</span>';
  }
  function contarEvento(lista, nome) {
    return lista.filter(function (e) { return e.evento === nome; }).length;
  }

  /* ---------- Métricas ---------- */
  function renderMetricas() {
    var pedidos = G.pedidos();
    var volume = pedidos.reduce(function (s, p) { return s + p.valor; }, 0);
    var taxa = pedidos.filter(function (p) { return p.status === "concluido" || p.status === "repassado"; })
      .reduce(function (s, p) { return s + G.taxa(p.valor); }, 0);
    var pendentes = G.tecnicosAtuais().filter(function (t) { return !t.verificado; }).length;
    var leads = [];
    try { leads = JSON.parse(localStorage.getItem("gelai:leads") || "[]"); } catch (e) { leads = []; }

    G.$("#kpi-pedidos").textContent = pedidos.length;
    G.$("#kpi-volume").textContent = G.brl(volume);
    G.$("#kpi-taxa").textContent = G.brl(taxa);
    G.$("#kpi-pendentes").textContent = pendentes;
    G.$("#kpi-leads").textContent = leads.length;

    var contagem = {};
    STATUS_ORDEM.forEach(function (s) { contagem[s] = 0; });
    pedidos.forEach(function (p) { contagem[p.status] = (contagem[p.status] || 0) + 1; });
    G.$("#status-pedidos").innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.5rem">' +
      STATUS_ORDEM.map(function (s) {
        return '<span>' + statusHTML(s) + ' <strong style="color:var(--tinta)">' + contagem[s] + '</strong></span>';
      }).join("") + '</div>';
  }

  /* ---------- Funil e campanhas ---------- */
  function renderFunil() {
    var ev = G.eventos();
    var cliques = ev.filter(function (e) { return e.evento.indexOf("clique_") === 0; }).length;
    var grupos = [
      { titulo: "Aquisição", etapas: [
        { rotulo: "Visitas ao site", evento: "page_view", total: contarEvento(ev, "page_view") },
        { rotulo: "Cliques em chamadas para ação", evento: "clique_*", total: cliques },
        { rotulo: "Leads captados", evento: "lead_criado", total: contarEvento(ev, "lead_criado") }
      ]},
      { titulo: "Ativação", etapas: [
        { rotulo: "Logins de teste", evento: "login", total: contarEvento(ev, "login") },
        { rotulo: "Agendamentos iniciados", evento: "iniciar_agendamento", total: contarEvento(ev, "iniciar_agendamento") }
      ]},
      { titulo: "Conversão", etapas: [
        { rotulo: "Agendamentos pagos", evento: "agendamento_criado", total: contarEvento(ev, "agendamento_criado") },
        { rotulo: "Serviços confirmados", evento: "servico_confirmado", total: contarEvento(ev, "servico_confirmado") }
      ]}
    ];
    var linhas = "";
    grupos.forEach(function (g) {
      linhas += '<tr><th colspan="4" style="background:var(--gelo);color:var(--petroleo-escuro)">' + G.escapar(g.titulo) + '</th></tr>';
      g.etapas.forEach(function (e, i) {
        var anterior = i === 0 ? null : g.etapas[i - 1].total;
        var conv = anterior === null ? "—" : (anterior === 0 ? "sem base" : (e.total > anterior ? '<span title="A mesma pessoa pode repetir a ação; a taxa só vale dentro de uma etapa completa">Acima de 100%</span>' : Math.round((e.total / anterior) * 100) + "%"));
        linhas += '<tr><th scope="row">' + G.escapar(e.rotulo) + '</th><td><code>' + G.escapar(e.evento) + '</code></td><td>' + e.total + '</td><td>' + conv + '</td></tr>';
      });
    });
    G.$("#tabela-funil").innerHTML = linhas;

    var leads = [];
    try { leads = JSON.parse(localStorage.getItem("gelai:leads") || "[]"); } catch (e) { leads = []; }
    var grupos = {};
    leads.forEach(function (l) {
      var camp = (l.utm && l.utm.utm_campaign) || "(sem campanha)";
      var fonte = (l.utm && l.utm.utm_source) || "(direto)";
      var chave = camp + "||" + fonte;
      grupos[chave] = (grupos[chave] || 0) + 1;
    });
    var linhas = Object.keys(grupos);
    G.$("#tabela-utm").innerHTML = linhas.length
      ? linhas.map(function (k) {
          var partes = k.split("||");
          return '<tr><th scope="row">' + G.escapar(partes[0]) + '</th><td>' + G.escapar(partes[1]) + '</td><td>' + grupos[k] + '</td></tr>';
        }).join("")
      : '<tr><td colspan="3" class="muted">Nenhum lead ainda. Teste o formulário em Sobre o trabalho (capítulo de marketing) ou pela página de campanha com parâmetros UTM.</td></tr>';
  }

  /* ---------- Técnicos ---------- */
  function renderTecnicos() {
    var lista = G.tecnicosAtuais();
    G.$("#tabela-tecnicos").innerHTML = lista.map(function (t) {
      var docs = t.verificado
        ? '<span class="selo selo--verde">Conferidos</span>'
        : '<span class="selo selo--ambar">Em análise</span>';
      var acao = t.verificado
        ? '<button class="btn btn--contorno btn--pequeno" type="button" data-alternar="' + G.escapar(t.id) + '">Revogar</button>'
        : '<button class="btn btn--primario btn--pequeno" type="button" data-alternar="' + G.escapar(t.id) + '">Aprovar documentos</button>';
      return '<tr><th scope="row">' + G.escapar(t.nome) + '</th><td>' + G.escapar(t.bairro) + '</td><td>' + G.escapar(t.tipo) + '</td><td class="nota">' + (t.avaliacoes ? '★ ' + t.nota.toFixed(1).replace(".", ",") : 'Novo') + '</td><td>' + docs + '</td><td>' + acao + '</td></tr>';
    }).join("");
  }

  G.$("#tabela-tecnicos").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-alternar]");
    if (!b) return;
    var id = b.getAttribute("data-alternar");
    var lista = G.tecnicosAtuais().map(function (t) {
      return t.id === id ? Object.assign({}, t, { verificado: !t.verificado }) : t;
    });
    G.salvarTecnicos(lista);
    var alvo = lista.find(function (t) { return t.id === id; });
    G.registrarEvento("documentos_tecnico", { tecnico: id, verificado: alvo.verificado });
    G.toast(alvo.verificado ? "Documentos aprovados. Técnico visível na busca." : "Aprovação revogada. Técnico oculto da busca.");
    renderTecnicos();
    renderMetricas();
    renderFunil();
  });

  /* ---------- Pedidos e repasses ---------- */
  function renderPedidos() {
    var pedidos = G.pedidos().slice().sort(function (a, b) { return b.criadoEm.localeCompare(a.criadoEm); });
    G.$("#tabela-pedidos").innerHTML = pedidos.map(function (p) {
      var repasse = G.repasse(p.valor);
      var acao = p.status === "concluido"
        ? '<button class="btn btn--primario btn--pequeno" type="button" data-repassar="' + G.escapar(p.id) + '">Liberar repasse</button>'
        : '<span class="muted">—</span>';
      return '<tr><th scope="row">' + G.escapar(p.id) + '</th><td>' + G.escapar(nomeTecnico(p.tecnicoId)) + '</td><td>' + G.brl(p.valor) + '</td><td>' + G.brl(G.taxa(p.valor)) + '</td><td>' + G.brl(repasse) + '</td><td>' + statusHTML(p.status) + '</td><td>' + acao + '</td></tr>';
    }).join("");
  }

  G.$("#tabela-pedidos").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-repassar]");
    if (!b) return;
    var id = b.getAttribute("data-repassar");
    G.salvarPedidos(G.pedidos().map(function (p) { return p.id === id ? Object.assign({}, p, { status: "repassado" }) : p; }));
    G.registrarEvento("repasse_liberado", { pedido: id });
    G.toast("Repasse liberado para o técnico.");
    renderPedidos();
    renderMetricas();
  });

  /* ---------- Configuração ---------- */
  function iniciarConfig() {
    var faixa = G.$("#taxa-admin");
    var saida = G.$("#taxa-admin-saida");
    faixa.value = Math.round(G.taxaAtual() * 100);
    saida.textContent = faixa.value + "%";
    faixa.addEventListener("input", function () { saida.textContent = faixa.value + "%"; });
    G.$("#form-taxa").addEventListener("submit", function (ev) {
      ev.preventDefault();
      G.salvarTaxa(parseInt(faixa.value, 10) / 100);
      G.registrarEvento("taxa_alterada", { taxa: faixa.value });
      G.toast("Taxa salva em " + faixa.value + "%. Valores de repasse foram recalculados.");
      renderPedidos();
      renderMetricas();
    });
    G.$("#btn-restaurar").addEventListener("click", function () {
      G.restaurarDemo();
      G.toast("Dados restaurados. Recarregando…");
      setTimeout(function () { location.reload(); }, 600);
    });
  }

  /* ---------- Logs ---------- */
  function renderLogs() {
    var lista = G.eventos().slice(-40).reverse();
    G.$("#tabela-logs").innerHTML = lista.length
      ? lista.map(function (e) {
          var hora = new Date(e.em);
          var texto = hora.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
          return '<tr><td>' + G.escapar(texto) + '</td><td><code>' + G.escapar(e.evento) + '</code></td><td>' + G.escapar(e.pagina) + '</td><td><code style="white-space:normal">' + G.escapar(JSON.stringify(e.params)) + '</code></td></tr>';
        }).join("")
      : '<tr><td colspan="4" class="muted">Nenhum evento ainda.</td></tr>';
  }

  /* ---------- Inicialização ---------- */
  renderMetricas();
  renderFunil();
  renderTecnicos();
  renderPedidos();
  renderLogs();
  iniciarConfig();

  /* Atualiza os logs e o funil ao trocar de seção */
  window.addEventListener("hashchange", function () {
    renderFunil();
    renderLogs();
    renderMetricas();
  });
})();
