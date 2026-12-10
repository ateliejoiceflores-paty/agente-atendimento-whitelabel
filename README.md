# Agente de Atendimento White-Label (Instagram & WhatsApp)

Plataforma white-label multi-empresas de agentes de atendimento conversacionais para **link na bio do Instagram** e encaminhamento organizado para o **WhatsApp**, 100% estática e pronta para publicar no **GitHub Pages**.

Primeiro cliente configurado (padrão): **Ateliê Joice Flores (`@ateliejoiceflores`)** — **Atendente Paty**, cartonagem artesanal 100% sob encomenda.

---

## Estrutura do Projeto

```text
.
├── index.html                  # Página limpa do cliente (suporta ?cliente=<slug>, padrão: joice-flores)
├── studio.html                 # Painel admin: editar marca, cores, portfólio, JSON + gerar System Prompt e Base de Conhecimento
├── engine/
│   ├── styles.css              # Design system responsivo controlado por CSS variables white-label
│   ├── theme.js                # Carregador de cliente, aplicação da paleta, emblema SVG e favicon dinâmico
│   └── chat-engine.js          # Motor conversacional com coleta de briefing completo e handoff para WhatsApp
├── clients/
│   ├── registry.json           # Índice dos clientes disponíveis no Studio
│   ├── joice-flores.json       # Cliente padrão: Ateliê Joice Flores (@ateliejoiceflores)
│   └── modelo-empresa.json     # Modelo base para cadastrar novas empresas
├── scripts/
│   └── novo-cliente.mjs        # CLI Node.js (list / new / build) para gerar dist/<slug>.html standalone
├── docs/
│   ├── instagram-kit-joice-flores.md      # Bio, título do link, Stories e Respostas Salvas do Direct
│   └── manychat-whatsapp-joice-flores.md  # Guia completo ManyChat + WhatsApp Oficial + AI Step (filtro de briefing)
└── dist/
    └── joice-flores.html       # Página standalone pronta para hospedagem isolada ou GitHub Pages
```

---

## Cliente Padrão: Ateliê Joice Flores

- **Título exibido:** `Ateliê Joice Flores - Atendente Paty`
- **Atendente:** Paty • **Artesã:** Joice • **Instagram:** `@ateliejoiceflores`
- **WhatsApp:** `(11) 99248-2959` (`5511992482959`)
- **Tom de voz:** Simpático, leve e objetivo
- **Regra comercial de preço:** **SEM preços padronizados** — cartonagem 100% sob encomenda. O agente nunca inventa valores e coleta o briefing completo:
  1. Peça / modelo
  2. Medidas aproximadas ou o que vai dentro
  3. Quantidade
  4. Revestimento
  5. Acabamentos / personalização
  6. Cores / tema
  7. Nome, data prevista e cidade/CEP
- **Identidade visual:**
  - Vinho/ameixa: `#661748`
  - Rosa destaque: `#C45975`
  - Rosa do logo: `#E3849A`
  - Fundo blush: `#FFF7FA`
  - Borda: `#F0CFD9`
  - Emblema SVG circular rosa com caixinha aberta e coração em linha branca
- **Portfólio oficial:**
  - Caixas Corporativas Executivas (alça de couro / logo)
  - Caixas com Berço de Espuma sob medida (garrafas / kits)
  - Caixas para Confeitaria & Datas Sazonais (Páscoa / Natal)
  - Caixa Convite Padrinhos / Casamento
  - Caixa Recordação Maternidade / Presentes
  - Projeto 100% sob medida

---

## Como Usar o CLI (`scripts/novo-cliente.mjs`)

Requer Node.js 18+ (zero dependências externas):

```bash
# 1. Listar todos os clientes configurados e status do build
node scripts/novo-cliente.mjs list

# 2. Criar um novo cliente a partir de clients/modelo-empresa.json
node scripts/novo-cliente.mjs new doce-encanto \
  --nome "Ateliê Doce Encanto" \
  --atendente "Bia" \
  --artesa "Carla" \
  --instagram "@doceencanto" \
  --whatsapp "5511988887777"

# 3. Gerar página standalone (HTML único com CSS, engine e JSON inline)
node scripts/novo-cliente.mjs build joice-flores

# Ou gerar todos os clientes de uma vez:
node scripts/novo-cliente.mjs build --all
```

---

## Painel Admin (`studio.html`)

Abra `studio.html` no navegador (via GitHub Pages ou servidor local) para:
- Personalizar **marca, atendente, WhatsApp, paleta de cores, emblema SVG e portfólio** com **preview interativo ao vivo**;
- Editar e baixar o **JSON completo** (`<slug>.json`);
- Gerar automaticamente o **System Prompt** (`.md`) pronto para colar em agentes de IA (ChatGPT, Gemini, ManyChat, n8n, APIs de WhatsApp);
- Gerar automaticamente a **Base de Conhecimento** (`.md`) sincronizada com a empresa.

---

## Como Ativar o GitHub Pages e Testar na Bio do Instagram

1. Acesse o repositório no GitHub: `https://github.com/ateliejoiceflores-paty/agente-atendimento-whitelabel`
2. Clique em **Settings** (Configurações) → menu lateral **Pages**.
3. Em **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` e pasta `/ (root)`
   - Clique em **Save**.
4. Aguarde cerca de 1 a 2 minutos e atualize a página para ver o link publicado:
   - **Link principal para a bio do Instagram (limpo):**
     `https://ateliejoiceflores-paty.github.io/agente-atendimento-whitelabel/`
   - **Link explícito por slug:**
     `https://ateliejoiceflores-paty.github.io/agente-atendimento-whitelabel/?cliente=joice-flores`
   - **Versão standalone gerada:**
     `https://ateliejoiceflores-paty.github.io/agente-atendimento-whitelabel/dist/joice-flores.html`
   - **Painel Admin (uso interno):**
     `https://ateliejoiceflores-paty.github.io/agente-atendimento-whitelabel/studio.html`
