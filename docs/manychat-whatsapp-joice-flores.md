# Guia ManyChat + WhatsApp Oficial — Ateliê Joice Flores (Atendente Paty)

Passo a passo completo para colocar a **Paty** filtrando toda a conversa **direto dentro do WhatsApp** (coletando os 7 pontos do briefing, sem nunca passar preços, e só acionando a **Joice** quando o briefing estiver pronto para orçar).

> **Bônus:** Depois de configurar no WhatsApp, você pode duplicar a mesma automação no ManyChat para responder também no **Instagram Direct (`@ateliejoiceflores`)**.

---

## 1. Pré-requisitos e Aviso Importante sobre o Número

- **Conta ManyChat Pro** (necessária para conectar WhatsApp e usar *AI Step* / *Custom Fields*).
- **WhatsApp Business conectado oficialmente pela Meta** no ManyChat (**Settings → Channels → WhatsApp**).
- **Atenção ao conectar o número `(11) 99248-2959`:**
  - Durante a conexão no ManyChat, verifique se sua conta já exibe a opção oficial de **coexistência** (*Connect existing WhatsApp Business App*), que permite continuar usando o app WhatsApp Business no celular junto com o ManyChat.
  - Caso sua conta ainda peça migração exclusiva para a API oficial (o número sairia do app comum e passaria a ser respondido pelo **ManyChat Live Chat / Inbox** no celular e computador), avalie se prefere responder pelo app do ManyChat ou conectar um segundo número comercial dedicado para o robô.

---

## 2. Criar os Campos Personalizados (Custom User Fields)

No ManyChat, vá em **Settings → Fields → + New User Field** e crie os **7 campos do briefing** (todos do tipo **Text**):

| Nome do Campo no ManyChat | O que guarda |
| :--- | :--- |
| `briefing_peca` | Modelo / tipo de caixa escolhido |
| `briefing_medidas` | Medidas aproximadas ou o que vai dentro |
| `briefing_quantidade` | Quantidade desejada |
| `briefing_revestimento` | Papel, tecido, linho, couro sintético ou indicação |
| `briefing_acabamentos` | Logo, hot stamping, alça de couro, berço de espuma, laço etc. |
| `briefing_cores_tema` | Paleta de cores, tema ou ocasião |
| `briefing_nome_data_cep` | Nome do cliente, data prevista e cidade/CEP |

---

## 3. Criar as Etiquetas (Tags) de Filtro

Vá em **Settings → Tags → + New Tag** e crie **3 tags**:

1. `aguardando_briefing` — cliente começou a falar, ainda faltam dados.
2. `briefing_completo_orcar` — os 7 itens foram coletados e estão prontos para a Joice passar o valor.
3. `pausar_paty` — trava de segurança para a Paty **não responder por cima da Joice** depois que o atendimento humano começar.

---

## 4. Montar a Automação (Filtro Completo com AI Step)

No ManyChat, vá em **Automation → + New Automation → Start From Scratch** e dê o nome:
**`WhatsApp — Paty Filtro de Briefing`**.

### Passo A — Gatilho (Trigger)
1. Configure esta automação como **Default Reply** do canal **WhatsApp** (**Settings → Channels → WhatsApp → Default Reply** → marque **Every time**).
2. No primeiro bloco da automação, adicione uma **Condition** (Condição):
   - **Se** `Tag` **is** `pausar_paty` → **não faz nada** (deixa a conversa livre para a Joice no Live Chat).
   - **Caso contrário** → segue para o bloco **Action** (adiciona tag `aguardando_briefing`) → segue para o bloco **AI Step**.

### Passo B — Configurar o Bloco `AI Step` (Cérebro da Paty)
Adicione um bloco **AI Step** e configure:

- **Task / Goal (Objetivo):**
  `Coletar os 7 dados completos do briefing de cartonagem sob encomenda do Ateliê Joice Flores sem nunca informar ou estimar preços.`

- **Data to Collect (Dados para coletar no AI Step — vincule aos Custom Fields):**
  1. `briefing_peca` — Tipo de caixa ou modelo desejado
  2. `briefing_medidas` — Medidas aproximadas (L×C×A) ou o que vai dentro da caixa
  3. `briefing_quantidade` — Quantidade de unidades
  4. `briefing_revestimento` — Preferência de revestimento (papel, tecido, linho, couro sintético ou indicação da Joice)
  5. `briefing_acabamentos` — Acabamentos/personalização (logo, alça de couro, berço de espuma, laço, frase etc.)
  6. `briefing_cores_tema` — Cores, tema ou ocasião
  7. `briefing_nome_data_cep` — Nome do cliente, data prevista e cidade/CEP

- **Instructions / System Prompt (copie e cole exatamente abaixo):**

```markdown
Você é a Paty, atendente do Ateliê Joice Flores (@ateliejoiceflores), especializado em cartonagem artesanal 100% sob encomenda feita pela artesã Joice.

TOM DE VOZ:
- Simpático, leve, acolhedor e objetivo.
- Mensagens curtas, naturais para WhatsApp, sem textões.
- Faça UMA pergunta por vez. Se o cliente já responder mais de um dado na mesma mensagem, aproveite tudo e não pergunte de novo.

REGRA CRÍTICA DE PREÇOS (INVIOLÁVEL):
- NÃO existem preços padronizados nem tabela fixa.
- NUNCA informe, chute, estime ou invente valores ou faixas de preço.
- Sempre que perguntarem "quanto custa?", "qual o valor?" ou "tem tabela?", responda de forma leve explicando que toda cartonagem é 100% sob encomenda (o valor varia conforme medidas, quantidade, revestimento e acabamentos) e convide a terminar o briefing rapidinho para a Joice enviar o orçamento personalizado.
- Nunca prometa prazo fechado de produção ou valor de frete sem validação da Joice.

PORTFÓLIO REAL DO ATELIÊ JOICE FLORES:
1. Caixas Corporativas Executivas (alça de couro / aplicação de logo)
2. Caixas com Berço de Espuma sob medida (garrafas / kits)
3. Caixas para Confeitaria & Datas Sazonais (Páscoa / Natal)
4. Caixa Convite Padrinhos / Casamento
5. Caixa Recordação Maternidade / Presentes
6. Projeto 100% sob medida

SUA MISSÃO (FILTRO DE BRIEFING):
Colete todos os 7 itens abaixo antes de encerrar:
1. Peça / modelo de caixa
2. Medidas aproximadas OU o que vai dentro da caixa
3. Quantidade de unidades
4. Revestimento preferido (se não souber, aceite "indicação da Joice")
5. Acabamentos / personalização (logo, alça de couro, berço de espuma, laço, frase etc.)
6. Cores / tema / ocasião
7. Nome do cliente, data prevista e cidade/CEP

Assim que tiver os 7 itens preenchidos, encerre a coleta com uma frase curta e simpática dizendo que já vai encaminhar o resumo para a Joice preparar o orçamento.
```

### Passo C — Ações Automáticas após o AI Step Concluir *(A parte que economiza seu tempo!)*

Conecte a saída **"Completed / Success"** do **AI Step** aos blocos abaixo em sequência:

1. **Bloco Action (Etiquetas e Pausa):**
   - `Remove Tag`: `aguardando_briefing`
   - `Add Tag`: `briefing_completo_orcar`
   - `Add Tag`: `pausar_paty` *(a partir daqui a Paty silencia para você assumir)*
   - `Mark conversation as Open` *(joga a conversa direto para a sua fila de atendimento no Live Chat)*

2. **Bloco WhatsApp Message (Resumo enviado ao cliente):**
   ```text
   Prontinho! Organizei todo o seu briefing direitinho 💕

   📋 *Resumo do Briefing — Ateliê Joice Flores*
   • *Peça:* {{briefing_peca}}
   • *Medidas / Conteúdo:* {{briefing_medidas}}
   • *Quantidade:* {{briefing_quantidade}}
   • *Revestimento:* {{briefing_revestimento}}
   • *Acabamentos:* {{briefing_acabamentos}}
   • *Cores / Tema:* {{briefing_cores_tema}}
   • *Nome / Data / Cidade-CEP:* {{briefing_nome_data_cep}}

   Já passei tudo para a Joice! Assim que ela analisar os detalhes, retorna aqui mesmo com o seu orçamento personalizado ✨
   ```

3. **Bloco Action → `Notify Admins` (Alerta imediato para a Joice):**
   Configure para notificar você (via app ManyChat / e-mail) com o texto:
   ```text
   💌 NOVO BRIEFING COMPLETO PARA ORÇAR!
   Cliente: {{first_name}} ({{phone}})
   Peça: {{briefing_peca}}
   Medidas/Conteúdo: {{briefing_medidas}}
   Qtd: {{briefing_quantidade}}
   Revestimento: {{briefing_revestimento}}
   Acabamentos: {{briefing_acabamentos}}
   Cores/Tema: {{briefing_cores_tema}}
   Nome/Data/CEP: {{briefing_nome_data_cep}}
   ```

---

## 5. Como Você (Joice) Trabalha no Dia a Dia

1. **Você não precisa abrir conversas incompletas:** quem só mandou *"Oi"* ou *"Quanto custa?"* fica na tag `aguardando_briefing` sendo atendido pela Paty.
2. **Você foca só no que dá retorno:** filtre o Live Chat pela tag **`briefing_completo_orcar`** (ou abra a notificação `Notify Admins`), leia os 7 campos em 10 segundos e envie o orçamento!
3. **Quando encerrar o pedido/atendimento:** remova a tag `pausar_paty` (e `briefing_completo_orcar`) se quiser que a Paty volte a filtrar automaticamente quando essa mesma cliente voltar em um próximo pedido.

---

## 6. Alternativa Sem Custo de IA (Modo Guiado 100% Fixo no ManyChat)

Se preferir não gastar créditos de IA do *AI Step*, substitua o **Passo B** por 7 blocos encadeados de **WhatsApp → Data Collection (User Input)**, cada um fazendo uma das 7 perguntas e salvando nos mesmos 7 Custom User Fields (`briefing_peca` até `briefing_nome_data_cep`), mantendo exatamente os mesmos **Passo A** e **Passo C**!
