/* Cadastro fictício: grava a conta em localStorage e entra direto na área do perfil.
   Técnicos novos entram como "em análise" e aparecem para aprovação no painel do administrador. */
(function () {
  var G = window.GELAI;
  var form = G.$("#form-cadastro");
  var blocoTec = G.$("#bloco-tecnico");
  var etapas = G.$$(".etapas-cad li");
  var campos = ["#cad-nome", "#cad-email", "#cad-cel", "#cad-bairro", "#cad-senha"];

  function papel() { return form.querySelector('input[name="papel"]:checked').value; }

  G.$$('input[name="papel"]').forEach(function (r) {
    r.addEventListener("change", function () {
      blocoTec.hidden = papel() !== "tecnico";
      G.registrarEvento("cadastro_escolha_perfil", { papel: papel() });
    });
  });
  if (new URLSearchParams(location.search).get("perfil") === "tecnico") {
    form.querySelector('input[value="tecnico"]').checked = true;
    blocoTec.hidden = false;
  }

  /* Máscara simples de celular */
  G.$("#cad-cel").addEventListener("input", function (e) {
    var d = e.target.value.replace(/\D/g, "").slice(0, 11);
    e.target.value = d.length > 6 ? "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7)
      : d.length > 2 ? "(" + d.slice(0, 2) + ") " + d.slice(2) : d;
  });

  G.$("#cad-senha").addEventListener("input", function (e) {
    var v = e.target.value, pts = 0;
    if (v.length >= 6) pts++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) pts++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) pts++;
    G.$("#forca-senha").textContent = v ? ["Senha fraca.", "Senha razoável.", "Senha boa.", "Senha forte."][pts] : "Mínimo de 6 caracteres.";
  });

  /* Barra de etapas acompanha o preenchimento */
  function progresso() {
    var ok = campos.filter(function (s) { return G.$(s).value.trim(); }).length;
    var n = ok >= 5 ? 3 : ok >= 3 ? 2 : ok >= 1 ? 1 : 0;
    etapas.forEach(function (li, i) { li.classList.toggle("ok", i < n); });
  }
  form.addEventListener("input", progresso);

  function erro(id, msg) { G.$("#erro-" + id).textContent = msg; return !msg; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var nome = G.$("#cad-nome").value.trim();
    var email = G.$("#cad-email").value.trim().toLowerCase();
    var cel = G.$("#cad-cel").value.replace(/\D/g, "");
    var bairro = G.$("#cad-bairro").value;
    var senha = G.$("#cad-senha").value;
    var extras = [];
    try { extras = JSON.parse(localStorage.getItem("gelai:contas-extras") || "[]"); } catch (x) { extras = []; }
    var existe = G.contas.concat(extras).some(function (c) { return c.email === email; });

    var ok = [
      erro("cad-nome", nome.split(/\s+/).length < 2 ? "Informe nome e sobrenome." : ""),
      erro("cad-email", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Digite um e-mail válido." : existe ? "Este e-mail já tem conta. Entre pela tela de login." : ""),
      erro("cad-cel", cel.length < 10 ? "Digite o celular com DDD." : ""),
      erro("cad-bairro", !bairro ? "Escolha o bairro." : ""),
      erro("cad-senha", senha.length < 6 ? "A senha precisa de pelo menos 6 caracteres." : ""),
      erro("cad-termos", !G.$("#cad-termos").checked ? "Aceite os termos para continuar." : "")
    ].every(Boolean);
    if (!ok) {
      var primeiro = form.querySelector(".campo__erro:not(:empty)");
      if (primeiro) primeiro.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }

    var p = papel();
    var id = (p === "tecnico" ? "tec-n" : "cli-n") + Date.now().toString(36);
    extras.push({ id: id, papel: p, nome: nome, email: email, senha: senha, descricao: "Conta criada no cadastro fictício" });
    localStorage.setItem("gelai:contas-extras", JSON.stringify(extras));

    if (p === "tecnico") {
      var servicos = G.$$('.cad-servico:checked').map(function (c) { return c.value; });
      var lista = G.tecnicosAtuais();
      lista.push({
        id: id, nome: nome, iniciais: nome.split(/\s+/).map(function (n) { return n[0]; }).slice(0, 2).join("").toUpperCase(),
        bairro: bairro, anosExperiencia: parseInt(G.$("#cad-anos").value, 10) || 0, tipo: G.$("#cad-tipo").value,
        nota: 0, avaliacoes: 0, verificado: false, cedo: false, sabado: false,
        servicos: servicos.length ? servicos : ["limpeza"], biografia: "Novo técnico, aguardando conferência de documentos."
      });
      G.salvarTecnicos(lista);
    }

    G.registrarEvento("cadastro_concluido", { papel: p });
    G.login(email, senha);
    etapas.forEach(function (li) { li.classList.add("ok"); });
    form.hidden = true;
    G.$("#cad-sucesso").hidden = false;
    G.$("#cad-sucesso-texto").textContent = p === "tecnico"
      ? "Seu perfil está em análise. Quando o administrador aprovar, ele aparece na busca dos clientes. Abrindo sua área..."
      : "Tudo certo. Agora cadastre seus aparelhos e agende a primeira limpeza. Abrindo sua área...";
    setTimeout(function () { location.href = p === "tecnico" ? "app/tecnico.html" : "app/cliente.html"; }, 2200);
  });
})();
