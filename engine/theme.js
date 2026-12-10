/**
 * White-Label Theme Engine
 * Responsible for loading client configs, applying CSS color tokens,
 * rendering custom brand SVG emblems, and updating page metadata/favicon.
 */
(function (global) {
  "use strict";

  const DEFAULT_SLUG = "joice-flores";

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function darkenHex(hex, amount) {
    if (!hex || typeof hex !== "string") return "#521139";
    const clean = hex.replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
    const r = clamp(Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)), 0, 255);
    const g = clamp(Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)), 0, 255);
    const b = clamp(Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)), 0, 255);
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function escapeXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getInitials(name) {
    const parts = String(name || "WL")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "WL";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  let svgGradCounter = 0;

  /**
   * Renders the brand SVG emblem.
   * "box-heart" is the signature circular pink emblem (#E3849A) with an open
   * cartonagem box and floating heart in crisp white line-art.
   * "cf-monogram" renders the architectural CF circular monogram with slate-mauve gradient.
   */
  function renderEmblemSVG(config, size) {
    const theme = (config && config.theme) || {};
    const brand = (config && config.brand) || {};
    const bg = theme.logoBg || "#E3849A";
    const primary = theme.primary || "#2C354C";
    const accent = theme.accent || "#7E657B";
    const type = theme.emblem || "box-heart";
    const dim = size ? ` width="${size}" height="${size}"` : "";
    const ariaLabel = escapeXml(brand.name || "Emblema da marca");

    if (type === "cf-monogram") {
      svgGradCounter += 1;
      const gradId = `wlCfGrad${svgGradCounter}`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dim} role="img" aria-label="${ariaLabel}">
  <defs>
    <linearGradient id="${gradId}" x1="12%" y1="78%" x2="88%" y2="22%">
      <stop offset="0%" stop-color="#35586C"/>
      <stop offset="52%" stop-color="${escapeXml(accent)}"/>
      <stop offset="100%" stop-color="${escapeXml(primary)}"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="30.5" fill="#FFFFFF"/>
  <circle cx="32" cy="32" r="28.2" fill="none" stroke="url(#${gradId})" stroke-width="2.2"/>
  <g fill="none" stroke="url(#${gradId})" stroke-width="4.5" stroke-linecap="butt" stroke-linejoin="round">
    <!-- Letra C arquitetonica -->
    <path d="M43 20.5H33.2C26.2 20.5 21.5 25.3 21.5 31.4C21.5 37.5 26.2 42.3 33.2 42.3H43"/>
    <!-- Arco superior do F integrado -->
    <path d="M29.8 39.2C30.4 34.4 33.8 31.2 38.8 31.2H43"/>
    <!-- Haste inferior do F -->
    <path d="M29.4 45.1V53.6"/>
  </g>
</svg>`;
    }

    if (type === "box-heart") {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dim} role="img" aria-label="${ariaLabel}">
  <circle cx="32" cy="32" r="30.5" fill="${escapeXml(bg)}"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <!-- Coracao delicado acima da caixa aberta -->
    <path d="M32 25.2C32 25.2 25.6 21.1 25.6 16.9C25.6 14.7 27.3 13.1 29.3 13.1C30.6 13.1 31.5 13.8 32 14.8C32.5 13.8 33.4 13.1 34.7 13.1C36.7 13.1 38.4 14.7 38.4 16.9C38.4 21.1 32 25.2 32 25.2Z"/>
    <!-- Abas abertas da caixinha de cartonagem -->
    <path d="M20.5 31.5L15.2 26.8L26.8 26.8L32 31.5"/>
    <path d="M43.5 31.5L48.8 26.8L37.2 26.8L32 31.5"/>
    <!-- Corpo da caixinha -->
    <path d="M20.5 31.5H43.5V46.2C43.5 47.6 42.4 48.7 41 48.7H23C21.6 48.7 20.5 47.6 20.5 46.2V31.5Z"/>
    <!-- Vinco central discreto -->
    <line x1="32" y1="31.5" x2="32" y2="48.7" stroke-opacity="0.72"/>
  </g>
</svg>`;
    }

    if (type === "gift") {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dim} role="img" aria-label="${ariaLabel}">
  <circle cx="32" cy="32" r="30.5" fill="${escapeXml(bg)}"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <rect x="19" y="29" width="26" height="19" rx="2.5"/>
    <rect x="16.5" y="23.5" width="31" height="5.5" rx="1.8"/>
    <line x1="32" y1="23.5" x2="32" y2="48"/>
    <path d="M32 23.5C32 19 26.5 15.5 24 18.2C21.8 20.6 26.2 23.5 32 23.5Z"/>
    <path d="M32 23.5C32 19 37.5 15.5 40 18.2C42.2 20.6 37.8 23.5 32 23.5Z"/>
  </g>
</svg>`;
    }

    if (type === "spark") {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dim} role="img" aria-label="${ariaLabel}">
  <circle cx="32" cy="32" r="30.5" fill="${escapeXml(bg)}"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 15L35.4 26.6L47 30L35.4 33.4L32 45L28.6 33.4L17 30L28.6 26.6L32 15Z"/>
    <path d="M44.5 17L45.7 20.3L49 21.5L45.7 22.7L44.5 26L43.3 22.7L40 21.5L43.3 20.3L44.5 17Z" stroke-width="1.6"/>
  </g>
</svg>`;
    }

    // Default fallback: monogram
    const initials = escapeXml(getInitials(brand.name));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dim} role="img" aria-label="${ariaLabel}">
  <circle cx="32" cy="32" r="30.5" fill="${escapeXml(bg)}"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1"/>
  <text x="32" y="38.5" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="0.04em">${initials}</text>
</svg>`;
  }

  /**
   * Applies the theme tokens of a client config to a target element
   * (defaults to document.documentElement).
   */
  function applyTheme(config, targetEl, options) {
    const opts = options || {};
    const el = targetEl || document.documentElement;
    const theme = (config && config.theme) || {};

    const primary = theme.primary || "#661748";
    const accent = theme.accent || "#C45975";
    const logoBg = theme.logoBg || "#E3849A";
    const bg = theme.bg || "#FFF7FA";
    const surface = theme.surface || "#FFFFFF";
    const border = theme.border || "#F0CFD9";
    const text = theme.text || "#2E1524";
    const muted = theme.muted || "#7A5268";

    el.style.setProperty("--wl-primary", primary);
    el.style.setProperty("--wl-primary-hover", darkenHex(primary, 0.16));
    el.style.setProperty("--wl-accent", accent);
    el.style.setProperty("--wl-logo-bg", logoBg);
    el.style.setProperty("--wl-bg", bg);
    el.style.setProperty("--wl-surface", surface);
    el.style.setProperty("--wl-border", border);
    el.style.setProperty("--wl-border-strong", darkenHex(border, 0.08));
    el.style.setProperty("--wl-text", text);
    el.style.setProperty("--wl-muted", muted);

    if (opts.updateDocument !== false) {
      const displayTitle =
        (config && config.brand && (config.brand.displayTitle || config.brand.name)) ||
        "Atendimento Personalizado";
      document.title = displayTitle;

      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && config && config.brand) {
        metaDesc.setAttribute(
          "content",
          `${displayTitle} — ${config.brand.tagline || "Atendimento sob encomenda"}`
        );
      }

      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute("content", primary);
      }

      updateFavicon(config);
    }
  }

  function updateFavicon(config) {
    try {
      const svg = renderEmblemSVG(config, 64);
      const dataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.type = "image/svg+xml";
      link.href = dataUrl;
    } catch (_) {
      // Ignore favicon errors on restricted environments
    }
  }

  /**
   * Resolves requested slug from URL (?cliente=<slug> or ?client=<slug>).
   */
  function getRequestedSlug(fallbackSlug) {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("cliente") || params.get("client") || "";
      const safe = raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "");
      return safe || fallbackSlug || DEFAULT_SLUG;
    } catch (_) {
      return fallbackSlug || DEFAULT_SLUG;
    }
  }

  /**
   * Loads client configuration:
   * 1. If window.__CLIENT_CONFIG__ is injected (standalone dist/<slug>.html), returns it directly.
   * 2. Otherwise fetches ./clients/<slug>.json with fallback to default client.
   */
  async function loadClientConfig(slugOverride) {
    if (!slugOverride && global.__CLIENT_CONFIG__) {
      return {
        config: global.__CLIENT_CONFIG__,
        slug: global.__CLIENT_CONFIG__.slug || DEFAULT_SLUG,
        fallbackUsed: false,
      };
    }

    const slug = slugOverride || getRequestedSlug(DEFAULT_SLUG);
    const tryFetch = async (targetSlug) => {
      const res = await fetch(`./clients/${encodeURIComponent(targetSlug)}.json`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`Cliente "${targetSlug}" não encontrado (HTTP ${res.status})`);
      return res.json();
    };

    try {
      const config = await tryFetch(slug);
      return { config, slug, fallbackUsed: false };
    } catch (err) {
      if (slug !== DEFAULT_SLUG) {
        const config = await tryFetch(DEFAULT_SLUG);
        return { config, slug: DEFAULT_SLUG, fallbackUsed: true, requestedSlug: slug };
      }
      throw err;
    }
  }

  global.WhiteLabelTheme = {
    DEFAULT_SLUG,
    applyTheme,
    renderEmblemSVG,
    getRequestedSlug,
    loadClientConfig,
    darkenHex,
  };
})(window);
