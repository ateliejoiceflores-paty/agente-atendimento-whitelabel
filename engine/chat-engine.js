/**
 * White-Label Conversational Chat Engine
 * Drives clean client pages (index.html / dist/<slug>.html) and live Studio previews.
 * Strictly enforces custom-only pricing (never invents prices) and builds a complete
 * WhatsApp briefing summary.
 */
(function (global) {
  "use strict";

  const ICONS = {
    portfolio:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    reset:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    send:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.48 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.86 11.86 0 0 0 5.77 1.47h.01c6.58 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.18-3.47-8.42ZM12.07 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.45 9.88-9.91 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>',
  };

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatRichText(text) {
    const paragraphs = String(text || "").split(/\n\n+/);
    return paragraphs
      .map((para) => {
        const escaped = escapeHtml(para)
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");
        return `<p>${escaped}</p>`;
      })
      .join("");
  }

  function cleanWhatsappNumber(raw) {
    return String(raw || "").replace(/\D/g, "");
  }

  function buildWhatsappUrl(number, message) {
    const digits = cleanWhatsappNumber(number);
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }

  class WhiteLabelChat {
    constructor(container, config, options) {
      this.container = container;
      this.config = config;
      this.options = Object.assign(
        {
          typingDelayMs: 360,
          applyThemeToContainer: false,
          updateDocument: true,
        },
        options
      );

      this.state = {
        mode: "idle", // "idle" | "briefing" | "completed"
        stepIndex: 0,
        answers: {},
        selectedProduct: null,
        waitingMeasureDetail: false,
      };

      this._timers = [];
      this._renderShell();
      this._bindEvents();
      this.startConversation();
    }

    destroy() {
      this._clearTimers();
      this.container.innerHTML = "";
    }

    _clearTimers() {
      this._timers.forEach((id) => clearTimeout(id));
      this._timers = [];
    }

    _schedule(fn, ms) {
      const id = setTimeout(() => {
        this._timers = this._timers.filter((t) => t !== id);
        fn();
      }, ms);
      this._timers.push(id);
    }

    _renderShell() {
      const cfg = this.config;
      const brand = cfg.brand || {};
      const agent = cfg.agent || {};
      const contact = cfg.contact || {};
      const emblemSvg = global.WhiteLabelTheme.renderEmblemSVG(cfg, 44);
      const displayTitle = brand.displayTitle || `${brand.name || "Atendimento"} - ${agent.name || "Atendente"}`;
      const subtitle = [agent.onlineLabel || "Atendimento online", brand.instagram]
        .filter(Boolean)
        .join(" • ");
      const directWaUrl = buildWhatsappUrl(
        contact.whatsapp,
        contact.directWhatsappMessage || `Olá! Vim pelo atendimento de ${brand.name || "vocês"}.`
      );

      if (this.options.applyThemeToContainer) {
        global.WhiteLabelTheme.applyTheme(cfg, this.container, {
          updateDocument: this.options.updateDocument,
        });
      }

      this.container.innerHTML = `
        <div class="wl-chat" data-wl-chat>
          <header class="wl-header">
            <div class="wl-header-brand">
              <div class="wl-emblem" aria-hidden="true">${emblemSvg}</div>
              <div class="wl-brand-meta">
                <h1 class="wl-brand-title">${escapeHtml(displayTitle)}</h1>
                <div class="wl-brand-sub">
                  <span class="wl-status-dot" aria-hidden="true"></span>
                  <span>${escapeHtml(subtitle)}</span>
                </div>
              </div>
            </div>
            <div class="wl-header-actions">
              <button type="button" class="wl-icon-btn" id="wl-btn-portfolio" title="Ver modelos do portfólio">
                ${ICONS.portfolio}
                <span>Portfólio</span>
              </button>
              <button type="button" class="wl-icon-btn wl-icon-btn--square" id="wl-btn-reset" title="Recomeçar atendimento" aria-label="Recomeçar atendimento">
                ${ICONS.reset}
              </button>
            </div>
          </header>

          <div class="wl-progress-bar" id="wl-progress-bar" aria-live="polite">
            <div class="wl-progress-left">
              <div class="wl-progress-track"><div class="wl-progress-fill" id="wl-progress-fill"></div></div>
              <span class="wl-progress-label" id="wl-progress-label">Briefing</span>
            </div>
            <button type="button" class="wl-progress-skip" id="wl-btn-send-now">Enviar agora no WhatsApp</button>
          </div>

          <main class="wl-messages" id="wl-messages" aria-live="polite" aria-label="Mensagens do atendimento"></main>

          <footer class="wl-composer-wrap">
            <form class="wl-composer" id="wl-form" autocomplete="off">
              <input
                type="text"
                class="wl-input"
                id="wl-input"
                placeholder="Digite sua mensagem..."
                aria-label="Digite sua mensagem"
              />
              <button type="submit" class="wl-send-btn" id="wl-send" aria-label="Enviar mensagem">
                ${ICONS.send}
              </button>
            </form>
            <div class="wl-footer-meta">
              <span>${escapeHtml(brand.tagline || "Atendimento sob encomenda")}</span>
              <a href="${escapeHtml(directWaUrl)}" target="_blank" rel="noopener noreferrer">WhatsApp ${escapeHtml(contact.whatsappDisplay || "")}</a>
            </div>
          </footer>

          <div class="wl-drawer-backdrop" id="wl-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="wl-drawer-title">
            <div class="wl-drawer">
              <div class="wl-drawer-head">
                <div>
                  <h2 id="wl-drawer-title">Portfólio — ${escapeHtml(brand.name || "Modelos")}</h2>
                  <p>Toque em um modelo para iniciar seu briefing sob encomenda</p>
                </div>
                <button type="button" class="wl-drawer-close" id="wl-drawer-close" aria-label="Fechar portfólio">&times;</button>
              </div>
              <div class="wl-drawer-body" id="wl-drawer-body"></div>
            </div>
          </div>
        </div>
      `;

      this.els = {
        messages: this.container.querySelector("#wl-messages"),
        form: this.container.querySelector("#wl-form"),
        input: this.container.querySelector("#wl-input"),
        btnPortfolio: this.container.querySelector("#wl-btn-portfolio"),
        btnReset: this.container.querySelector("#wl-btn-reset"),
        btnSendNow: this.container.querySelector("#wl-btn-send-now"),
        progressBar: this.container.querySelector("#wl-progress-bar"),
        progressFill: this.container.querySelector("#wl-progress-fill"),
        progressLabel: this.container.querySelector("#wl-progress-label"),
        drawerBackdrop: this.container.querySelector("#wl-drawer-backdrop"),
        drawerClose: this.container.querySelector("#wl-drawer-close"),
        drawerBody: this.container.querySelector("#wl-drawer-body"),
      };

      this._renderPortfolioDrawer();
    }

    _renderPortfolioDrawer() {
      const items = this.config.portfolio || [];
      this.els.drawerBody.innerHTML = items
        .map(
          (item) => `
          <button type="button" class="wl-portfolio-card" data-portfolio-id="${escapeHtml(item.id)}">
            <div class="wl-portfolio-top">
              <span class="wl-portfolio-name">${escapeHtml(item.name)}</span>
              ${item.highlight ? `<span class="wl-portfolio-tag">${escapeHtml(item.highlight)}</span>` : ""}
            </div>
            <p class="wl-portfolio-desc">${escapeHtml(item.description || "")}</p>
            <span class="wl-portfolio-cta">Solicitar briefing deste modelo →</span>
          </button>
        `
        )
        .join("");
    }

    _bindEvents() {
      this.els.form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = this.els.input.value.trim();
        if (!text) return;
        this.els.input.value = "";
        this._handleUserInput(text);
      });

      this.els.btnPortfolio.addEventListener("click", () => this.openPortfolio());
      this.els.btnReset.addEventListener("click", () => this.startConversation());
      this.els.btnSendNow.addEventListener("click", () => this._finishBriefing(true));

      this.els.drawerClose.addEventListener("click", () => this.closePortfolio());
      this.els.drawerBackdrop.addEventListener("click", (e) => {
        if (e.target === this.els.drawerBackdrop) this.closePortfolio();
      });

      this.els.drawerBody.addEventListener("click", (e) => {
        const card = e.target.closest("[data-portfolio-id]");
        if (!card) return;
        const id = card.getAttribute("data-portfolio-id");
        const item = (this.config.portfolio || []).find((p) => p.id === id);
        if (item) {
          this.closePortfolio();
          this._selectProductAndStartBriefing(item);
        }
      });
    }

    openPortfolio() {
      this.els.drawerBackdrop.classList.add("is-open");
    }

    closePortfolio() {
      this.els.drawerBackdrop.classList.remove("is-open");
    }

    startConversation() {
      this._clearTimers();
      this.state = {
        mode: "idle",
        stepIndex: 0,
        answers: {},
        selectedProduct: null,
        waitingMeasureDetail: false,
      };
      this.els.messages.innerHTML = "";
      this.els.input.placeholder = "Digite sua mensagem ou escolha uma opção...";
      this._updateProgress();

      const greeting =
        (this.config.agent && this.config.agent.greeting) ||
        "Oi! Como posso te ajudar hoje?";

      this._appendBotMessage(greeting);
      this._renderChips([
        { label: "✨ Montar briefing / orçamento", action: "start_briefing", primary: true },
        { label: "📦 Ver modelos do portfólio", action: "open_portfolio" },
        { label: "💬 Dúvidas frequentes", action: "show_faq" },
        { label: "📲 Ir direto ao WhatsApp", action: "direct_whatsapp" },
      ]);
    }

    _scrollToBottom() {
      requestAnimationFrame(() => {
        this.els.messages.scrollTop = this.els.messages.scrollHeight;
      });
    }

    _removeActiveChips() {
      this.els.messages.querySelectorAll(".wl-chips").forEach((el) => el.remove());
    }

    _appendUserMessage(text) {
      this._removeActiveChips();
      const row = document.createElement("div");
      row.className = "wl-msg-row wl-msg-row--user";
      row.innerHTML = `<div class="wl-bubble">${formatRichText(text)}</div>`;
      this.els.messages.appendChild(row);
      this._scrollToBottom();
    }

    _appendBotMessage(text) {
      const emblemSvg = global.WhiteLabelTheme.renderEmblemSVG(this.config, 28);
      const row = document.createElement("div");
      row.className = "wl-msg-row wl-msg-row--bot";
      row.innerHTML = `
        <div class="wl-msg-avatar" aria-hidden="true">${emblemSvg}</div>
        <div class="wl-bubble">${formatRichText(text)}</div>
      `;
      this.els.messages.appendChild(row);
      this._scrollToBottom();
    }

    _botReply(text, afterFn) {
      const emblemSvg = global.WhiteLabelTheme.renderEmblemSVG(this.config, 28);
      const typingRow = document.createElement("div");
      typingRow.className = "wl-msg-row wl-msg-row--bot";
      typingRow.innerHTML = `
        <div class="wl-msg-avatar" aria-hidden="true">${emblemSvg}</div>
        <div class="wl-bubble wl-typing" aria-label="Digitando"><span></span><span></span><span></span></div>
      `;
      this.els.messages.appendChild(typingRow);
      this._scrollToBottom();

      this._schedule(() => {
        typingRow.remove();
        this._appendBotMessage(text);
        if (typeof afterFn === "function") afterFn();
      }, this.options.typingDelayMs);
    }

    _renderChips(items) {
      this._removeActiveChips();
      if (!items || !items.length) return;

      const wrap = document.createElement("div");
      wrap.className = "wl-chips";

      items.forEach((chip) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wl-chip" + (chip.primary ? " wl-chip--primary" : "");
        btn.innerHTML = chip.tag
          ? `<span>${escapeHtml(chip.label)}</span><span class="wl-chip-tag">• ${escapeHtml(chip.tag)}</span>`
          : escapeHtml(chip.label);

        btn.addEventListener("click", () => this._handleChipClick(chip));
        wrap.appendChild(btn);
      });

      this.els.messages.appendChild(wrap);
      this._scrollToBottom();
    }

    _handleChipClick(chip) {
      if (chip.action === "open_portfolio") {
        this.openPortfolio();
        return;
      }

      if (chip.action === "start_briefing") {
        this._appendUserMessage("Quero montar um briefing para orçamento");
        this._startBriefing();
        return;
      }

      if (chip.action === "show_faq") {
        this._appendUserMessage("Tenho algumas dúvidas");
        const faqItems = (this.config.faq || []).slice(0, 4).map((f) => ({
          label: f.question || (f.id === "preco" ? "Como funcionam os preços?" : f.id === "prazo" ? "Qual o prazo?" : f.id === "envio" ? "Como funciona o atendimento / envio?" : "Dúvida frequente"),
          action: "faq_item",
          faqId: f.id,
        }));
        faqItems.push({ label: "✨ Montar briefing agora", action: "start_briefing", primary: true });
        this._botReply(
          "Claro! Sobre o que você gostaria de saber? Se preferir, pode me perguntar diretamente aqui embaixo:",
          () => this._renderChips(faqItems)
        );
        return;
      }

      if (chip.action === "faq_item") {
        this._appendUserMessage(chip.label);
        const faq = (this.config.faq || []).find((f) => f.id === chip.faqId);
        const answer =
          (faq && faq.answer) ||
          (this.config.pricing && this.config.pricing.responseMessage) ||
          "Cada projeto é 100% sob encomenda! Posso montar seu briefing rapidinho por aqui.";
        this._botReply(answer, () => {
          this._renderChips([
            { label: "✨ Montar briefing agora", action: "start_briefing", primary: true },
            { label: "📦 Ver modelos do portfólio", action: "open_portfolio" },
            { label: "Outra dúvida", action: "show_faq" },
          ]);
        });
        return;
      }

      if (chip.action === "direct_whatsapp") {
        const contact = this.config.contact || {};
        const artisan = (this.config.brand && this.config.brand.artisan) || "nossa equipe";
        this._appendUserMessage("Quero falar direto no WhatsApp");
        const waUrl = buildWhatsappUrl(
          contact.whatsapp,
          contact.directWhatsappMessage || `Olá ${artisan}! Gostaria de conversar sobre um projeto sob encomenda.`
        );
        this._botReply(
          `Combinado! Se quiser agilizar ainda mais, você pode montar o briefing rapidinho aqui ou ir direto conversar com ${artisan} pelo WhatsApp:`,
          () => {
            this._renderDirectWhatsappCard(waUrl);
          }
        );
        return;
      }

      if (chip.action === "portfolio_pick" && chip.item) {
        this._selectProductAndStartBriefing(chip.item);
        return;
      }

      if (chip.action === "answer_step") {
        this._handleUserInput(chip.value || chip.label);
        return;
      }

      if (chip.action === "restart") {
        this.startConversation();
      }
    }

    _getPrimaryBriefingKey() {
      const steps = this.config.briefingSteps || [];
      return (steps[0] && steps[0].key) || "peca";
    }

    _selectProductAndStartBriefing(item) {
      const steps = this.config.briefingSteps || [];
      const firstKey = this._getPrimaryBriefingKey();
      this._appendUserMessage(item.name);
      this.state.mode = "briefing";
      this.state.selectedProduct = item;
      this.state.answers[firstKey] = item.highlight ? `${item.name} (${item.highlight})` : item.name;
      this.state.stepIndex = Math.min(1, steps.length);
      this.state.waitingMeasureDetail = false;
      this._askCurrentStep();
    }

    _startBriefing() {
      this.state.mode = "briefing";
      this.state.stepIndex = 0;
      this.state.waitingMeasureDetail = false;
      this._askCurrentStep();
    }

    _updateProgress() {
      const steps = this.config.briefingSteps || [];
      if (this.state.mode !== "briefing" || !steps.length) {
        this.els.progressBar.classList.remove("is-visible");
        return;
      }
      const current = Math.min(this.state.stepIndex + 1, steps.length);
      const pct = Math.round((this.state.stepIndex / steps.length) * 100);
      this.els.progressFill.style.width = `${Math.max(8, pct)}%`;
      this.els.progressLabel.textContent = `Briefing • Etapa ${current} de ${steps.length}`;
      this.els.progressBar.classList.add("is-visible");
    }

    _askCurrentStep() {
      const steps = this.config.briefingSteps || [];
      if (this.state.stepIndex >= steps.length) {
        this._finishBriefing(false);
        return;
      }

      const step = steps[this.state.stepIndex];
      this._updateProgress();

      let placeholder = step.placeholder || "Digite sua resposta...";
      let promptText = step.prompt || `Informe: ${step.label}`;

      if (step.key === "medidas" && this.state.selectedProduct && this.state.selectedProduct.measureHint) {
        placeholder = this.state.selectedProduct.measureHint;
      }

      this.els.input.placeholder = placeholder;

      this._botReply(promptText, () => {
        if (step.usePortfolioOptions && (this.config.portfolio || []).length) {
          this._renderChips(
            this.config.portfolio.map((item) => ({
              label: item.shortName || item.name,
              tag: item.highlight || "",
              action: "portfolio_pick",
              item,
            }))
          );
        } else if (step.quickReplies && step.quickReplies.length) {
          this._renderChips(
            step.quickReplies.map((label) => ({
              label,
              value: label,
              action: "answer_step",
            }))
          );
        }
      });
    }

    _matchPortfolioFromText(text) {
      const norm = normalizeText(text);
      const portfolio = this.config.portfolio || [];

      for (const item of portfolio) {
        if (Array.isArray(item.keywords) && item.keywords.some((kw) => norm.includes(normalizeText(kw)))) {
          return item;
        }
      }

      const keywordMap = [
        { id: "corporativas", words: ["corporativ", "executiv", "alca de couro", "empresa", "brinde", "logo"] },
        { id: "berco-espuma", words: ["espuma", "berco", "garrafa", "vinho", "taca", "kit"] },
        { id: "confeitaria-sazonais", words: ["confeitaria", "pascoa", "natal", "panetone", "doce", "ovo de colher", "brigadeiro", "sazonal"] },
        { id: "convite-padrinhos", words: ["padrinho", "madrinha", "casamento", "convite", "noivos"] },
        { id: "recordacao-maternidade", words: ["maternidade", "bebe", "recordacao", "batizado", "presente", "enxoval"] },
        { id: "sob-medida", words: ["sob medida", "personalizad", "projeto diferente"] },
      ];

      for (const entry of keywordMap) {
        if (entry.words.some((w) => norm.includes(w))) {
          const found = portfolio.find((p) => p.id === entry.id);
          if (found) return found;
        }
      }

      return portfolio.find((p) => {
        const pNorm = normalizeText(p.name);
        return norm.length >= 5 && pNorm.includes(norm);
      });
    }

    _matchFaqFromText(text) {
      const norm = normalizeText(text);
      const faqs = this.config.faq || [];
      for (const faq of faqs) {
        const keywords = faq.keywords || [];
        if (keywords.some((kw) => norm.includes(normalizeText(kw)))) {
          return faq;
        }
      }
      return null;
    }

    _isPriceQuestion(text) {
      const norm = normalizeText(text);
      const priceTerms = [
        "preco",
        "valor",
        "valores",
        "quanto custa",
        "quanto fica",
        "quanto e",
        "tabela",
        "faixa de preco",
        "quanto sai",
        "qual o custo",
      ];
      return priceTerms.some((t) => norm.includes(t));
    }

    _handleUserInput(rawText) {
      const text = rawText.trim();
      if (!text) return;
      const norm = normalizeText(text);

      this._appendUserMessage(text);

      // Restart intent
      if (["recomecar", "reiniciar", "novo orcamento", "comecar de novo"].includes(norm)) {
        this._botReply("Claro! Vamos recomeçar do zero.", () => this.startConversation());
        return;
      }

      // Direct WhatsApp intent
      const artisanFirstName = normalizeText(((this.config.brand && this.config.brand.artisan) || "").split(/\s+/)[0]);
      if (
        norm === "whatsapp" ||
        norm.includes("falar com humano") ||
        (artisanFirstName && norm.includes(`falar com ${artisanFirstName}`)) ||
        (artisanFirstName && norm.includes(`falar com a ${artisanFirstName}`))
      ) {
        if (Object.keys(this.state.answers).length > 0) {
          this._finishBriefing(true);
        } else {
          const contact = this.config.contact || {};
          const waUrl = buildWhatsappUrl(
            contact.whatsapp,
            contact.directWhatsappMessage || `Olá! Vim pelo atendimento da ${(this.config.agent && this.config.agent.name) || "atendente"}.`
          );
          this._botReply("Claro! Aqui está o acesso direto ao WhatsApp:", () =>
            this._renderDirectWhatsappCard(waUrl)
          );
        }
        return;
      }

      // Briefing flow active
      if (this.state.mode === "briefing") {
        // Strict pricing rule even mid-briefing: never invent prices, answer and resume step!
        if (this._isPriceQuestion(text)) {
          const priceMsg =
            (this.config.pricing && this.config.pricing.responseMessage) ||
            "Nossa produção é 100% sob encomenda, por isso não temos preços padronizados. Assim que fecharmos o briefing aqui, a equipe envia seu orçamento pelo WhatsApp!";
          this._botReply(priceMsg, () => {
            this._askCurrentStep();
          });
          return;
        }

        const steps = this.config.briefingSteps || [];
        const currentStep = steps[this.state.stepIndex];

        // Friendly UX when user picks "Vou contar o que vai dentro" on step medidas
        if (
          currentStep &&
          currentStep.key === "medidas" &&
          !this.state.waitingMeasureDetail &&
          norm === "vou contar o que vai dentro"
        ) {
          this.state.waitingMeasureDetail = true;
          this.els.input.placeholder = "Ex: 1 vinho + 2 taças, ou 6 doces finos...";
          this._botReply(
            "Perfeito! Pode me contar direitinho **o que vai dentro da caixa** (e o tamanho aproximado dos itens, se souber):"
          );
          return;
        }

        if (currentStep) {
          this.state.waitingMeasureDetail = false;
          if (currentStep.usePortfolioOptions || currentStep.key === this._getPrimaryBriefingKey()) {
            const matched = this._matchPortfolioFromText(text);
            if (matched) this.state.selectedProduct = matched;
          }
          this.state.answers[currentStep.key] = text;
          this.state.stepIndex += 1;
          this._askCurrentStep();
          return;
        }
      }

      // Completed state: append extra notes and regenerate summary!
      if (this.state.mode === "completed") {
        if (this._isPriceQuestion(text)) {
          const priceMsg =
            (this.config.pricing && this.config.pricing.responseMessage) ||
            "Nossa produção é 100% sob encomenda e o orçamento é enviado pelo WhatsApp após análise do briefing.";
          this._botReply(priceMsg);
          return;
        }

        this.state.answers.observacoes = this.state.answers.observacoes
          ? `${this.state.answers.observacoes} | ${text}`
          : text;
        this._botReply(
          "Anotei essa observação no seu briefing! Já atualizei o botão do WhatsApp aqui embaixo para ir completinho:",
          () => this._renderSummaryCard()
        );
        return;
      }

      // Idle mode: detect price inquiry, portfolio interest, or FAQ naturally
      const detectedProduct = this._matchPortfolioFromText(text);
      const firstKey = this._getPrimaryBriefingKey();

      if (this._isPriceQuestion(text)) {
        const priceMsg =
          (this.config.pricing && this.config.pricing.responseMessage) ||
          "Trabalhamos 100% sob encomenda e não temos preços padronizados. Vamos montar seu briefing rapidinho?";

        if (detectedProduct) {
          this.state.mode = "briefing";
          this.state.selectedProduct = detectedProduct;
          this.state.answers[firstKey] = detectedProduct.highlight
            ? `${detectedProduct.name} (${detectedProduct.highlight})`
            : detectedProduct.name;
          this.state.stepIndex = 1;
          this._botReply(priceMsg, () => this._askCurrentStep());
        } else {
          this._botReply(priceMsg, () => {
            this._renderChips([
              { label: "✨ Montar briefing agora", action: "start_briefing", primary: true },
              { label: "📦 Ver modelos do portfólio", action: "open_portfolio" },
            ]);
          });
        }
        return;
      }

      if (detectedProduct) {
        this.state.mode = "briefing";
        this.state.selectedProduct = detectedProduct;
        this.state.answers[firstKey] = `${detectedProduct.name} — "${text}"`;
        this.state.stepIndex = 1;
        this._botReply(
          `Adorei a ideia de **${detectedProduct.name}**! Vou te fazer só algumas perguntinhas rápidas para montar seu briefing completo e enviar para ${(this.config.brand && this.config.brand.artisan) || "nossa equipe"} no WhatsApp.`,
          () => this._askCurrentStep()
        );
        return;
      }

      const faqMatch = this._matchFaqFromText(text);
      if (faqMatch) {
        this._botReply(faqMatch.answer, () => {
          this._renderChips([
            { label: "✨ Montar briefing agora", action: "start_briefing", primary: true },
            { label: "📦 Ver modelos do portfólio", action: "open_portfolio" },
          ]);
        });
        return;
      }

      // Generic friendly fallback in idle mode
      const artisan = (this.config.brand && this.config.brand.artisan) || "nossa equipe";
      this._botReply(
        `Entendi! Para a ${artisan} preparar um atendimento sob medida pra você, posso montar seu briefing rapidinho por aqui agora mesmo — leva menos de 2 minutos. ✨`,
        () => {
          this._renderChips([
            { label: "✨ Sim, montar briefing", action: "start_briefing", primary: true },
            { label: "📦 Ver portfólio", action: "open_portfolio" },
            { label: "📲 Falar no WhatsApp", action: "direct_whatsapp" },
          ]);
        }
      );
    }

    _buildBriefingMessage() {
      const brand = this.config.brand || {};
      const agent = this.config.agent || {};
      const steps = this.config.briefingSteps || [];
      const lines = [
        `Olá ${brand.artisan || ""}! Vim pelo atendimento da ${agent.name || "atendente"} (${brand.instagram || brand.name || "link da bio"}) e montei meu briefing sob encomenda:`.replace(/\s+!/g, "!"),
        "",
      ];

      steps.forEach((step) => {
        const val = this.state.answers[step.key];
        if (val) {
          lines.push(`• *${step.label}:* ${val}`);
        }
      });

      if (this.state.answers.observacoes) {
        lines.push(`• *Observações extras:* ${this.state.answers.observacoes}`);
      }

      lines.push("");
      lines.push("Aguardo o retorno com o orçamento personalizado. Obrigado(a)!");
      return lines.join("\n");
    }

    _finishBriefing(isPartial) {
      this.state.mode = "completed";
      this._updateProgress();
      this.els.input.placeholder = "Quer acrescentar alguma observação ao briefing?";

      const artisan = (this.config.brand && this.config.brand.artisan) || "nossa equipe";
      const msg = isPartial
        ? `Sem problemas! Organizei os detalhes que você já me passou. Toque abaixo para enviar no WhatsApp e continuar com a ${artisan}:`
        : `Prontinho! Organizei todo o seu briefing direitinho. 💕\n\nAgora é só tocar no botão abaixo para enviar no WhatsApp — a ${artisan} analisa os detalhes e retorna com seu orçamento personalizado!`;

      this._botReply(msg, () => this._renderSummaryCard());
    }

    _renderSummaryCard() {
      this._removeActiveChips();
      const contact = this.config.contact || {};
      const brand = this.config.brand || {};
      const steps = this.config.briefingSteps || [];
      const message = this._buildBriefingMessage();
      const waUrl = buildWhatsappUrl(contact.whatsapp, message);

      const itemsHtml = steps
        .filter((s) => this.state.answers[s.key])
        .map(
          (s) => `
          <li class="wl-summary-item">
            <span class="wl-summary-key">${escapeHtml(s.label)}</span>
            <span class="wl-summary-val">${escapeHtml(this.state.answers[s.key])}</span>
          </li>
        `
        )
        .join("");

      const extraHtml = this.state.answers.observacoes
        ? `<li class="wl-summary-item">
            <span class="wl-summary-key">Observações extras</span>
            <span class="wl-summary-val">${escapeHtml(this.state.answers.observacoes)}</span>
          </li>`
        : "";

      const card = document.createElement("div");
      card.className = "wl-summary-card";
      card.innerHTML = `
        <div class="wl-summary-header">
          <span class="wl-summary-title">Resumo do seu Briefing</span>
          <span class="wl-summary-badge">Sob encomenda</span>
        </div>
        <ul class="wl-summary-list">
          ${itemsHtml || '<li class="wl-summary-item"><span class="wl-summary-val">Solicitação de atendimento sob encomenda</span></li>'}
          ${extraHtml}
        </ul>
        <div class="wl-summary-actions">
          <a class="wl-wa-btn" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">
            ${ICONS.whatsapp}
            <span>${escapeHtml(contact.whatsappCta || "Enviar briefing no WhatsApp")}</span>
          </a>
          <div class="wl-summary-secondary">
            <button type="button" class="wl-secondary-btn" data-copy-briefing>Copiar resumo</button>
            <button type="button" class="wl-secondary-btn" data-new-briefing>Novo orçamento</button>
          </div>
          <p class="wl-summary-note">Sem preços padronizados — a ${escapeHtml(brand.artisan || "artesã")} envia seu orçamento personalizado pelo WhatsApp.</p>
        </div>
      `;

      const copyBtn = card.querySelector("[data-copy-briefing]");
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(message);
          copyBtn.textContent = "Resumo copiado!";
          setTimeout(() => (copyBtn.textContent = "Copiar resumo"), 2000);
        } catch (_) {
          copyBtn.textContent = "Use o botão WhatsApp";
        }
      });

      card.querySelector("[data-new-briefing]").addEventListener("click", () => {
        this.startConversation();
      });

      this.els.messages.appendChild(card);
      this._scrollToBottom();
    }

    _renderDirectWhatsappCard(waUrl) {
      this._removeActiveChips();
      const contact = this.config.contact || {};
      const card = document.createElement("div");
      card.className = "wl-summary-card";
      card.innerHTML = `
        <div class="wl-summary-actions">
          <a class="wl-wa-btn" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">
            ${ICONS.whatsapp}
            <span>Abrir WhatsApp ${escapeHtml(contact.whatsappDisplay || "")}</span>
          </a>
          <button type="button" class="wl-secondary-btn" data-start-briefing-card>Preferir montar o briefing aqui</button>
        </div>
      `;
      card.querySelector("[data-start-briefing-card]").addEventListener("click", () => {
        this._appendUserMessage("Quero montar o briefing aqui");
        this._startBriefing();
      });
      this.els.messages.appendChild(card);
      this._scrollToBottom();
    }
  }

  global.WhiteLabelChat = WhiteLabelChat;
})(window);
