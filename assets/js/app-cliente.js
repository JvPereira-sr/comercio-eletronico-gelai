/* ==========================================================
   Gelaí — área do cliente
   Equipamentos, busca de técnicos, agendamento e confirmação.
   ========================================================== */
(function () {
  "use strict";
  var G = window.GELAI;
  var sessao = G.iniciarCasca("cliente");
  if (!sessao) return;
  G.iniciarSecoes("visao");

  var PROGRESSO = { "aguardando-pagamento": 0, "pago-retido": 10, "agendado": 25, "em-execucao": 55, "aguardando-validacao": 80, "concluido": 100, "repassado": 100 };
  var ATIVOS = ["agendado", "em-execucao", "aguardando-validacao", "pago-retido", "aguardando-pagamento"];
  var BTU = { "9000": "9.000", "12000": "12.000", "18000": "18.000", "24000": "24.000" };

  function dataISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function hojeISO() { return dataISO(new Date()); }
  function amanhaISO() {
    var d = new Date();
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0);
    return dataISO(d);
  }
  function servicoPorId(id) { return G.servicos.find(function (s) { return s.id === id; }); }
  function tecnicoPorId(id) { return G.tecnicosAtuais().find(function (t) { return t.id === id; }); }
  function statusHTML(st) {
    var s = G.statusPedido[st] || { rotulo: st, classe: "selo" };
    return '<span class="selo ' + s.classe + '">' + G.escapar(s.rotulo) + '</span>';
  }
  function meusPedidos() {
    return G.pedidos().filter(function (p) { return p.clienteId === sessao.id; })
      .sort(function (a, b) { return b.criadoEm.localeCompare(a.criadoEm); });
  }
  function salvarMeusPedidos(atualizados) {
    var todos = G.pedidos().filter(function (p) { return p.clienteId !== sessao.id; });
    G.salvarPedidos(todos.concat(atualizados));
  }

  /* ---------- Visão geral ---------- */
  function renderVisao() {
    var pedidos = meusPedidos();
    var ativos = pedidos.filter(function (p) { return ATIVOS.indexOf(p.status) !== -1; });
    var concluidos = pedidos.filter(function (p) { return p.status === "concluido" || p.status === "repassado"; });
    G.$("#kpi-ativos").textContent = ativos.length;
    G.$("#kpi-concluidos").textContent = concluidos.length;
    G.$("#kpi-equip").textContent = G.equipamentosDemo(sessao.id).length;

    var proximo = ativos.slice().sort(function (a, b) { return (a.data + a.horario).localeCompare(b.data + b.horario); })[0];
    var box = G.$("#proximo-servico");
    if (!proximo) {
      box.innerHTML = 'Nenhum agendamento ativo. <a href="#buscar">Encontrar um técnico</a>.';
      return;
    }
    var tec = tecnicoPorId(proximo.tecnicoId);
    var sv = servicoPorId(proximo.servicoId);
    box.innerHTML =
      '<p style="margin:0 0 .4rem"><strong>' + G.escapar(sv ? sv.nome : "Serviço") + '</strong> com ' + G.escapar(tec ? tec.nome : "técnico") + '</p>' +
      '<p style="margin:0 0 .75rem">' + G.data(proximo.data) + ' às ' + G.escapar(proximo.horario) + ' · ' + G.escapar(proximo.equipamento) + '</p>' +
      statusHTML(proximo.status) +
      '<div class="linha-progresso" style="margin-top:1rem" role="progressbar" aria-label="Andamento do serviço" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + (PROGRESSO[proximo.status] || 0) + '"><span style="width:' + (PROGRESSO[proximo.status] || 0) + '%"></span></div>';
  }

  /* ---------- Equipamentos ---------- */
  function renderEquip() {
    var lista = G.equipamentosDemo(sessao.id);
    var box = G.$("#lista-equip");
    if (!lista.length) {
      box.innerHTML = '<p class="muted">Nenhum aparelho cadastrado ainda.</p>';
    } else {
      box.innerHTML = lista.map(function (e) {
        return '<article class="card tecnico-card">' +
          '<h3 style="font-size:1.1rem;margin:0">' + G.escapar(e.nome) + '</h3>' +
          '<span class="muted">' + G.escapar(BTU[String(e.btu)] || e.btu) + ' BTU · ' + G.escapar(e.modelo) + '</span>' +
          '<div><button class="btn btn--contorno btn--pequeno" type="button" data-remover="' + G.escapar(e.id) + '">Remover</button></div>' +
          '</article>';
      }).join("");
    }
    G.$("#kpi-equip").textContent = lista.length;
  }

  G.$("#form-equip").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var nome = G.$("#equip-nome");
    var erro = G.$("#erro-equip-nome");
    if (nome.value.trim().length < 2) {
      erro.textContent = "Informe o nome do cômodo.";
      nome.closest(".campo").classList.add("campo--erro");
      return;
    }
    erro.textContent = "";
    nome.closest(".campo").classList.remove("campo--erro");
    var lista = G.equipamentosDemo(sessao.id);
    lista.push({
      id: "eq-" + Date.now().toString(36),
      nome: nome.value.trim(),
      btu: parseInt(G.$("#equip-btu").value, 10),
      modelo: G.$("#equip-modelo").value
    });
    G.salvarEquipamentos(sessao.id, lista);
    G.registrarEvento("cadastrar_equipamento", { btu: G.$("#equip-btu").value });
    nome.value = "";
    G.toast("Aparelho cadastrado.");
    renderEquip();
    renderVisao();
    renderAgendar();
  });

  G.$("#lista-equip").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-remover]");
    if (!b) return;
    var id = b.getAttribute("data-remover");
    G.salvarEquipamentos(sessao.id, G.equipamentosDemo(sessao.id).filter(function (e) { return e.id !== id; }));
    G.toast("Aparelho removido.");
    renderEquip();
    renderVisao();
    renderAgendar();
  });

  /* ---------- Busca de técnicos ---------- */
  function preencherServicos() {
    var sel = G.$("#f-servico");
    sel.innerHTML = G.servicos.filter(function (s) { return s.ativo; }).map(function (s) {
      return '<option value="' + s.id + '">' + G.escapar(s.nome) + ' · R$ ' + s.preco + '</option>';
    }).join("");
  }

  function tecnicosFiltrados() {
    var servico = G.$("#f-servico").value;
    var quando = G.$("#f-quando").value;
    var soVerificados = G.$("#f-verificado").checked;
    return G.tecnicosAtuais().filter(function (t) {
      if (servico && t.servicos.indexOf(servico) === -1) return false;
      if (soVerificados && !t.verificado) return false;
      if (quando === "cedo" && !t.cedo) return false;
      if (quando === "sabado" && !t.sabado) return false;
      return true;
    });
  }

  function renderTecnicos() {
    var lista = tecnicosFiltrados();
    G.$("#resultado-busca").textContent = lista.length
      ? lista.length + " técnico(s) encontrado(s) na região de Ribeirão Preto."
      : "Nenhum técnico com esses filtros. Tire um filtro para ver mais opções.";
    G.$("#lista-tecnicos").innerHTML = lista.map(function (t) {
      var selo = t.verificado
        ? '<span class="selo selo--verde">Documentos conferidos</span>'
        : '<span class="selo selo--cinza">Em análise</span>';
      return '<article class="card tecnico-card">' +
        '<div class="tecnico-card__topo"><span class="avatar" aria-hidden="true">' + G.escapar(t.iniciais) + '</span>' +
        '<div><h3 style="font-size:1.1rem;margin:0">' + G.escapar(t.nome) + '</h3>' +
        '<span class="muted" style="font-size:.92rem">' + G.escapar(t.bairro) + ' · ' + t.anosExperiencia + ' anos</span></div></div>' +
        '<div>' + (t.avaliacoes ? '<span class="nota" aria-label="Nota ' + t.nota + ' de 5">★ ' + t.nota.toFixed(1).replace(".", ",") + '</span> <span class="muted">(' + t.avaliacoes + ' avaliações)</span>' : '<span class="muted">Novo na plataforma</span>') + '</div>' +
        '<div style="display:flex;gap:.4rem;flex-wrap:wrap">' + selo + (t.cedo ? '<span class="selo">Cedo</span>' : '') + (t.sabado ? '<span class="selo">Sábado</span>' : '') + '</div>' +
        '<p class="muted" style="font-size:.95rem;margin:0">' + G.escapar(t.biografia) + '</p>' +
        '<button class="btn btn--primario btn--pequeno" type="button" data-agendar-com="' + G.escapar(t.id) + '">Agendar com ' + G.escapar(t.nome.split(" ")[0]) + '</button>' +
        '</article>';
    }).join("");
  }

  ["#f-servico", "#f-quando", "#f-verificado"].forEach(function (sel) {
    G.$(sel).addEventListener("change", renderTecnicos);
  });

  G.$("#lista-tecnicos").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-agendar-com]");
    if (!b) return;
    abrirAgendar({ tecnicoId: b.getAttribute("data-agendar-com") });
  });

  /* ---------- Agendamento ---------- */
  function renderAgendar(preset) {
    var equip = G.equipamentosDemo(sessao.id);
    var selEquip = G.$("#ag-equip");
    selEquip.innerHTML = equip.length
      ? equip.map(function (e) { return '<option value="' + G.escapar(e.id) + '">' + G.escapar(e.nome) + ' · ' + (BTU[String(e.btu)] || e.btu) + ' BTU</option>'; }).join("")
      : '<option value="">Cadastre um aparelho antes de agendar</option>';

    var selServ = G.$("#ag-servico");
    selServ.innerHTML = G.servicos.filter(function (s) { return s.ativo; }).map(function (s) {
      return '<option value="' + s.id + '">' + G.escapar(s.nome) + ' · R$ ' + s.preco + '</option>';
    }).join("");
    if (preset && preset.servicoId) selServ.value = preset.servicoId;

    var selTec = G.$("#ag-tecnico");
    var tecnicos = G.tecnicosAtuais().filter(function (t) { return t.verificado && t.servicos.indexOf(selServ.value) !== -1; });
    selTec.innerHTML = tecnicos.map(function (t) {
      return '<option value="' + G.escapar(t.id) + '">' + G.escapar(t.nome) + ' · ' + (t.avaliacoes ? '★ ' + t.nota.toFixed(1).replace(".", ",") : 'novo') + '</option>';
    }).join("");
    if (preset && preset.tecnicoId) selTec.value = preset.tecnicoId;

    G.$("#ag-data").min = hojeISO();
    if (!G.$("#ag-data").value || G.$("#ag-data").value < hojeISO()) G.$("#ag-data").value = amanhaISO();
    renderHorarios();
  }

  function renderHorarios() {
    var tecId = G.$("#ag-tecnico").value;
    var tec = tecnicoPorId(tecId);
    var data = G.$("#ag-data").value;
    var box = G.$("#ag-horarios");
    var escolhido = box.querySelector('[aria-pressed="true"]');
    var horarioAnterior = escolhido ? escolhido.getAttribute("data-horario") : null;
    var pedidos = G.pedidos().filter(function (p) { return p.tecnicoId === tecId && p.data === data && ATIVOS.indexOf(p.status) !== -1; });
    var diaSemana = data ? new Date(data + "T12:00:00").getDay() : 1;
    var agora = new Date();
    var ehHoje = data === hojeISO();
    var dataPassada = data && data < hojeISO();

    var html = "";
    for (var h = 8; h <= 17; h++) {
      var hora = String(h).padStart(2, "0") + ":00";
      var ocupado = pedidos.some(function (p) { return p.horario === hora; });
      var naoAtendeCedo = tec && !tec.cedo && h < 9;
      var naoAtendeSabado = diaSemana === 6 && tec && !tec.sabado;
      var domingo = diaSemana === 0;
      var jaPassou = ehHoje && h <= agora.getHours();
      var indisponivel = ocupado || naoAtendeCedo || naoAtendeSabado || domingo || jaPassou || dataPassada;
      var pressed = hora === horarioAnterior && !indisponivel ? "true" : "false";
      html += '<button type="button" class="horario" data-horario="' + hora + '" aria-pressed="' + pressed + '"' +
        (indisponivel ? ' disabled aria-label="' + hora + ', indisponível"' : ' aria-label="' + hora + ', disponível"') + '>' + hora + '</button>';
    }
    box.innerHTML = html;
    G.$("#erro-ag-horario").textContent = "";
    G.$("#erro-ag-data").textContent = dataPassada ? "Escolha uma data a partir de hoje."
      : (data && diaSemana === 0) ? "Não há atendimento aos domingos." : "";
    if (ehHoje) G.$("#erro-ag-data").textContent = "";
    atualizarResumo();
  }

  function atualizarResumo() {
    var sv = servicoPorId(G.$("#ag-servico").value);
    var valor = sv ? sv.preco : 0;
    var taxa = G.taxa(valor);
    var repasse = G.repasse(valor);
    var pct = Math.round(G.taxaAtual() * 100);
    G.$("#resumo-agendamento").innerHTML =
      '<strong>Você paga: ' + G.brl(valor) + '</strong>. O valor fica retido até a conclusão. ' +
      'A plataforma desconta a taxa de ' + pct + '% (' + G.brl(taxa) + ') e repassa ' + G.brl(repasse) + ' ao técnico em até 24 h após a sua confirmação.';
  }

  function abrirAgendar(preset) {
    if (!G.equipamentosDemo(sessao.id).length) {
      G.toast("Cadastre um aparelho antes de agendar.");
      location.hash = "#equipamentos";
      return;
    }
    renderAgendar(preset);
    G.$("#erro-ag-data").textContent = "";
    G.abrirModal("modal-agendar");
    G.registrarEvento("iniciar_agendamento", {});
  }

  G.$("[data-abrir='agendar']").addEventListener("click", function () { abrirAgendar({}); });
  G.$("#ag-servico").addEventListener("change", function () { renderAgendar({ servicoId: G.$("#ag-servico").value }); });
  G.$("#ag-tecnico").addEventListener("change", renderHorarios);
  G.$("#ag-data").addEventListener("change", renderHorarios);

  G.$("#ag-horarios").addEventListener("click", function (ev) {
    var b = ev.target.closest(".horario");
    if (!b || b.disabled) return;
    G.$$(".horario", G.$("#ag-horarios")).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
    b.setAttribute("aria-pressed", "true");
    G.$("#erro-ag-horario").textContent = "";
  });

  G.$("#form-agendar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var equip = G.equipamentosDemo(sessao.id).find(function (e) { return e.id === G.$("#ag-equip").value; });
    var sv = servicoPorId(G.$("#ag-servico").value);
    var tec = tecnicoPorId(G.$("#ag-tecnico").value);
    var data = G.$("#ag-data").value;
    var horario = G.$("#ag-horarios [aria-pressed='true']");
    var pagamento = G.$("input[name='pagamento']:checked").value;
    var ok = true;

    if (!equip) { G.toast("Escolha um aparelho."); ok = false; }
    if (!tec || !sv) { G.toast("Escolha serviço e técnico."); ok = false; }
    if (!data || data < hojeISO() || new Date(data + "T12:00:00").getDay() === 0) { G.$("#erro-ag-data").textContent = "Escolha um dia a partir de hoje, de segunda a sábado."; ok = false; }
    if (!horario) { G.$("#erro-ag-horario").textContent = "Escolha um horário disponível."; ok = false; }
    if (!ok) return;

    var numero = G.pedidos().reduce(function (m, p) {
      var n = parseInt(String(p.id).replace(/\D/g, ""), 10) || 0;
      return Math.max(m, n);
    }, 1000) + 1;
    var novo = {
      id: "GEL-" + numero,
      clienteId: sessao.id,
      tecnicoId: tec.id,
      servicoId: sv.id,
      equipamento: equip.nome + " · " + (BTU[String(equip.btu)] || equip.btu) + " BTU",
      data: data,
      horario: horario.getAttribute("data-horario"),
      status: "agendado",
      pagamento: pagamento,
      valor: sv.preco,
      criadoEm: new Date().toISOString(),
      avaliacao: null
    };
    G.salvarPedidos(G.pedidos().concat([novo]));
    G.registrarEvento("agendamento_criado", { servico: sv.id, valor: sv.preco, pagamento: pagamento });
    G.fecharModal("modal-agendar");
    G.toast("Pedido " + novo.id + " criado. Valor retido na plataforma.");
    renderPedidos();
    renderVisao();
    location.hash = "#pedidos";
  });

  /* ---------- Pedidos e confirmação ---------- */
  function renderPedidos() {
    var pedidos = meusPedidos();
    var corpo = G.$("#tabela-pedidos");
    if (!pedidos.length) {
      corpo.innerHTML = '<tr><td colspan="7" class="muted">Nenhum pedido ainda.</td></tr>';
      return;
    }
    corpo.innerHTML = pedidos.map(function (p) {
      var sv = servicoPorId(p.servicoId);
      var tec = tecnicoPorId(p.tecnicoId);
      var acao = "";
      if (p.status === "aguardando-validacao") {
        acao = '<button class="btn btn--ambar btn--pequeno" type="button" data-confirmar="' + G.escapar(p.id) + '">Confirmar e avaliar</button>';
      } else if (p.status === "concluido" && p.avaliacao) {
        acao = '<span class="nota">★ ' + p.avaliacao.nota + '</span>';
      } else if (p.status === "repassado") {
        acao = '<span class="muted">Repassado</span>';
      } else {
        acao = '<span class="muted">Aguardando visita</span>';
      }
      return '<tr>' +
        '<th scope="row">' + G.escapar(p.id) + '</th>' +
        '<td>' + G.escapar(sv ? sv.nome : "") + '</td>' +
        '<td>' + G.escapar(tec ? tec.nome : "") + '</td>' +
        '<td>' + G.data(p.data) + ' ' + G.escapar(p.horario) + '</td>' +
        '<td>' + G.brl(p.valor) + '</td>' +
        '<td>' + statusHTML(p.status) + '</td>' +
        '<td>' + acao + '</td>' +
        '</tr>';
    }).join("");
  }

  G.$("#tabela-pedidos").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-confirmar]");
    if (!b) return;
    var id = b.getAttribute("data-confirmar");
    var pedido = G.pedidos().find(function (p) { return p.id === id; });
    if (!pedido) return;
    G.$("#avaliar-pedido").textContent = "Pedido " + pedido.id + " · " + (servicoPorId(pedido.servicoId) || {}).nome;
    G.$("#form-avaliar").dataset.pedido = id;
    G.abrirModal("modal-avaliar");
  });

  G.$("#form-avaliar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var id = this.dataset.pedido;
    var nota = parseInt(this.querySelector("input[name='nota']:checked").value, 10);
    var texto = G.$("#av-texto").value.trim();
    var todos = G.pedidos().map(function (p) {
      if (p.id !== id) return p;
      return Object.assign({}, p, { status: "concluido", avaliacao: { nota: nota, texto: texto } });
    });
    G.salvarPedidos(todos);
    G.registrarEvento("servico_confirmado", { nota: nota });
    G.fecharModal("modal-avaliar");
    G.$("#av-texto").value = "";
    G.toast("Obrigado. O repasse ao técnico acontece em até 24 h.");
    renderPedidos();
    renderVisao();
  });

  /* ---------- Inicialização ---------- */
  G.equipamentosDemo(sessao.id);
  preencherServicos();
  renderVisao();
  renderEquip();
  renderTecnicos();
  renderPedidos();
})();
