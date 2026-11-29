# Gelaí · protótipo do marketplace de climatização

Trabalho final da disciplina **RAD2401 · Comércio Eletrônico** (FEARP/USP, 2026), Grupo 05.

Site estático, sem build e sem backend. Cobre os tópicos da disciplina (e-commerce, modelos de negócio, plano de negócios, inbound marketing, ICP e personas, SEO, SEM, web analytics e tendências) em uma página dedicada, o **Sobre o trabalho**, e tem três áreas de teste.

**Link público:** https://jvpereira-sr.github.io/comercio-eletronico-gelai/

## Contas de teste

O login é **simulado no navegador**, apenas para avaliação. Não há autenticação real nem dados pessoais.

| Perfil | E-mail | Senha | O que vê |
|---|---|---|---|
| Administrador (dev) | `admin@gelai.demo` | `Admin@123` | Métricas, funil, aprovação de técnicos, repasses, taxa e logs de eventos |
| Cliente (público geral) | `bruna@gelai.demo` | `Cliente@123` | Equipamentos, busca de técnicos, agendamento e confirmação do serviço |
| Prestador (técnico) | `luan@gelai.demo` | `Tecnico@123` | Agenda, envio de fotos antes/depois, repasses e perfil |

Use o botão **Restaurar demonstração** no painel administrativo para voltar aos dados iniciais.

## Como publicar no GitHub Pages

1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/ (root)`, depois clique em **Save**.
4. Aguarde alguns minutos. O link público aparece na mesma tela.

O arquivo `.nojekyll` evita que o GitHub processe o site com Jekyll.

## Estrutura

```
index.html              Página inicial (jornada, serviços, para quem, confiança, FAQ)
apresentacao.html       Apresentação do trabalho: 5W2H, personas, fases, modelo de negócio,
                        conceitos da disciplina e declaração de uso de IA
cadastro.html           Cadastro fictício de cliente ou técnico (técnico entra em análise)
docs/*.pdf              Mapa mental da disciplina e fluxo do site por perfil
sobre-o-trabalho.html   Conteúdo do trabalho em uma única página, com capítulos:
                        01 modelo de negócio (canvas e calculadora de taxa),
                        02 personas e ICP, 03 marketing digital (inbound, SEO,
                        SEM e web analytics), 04 tendências, 05 cobertura,
                        equipe e acesso de teste
campanha.html           Página de destino de campanha (SEM), com noindex e leitura de UTM
login.html              Acesso de teste com as três contas
app/cliente.html        Área do cliente
app/tecnico.html        Área do técnico
app/admin.html          Área administrativa / dev
404.html                Página de erro
brandkit.md             Marca: paleta, tipografia, espaçamento, movimento e tom de voz
assets/css/styles.css   Tokens da marca e componentes
assets/js/data.js       Dados fictícios (técnicos, serviços, pedidos, contas de teste)
assets/js/main.js       Utilitários, sessão de teste, analytics e animações leves
assets/js/app-*.js      Lógica de cada área logada
robots.txt, sitemap.xml SEO técnico
```

## Decisões de produto

- **Taxa de intermediação:** 25% por padrão, configurável entre 20% e 30% pelo administrador. É descontada do repasse ao técnico.
- **Repasse:** em até 24 horas após a confirmação do cliente.
- **Pagamento:** o valor fica retido na plataforma. O protótipo simula o pagamento e não processa transações reais.
- **Nota fiscal para empresas:** fora do escopo desta fase.
- **Fase 1:** limpeza e higienização em Ribeirão Preto. Instalação e conserto aparecem como fase 2.

## Analytics

O ID do Google Analytics (GA4) está como placeholder em `assets/js/main.js` (`G-XXXXXXXXXX`). Para ativar, substitua pelo *Measurement ID*. Enquanto isso, nada é enviado ao Google, e os eventos ficam guardados no navegador para o painel administrativo.

## Uso de inteligência artificial

A ideia, o plano de negócio, as personas e a organização do conteúdo são do Grupo 05. O código do protótipo, a diagramação dos PDFs e a revisão de texto tiveram apoio do Claude (Anthropic), com revisão do grupo.

## Fotos e créditos

As fotos vêm do [Unsplash](https://unsplash.com), com licença gratuita, carregadas diretamente do site deles. Nenhuma imagem foi gerada por IA.

## Dados fictícios

Nomes, avaliações, técnicos, pedidos e valores são fictícios e servem apenas para demonstração.
