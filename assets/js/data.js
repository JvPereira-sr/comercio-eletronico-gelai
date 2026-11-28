/* ==========================================================
   Gelaí — dados de demonstração (protótipo acadêmico)
   Nenhum dado aqui é real. Nomes, avaliações e pedidos são fictícios.
   ========================================================== */

window.GELAI = window.GELAI || {};

/* Contas de teste. O protótipo não tem autenticação real:
   as credenciais são exibidas na tela de login de propósito, para a avaliação. */
GELAI.contas = [
  {
    id: "adm-01",
    papel: "admin",
    nome: "Equipe Gelaí (Admin / Dev)",
    email: "admin@gelai.demo",
    senha: "Admin@123",
    descricao: "Painel administrativo: aprovação de técnicos, taxa da plataforma, métricas e logs de eventos."
  },
  {
    id: "cli-01",
    papel: "cliente",
    nome: "Bruna Santos",
    email: "bruna@gelai.demo",
    senha: "Cliente@123",
    descricao: "Público geral: cadastra equipamentos, compara técnicos e agenda serviços."
  },
  {
    id: "tec-01",
    papel: "tecnico",
    nome: "Luan Oliveira",
    email: "luan@gelai.demo",
    senha: "Tecnico@123",
    descricao: "Prestador de serviço: recebe pedidos, gerencia a agenda, envia fotos e acompanha repasses."
  }
];

/* Taxa de intermediação (definida entre 20% e 30%) */
GELAI.TAXA_PLATAFORMA = 0.25;
GELAI.PRAZO_REPASSE_HORAS = 24;

/* Serviços. Na fase 1 (MVP) só limpeza e higienização estão ativos. */
GELAI.servicos = [
  {
    id: "limpeza",
    nome: "Limpeza simples",
    descricao: "Limpeza de filtros e serpentina externa, com teste de funcionamento.",
    preco: 150,
    duracaoMin: 60,
    fase: 1,
    ativo: true
  },
  {
    id: "higienizacao",
    nome: "Higienização completa",
    descricao: "Remoção de mofo e odores, limpeza interna e externa, com registro de antes e depois.",
    preco: 220,
    duracaoMin: 90,
    fase: 1,
    ativo: true
  },
  {
    id: "instalacao",
    nome: "Instalação de split",
    descricao: "Instalação completa de aparelho split, com suporte e teste.",
    preco: 480,
    duracaoMin: 180,
    fase: 2,
    ativo: false
  },
  {
    id: "conserto",
    nome: "Conserto e diagnóstico",
    descricao: "Diagnóstico de falhas e troca de peças comuns.",
    preco: 260,
    duracaoMin: 120,
    fase: 2,
    ativo: false
  }
];

/* Técnicos cadastrados (fictícios). Verificado = documentos conferidos pela equipe. */
GELAI.tecnicos = [
  {
    id: "tec-01",
    nome: "Luan Oliveira",
    iniciais: "LO",
    bairro: "Ipiranga",
    anosExperiencia: 12,
    tipo: "MEI",
    nota: 4.9,
    avaliacoes: 214,
    verificado: true,
    cedo: true,
    sabado: true,
    servicos: ["limpeza", "higienizacao"],
    biografia: "Técnico em refrigeração há 12 anos. Trabalha sozinho e chama um ajudante em serviços grandes."
  },
  {
    id: "tec-02",
    nome: "Marcos Tavares",
    iniciais: "MT",
    bairro: "Jardim Botânico",
    anosExperiencia: 7,
    tipo: "Autônomo",
    nota: 4.7,
    avaliacoes: 98,
    verificado: true,
    cedo: true,
    sabado: false,
    servicos: ["limpeza", "higienizacao"],
    biografia: "Especialista em higienização de split com foco em alergias."
  },
  {
    id: "tec-03",
    nome: "Ana Paula Ribeiro",
    iniciais: "AR",
    bairro: "Centro",
    anosExperiencia: 9,
    tipo: "Empresa (ME)",
    nota: 4.8,
    avaliacoes: 176,
    verificado: true,
    cedo: false,
    sabado: true,
    servicos: ["limpeza", "higienizacao"],
    biografia: "Equipe de duas pessoas. Atende comércios e clínicas com agenda fixa."
  },
  {
    id: "tec-04",
    nome: "Rodrigo Lima",
    iniciais: "RL",
    bairro: "Vila Tibério",
    anosExperiencia: 3,
    tipo: "MEI",
    nota: 4.2,
    avaliacoes: 19,
    verificado: false,
    cedo: true,
    sabado: true,
    servicos: ["limpeza"],
    biografia: "Cadastro em análise. Documentos ainda não conferidos."
  }
];

/* Pedidos de demonstração. Estados possíveis:
   aguardando-pagamento, pago-retido, agendado, em-execucao, aguardando-validacao, concluido, repassado */
GELAI.pedidosIniciais = [
  {
    id: "GEL-1042",
    clienteId: "cli-01",
    tecnicoId: "tec-01",
    servicoId: "higienizacao",
    equipamento: "Split 12.000 BTU — quarto do Gabriel",
    data: "2026-11-29",
    horario: "08:00",
    status: "agendado",
    pagamento: "Pix",
    valor: 220,
    criadoEm: "2026-11-27T21:10:00-03:00",
    avaliacao: null
  },
  {
    id: "GEL-1031",
    clienteId: "cli-01",
    tecnicoId: "tec-02",
    servicoId: "limpeza",
    equipamento: "Split 9.000 BTU — sala",
    data: "2026-11-20",
    horario: "09:00",
    status: "repassado",
    pagamento: "Cartão (3x)",
    valor: 150,
    criadoEm: "2026-11-15T19:40:00-03:00",
    avaliacao: { nota: 5, texto: "Chegou no horário, fez as fotos de antes e depois e explicou tudo." }
  }
];

GELAI.statusPedido = {
  "aguardando-pagamento": { rotulo: "Aguardando pagamento", classe: "selo--cinza" },
  "pago-retido": { rotulo: "Pago (valor retido)", classe: "selo--ambar" },
  "agendado": { rotulo: "Agendado", classe: "selo" },
  "em-execucao": { rotulo: "Em execução", classe: "selo--ambar" },
  "aguardando-validacao": { rotulo: "Aguardando validação", classe: "selo--ambar" },
  "concluido": { rotulo: "Concluído", classe: "selo--verde" },
  "repassado": { rotulo: "Repassado ao técnico", classe: "selo--verde" }
};

/* Fotos de bancos gratuitos (Unsplash). Créditos no rodapé. */
GELAI.imagens = {
  hero: "https://images.unsplash.com/photo-1761330440311-16e160cad236?auto=format&fit=crop&w=1100&q=80",
  tecnico: "https://images.unsplash.com/photo-1792799888905-8696bd32a11a?auto=format&fit=crop&w=1100&q=80",
  grupo: "https://images.unsplash.com/photo-1698479603408-1a66a6d9e80f?auto=format&fit=crop&w=1100&q=80",
  teto: "https://images.unsplash.com/photo-1737012197886-7d5a52ded45b?auto=format&fit=crop&w=1100&q=80",
  externa: "https://images.unsplash.com/photo-1776860155275-eee24bfb1dee?auto=format&fit=crop&w=1100&q=80",
  parede: "https://images.unsplash.com/photo-1667983453881-4992fe86ab1b?auto=format&fit=crop&w=1100&q=80",
  termostato: "https://images.unsplash.com/photo-1762341123870-d706f257a12e?auto=format&fit=crop&w=1100&q=80"
};
