/* ==========================================================
   Gelaí — área do técnico
   Agenda, início do serviço, fotos antes/depois, repasses e perfil.
   ========================================================== */
(function () {
  "use strict";
  var G = window.GELAI;
  var sessao = G.iniciarCasca("tecnico");
  if (!sessao) return;
  G.iniciarSecoes("visao");

  var ATIVOS = ["agendado", "em-execucao", "aguardando-validacao"];
  var fotosSelecionadas = { antes: [], depois: [] };
  var previews = [];

  function meuTecnico() {
    return G.tecnicosAtuais().find(function (t) { return t.id === sessao.id; }) || G.tecnicos[0];
  }
  function minhasOrdens() {
    return G.pedidos().filter(function (p) { return p.tecnicoId === sessao.id; })
      .sort(function (a, b) { return (a.data + a.horario).localeCompare(b.data + b.horario); });
  }
  function servico(id) { return G.servicos.find(function (s) { return s.id === id; }); }
  function clienteNome(id) {
    var c = G.contas.find(function (x) { return x.id === id; });
    return c ? c.nome : "Cliente";
  }
  function statusHTML(st) {
    var s = G.statusPedido[st] || { rotulo: st, classe: "selo" };
    return '<span class="selo ' + s.classe + '">' + G.escapar(s.rotulo) + '</span>';
  }
  function salvarPedido(id, mudanca) {
    G.salvarPedidos(G.pedidos().map(function (p) { return p.id === id ? Object.assign({}, p, mudanca) : p; }));
  }

  /* ---------- Visão geral ---------- */
  function renderVisao() {
    var ordens = minhasOrdens();
    var ativas = ordens.filter(function (p) { return ATIVOS.indexOf(p.status) !== -1; });
    var pendentes = ordens.filter(function (p) { return p.status === "concluido"; });
    var aReceber = pendentes.reduce(function (soma, p) { return soma + G.repasse(p.valor); }, 0);
    var t = meuTecnico();

    G.$("#kpi-agenda").textContent = ativas.length;
    G.$("#kpi-receber").textContent = G.brl(aReceber);
    G.$("#kpi-nota").textContent = t.avaliacoes ? t.nota.toFixed(1).replace(".", ",") : "Sem notas";

    var proximo = ativas[0];
    G.$("#proximo-tec").innerHTML = proximo
      ? '<p style="margin:0 0 .3rem"><strong>' + G.escapar(clienteNome(proximo.clienteId)) + '</strong> · ' + G.data(proximo.data) + ' às ' + G.escapar(proximo.horario) + '</p>' +
        '<p class="muted" style="margin:0 0 .75rem">' + G.escapar(proximo.equipamento) + ' · ' + G.escapar((servico(proximo.servicoId) || {}).nome || "") + '</p>' + statusHTML(proximo.status)
      : 'Nenhum serviço agendado no momento.';
  }

  /* ---------- Agenda ---------- */
  function renderAgenda() {
    var ordens = minhasOrdens();
    var corpo = G.$("#tabela-agenda");
    if (!ordens.length) {
      corpo.innerHTML = '<tr><td colspan="6" class="muted">Nenhum pedido ainda.</td></tr>';
      return;
    }
    corpo.innerHTML = ordens.map(function (p) {
      var acao = "";
      if (p.status === "agendado") {
        acao = '<button class="btn btn--primario btn--pequeno" type="button" data-iniciar="' + G.escapar(p.id) + '">Iniciar serviço</button>';
      } else if (p.status === "em-execucao") {
        acao = '<button class="btn btn--ambar btn--pequeno" type="button" data-fotos="' + G.escapar(p.id) + '">Enviar fotos</button>';
      } else if (p.status === "aguardando-validacao") {
        acao = '<span class="muted">Aguardando o cliente</span>';
      } else {
        acao = '<span class="muted">—</span>';
      }
      return '<tr>' +
        '<th scope="row">' + G.escapar(p.id) + '</th>' +
        '<td>' + G.data(p.data) + ' ' + G.escapar(p.horario) + '</td>' +
        '<td>' + G.escapar(clienteNome(p.clienteId)) + '<br><span class="muted" style="font-size:.9rem">' + G.escapar(p.equipamento) + '</span></td>' +
        '<td>' + G.escapar((servico(p.servicoId) || {}).nome || "") + '</td>' +
        '<td>' + statusHTML(p.status) + '</td>' +
        '<td>' + acao + '</td>' +
        '</tr>';
    }).join("");
  }

  G.$("#tabela-agenda").addEventListener("click", function (ev) {
    var iniciar = ev.target.closest("[data-iniciar]");
    var fotos = ev.target.closest("[data-fotos]");
    if (iniciar) {
      salvarPedido(iniciar.getAttribute("data-iniciar"), { status: "em-execucao" });
      G.registrarEvento("servico_iniciado", {});
      G.toast("Serviço iniciado. Envie as fotos ao final.");
      renderTudo();
    }
    if (fotos) {
      abrirFotos(fotos.getAttribute("data-fotos"));
    }
  });

  /* ---------- Fotos antes/depois ---------- */
  function limparPreviews() {
    previews.forEach(function (u) { URL.revokeObjectURL(u); });
    previews = [];
    G.$("#previa-fotos").innerHTML = "";
  }

  function mostrarPreviews() {
    limparPreviews();
    ["antes", "depois"].forEach(function (rotulo) {
      fotosSelecionadas[rotulo].forEach(function (arquivo) {
        var url = URL.createObjectURL(arquivo);
        previews.push(url);
        var fig = document.createElement("figure");
        fig.style.margin = "0";
        fig.innerHTML = '<img src="' + url + '" alt="Foto do ' + rotulo + ' do serviço" style="width:100%;height:96px;object-fit:cover;border-radius:10px;border:1px solid var(--gelo-medio)">' +
          '<figcaption style="font-size:.82rem;color:var(--cinza);margin-top:.25rem">' + rotulo.charAt(0).toUpperCase() + rotulo.slice(1) + '</figcaption>';
        G.$("#previa-fotos").appendChild(fig);
      });
    });
  }

  var pedidoFotos = null;
  function abrirFotos(id) {
    var p = G.pedidos().find(function (x) { return x.id === id; });
    if (!p) return;
    pedidoFotos = id;
    fotosSelecionadas = { antes: [], depois: [] };
    G.$("#foto-antes").value = "";
    G.$("#foto-depois").value = "";
    G.$("#txt-antes").textContent = textoEscolha(0);
    G.$("#txt-depois").textContent = textoEscolha(0);
    G.$("#erro-fotos").textContent = "";
    G.$("#fotos-pedido").textContent = "Pedido " + p.id + " · " + clienteNome(p.clienteId) + " · " + p.equipamento;
    limparPreviews();
    G.abrirModal("modal-fotos");
  }

  function textoEscolha(quantidade) {
    return quantidade ? quantidade + (quantidade === 1 ? " foto escolhida" : " fotos escolhidas") : "Clique para escolher as fotos";
  }
  G.$("#foto-antes").addEventListener("change", function (e) {
    fotosSelecionadas.antes = Array.prototype.slice.call(e.target.files || []).filter(function (f) { return f.type.indexOf("image/") === 0; });
    G.$("#txt-antes").textContent = textoEscolha(fotosSelecionadas.antes.length);
    mostrarPreviews();
  });
  G.$("#foto-depois").addEventListener("change", function (e) {
    fotosSelecionadas.depois = Array.prototype.slice.call(e.target.files || []).filter(function (f) { return f.type.indexOf("image/") === 0; });
    G.$("#txt-depois").textContent = textoEscolha(fotosSelecionadas.depois.length);
    mostrarPreviews();
  });

  G.$("#form-fotos").addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!fotosSelecionadas.antes.length || !fotosSelecionadas.depois.length) {
      G.$("#erro-fotos").textContent = "Envie pelo menos uma foto de antes e uma de depois.";
      return;
    }
    salvarPedido(pedidoFotos, {
      status: "aguardando-validacao",
      fotos: { antes: fotosSelecionadas.antes.length, depois: fotosSelecionadas.depois.length }
    });
    G.registrarEvento("fotos_enviadas", { antes: fotosSelecionadas.antes.length, depois: fotosSelecionadas.depois.length });
    G.fecharModal("modal-fotos");
    limparPreviews();
    G.toast("Fotos enviadas. O cliente confirma o serviço para liberar o repasse.");
    renderTudo();
  });

  /* ---------- Repasses ---------- */
  function renderFinanceiro() {
    var concluidos = minhasOrdens().filter(function (p) { return p.status === "concluido" || p.status === "repassado"; });
    var corpo = G.$("#tabela-fin");
    if (!concluidos.length) {
      corpo.innerHTML = '<tr><td colspan="5" class="muted">Nenhum repasse ainda. Os repasses aparecem depois da confirmação do cliente.</td></tr>';
      return;
    }
    corpo.innerHTML = concluidos.map(function (p) {
      var taxa = G.taxa(p.valor);
      var liquido = G.repasse(p.valor);
      var situacao = p.status === "repassado"
        ? '<span class="selo selo--verde">Repassado</span>'
        : '<span class="selo selo--ambar">Em até 24 h</span>';
      return '<tr><th scope="row">' + G.escapar(p.id) + '</th><td>' + G.brl(p.valor) + '</td><td>' + G.brl(taxa) + ' (' + Math.round(G.taxaAtual() * 100) + '%)</td><td><strong>' + G.brl(liquido) + '</strong></td><td>' + situacao + '</td></tr>';
    }).join("");
  }

  /* ---------- Perfil ---------- */
  function renderPerfil() {
    var t = meuTecnico();
    var nomesServicos = t.servicos.map(function (id) { return (servico(id) || {}).nome; }).filter(Boolean).join(", ");
    G.$("#perfil-dados").innerHTML =
      '<div class="tecnico-card__topo" style="margin-bottom:1rem"><span class="avatar" aria-hidden="true">' + G.escapar(t.iniciais) + '</span>' +
      '<div><h2 style="font-size:1.3rem;margin:0">' + G.escapar(t.nome) + '</h2><span class="muted">' + G.escapar(t.bairro) + ' · ' + t.anosExperiencia + ' anos · ' + G.escapar(t.tipo) + '</span></div></div>' +
      '<dl style="display:grid;grid-template-columns:auto 1fr;gap:.45rem 1rem;margin:0">' +
      '<dt style="font-weight:700">Serviços</dt><dd style="margin:0">' + G.escapar(nomesServicos) + '</dd>' +
      '<dt style="font-weight:700">Avaliações</dt><dd style="margin:0">' + t.avaliacoes + ' · nota ' + t.nota.toFixed(1).replace(".", ",") + '</dd>' +
      '<dt style="font-weight:700">Disponibilidade</dt><dd style="margin:0">' + (t.cedo ? "Cedo" : "Após as 9h") + (t.sabado ? " · sábado" : "") + '</dd>' +
      '</dl>';
    G.$("#perfil-doc").innerHTML = t.verificado
      ? '<span class="selo selo--verde">Documentos conferidos</span>'
      : '<span class="selo selo--cinza">Em análise</span>';
  }

  function renderTudo() {
    renderVisao();
    renderAgenda();
    renderFinanceiro();
    renderPerfil();
  }

  renderTudo();
})();
