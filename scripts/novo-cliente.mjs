#!/usr/bin/env node
/**
 * CLI White-Label — Gestão de Clientes e Build Standalone
 *
 * Comandos:
 *   node scripts/novo-cliente.mjs list
 *   node scripts/novo-cliente.mjs new <slug> [--nome "..."] [--atendente "..."] [--artesa "..."] [--whatsapp "..."] [--instagram "..."]
 *   node scripts/novo-cliente.mjs build <slug|--all>
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const CLIENTS_DIR = path.join(ROOT, "clients");
const ENGINE_DIR = path.join(ROOT, "engine");
const DIST_DIR = path.join(ROOT, "dist");
const REGISTRY_FILE = path.join(CLIENTS_DIR, "registry.json");
const TEMPLATE_FILE = path.join(CLIENTS_DIR, "modelo-empresa.json");

function sanitizeSlug(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(token);
    }
  }
  return { flags, positional };
}

function listClientFiles() {
  if (!fs.existsSync(CLIENTS_DIR)) return [];
  return fs
    .readdirSync(CLIENTS_DIR)
    .filter((f) => f.endsWith(".json") && f !== "registry.json")
    .sort();
}

function readClient(slug) {
  const filePath = path.join(CLIENTS_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Arquivo não encontrado: clients/${slug}.json`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function syncRegistry() {
  const files = listClientFiles();
  let defaultClient = "joice-flores";
  if (fs.existsSync(REGISTRY_FILE)) {
    try {
      const current = JSON.parse(fs.readFileSync(REGISTRY_FILE, "utf8"));
      if (current.defaultClient) defaultClient = current.defaultClient;
    } catch (_) {}
  }

  const clients = files.map((file) => {
    const slug = file.replace(/\.json$/, "");
    const cfg = JSON.parse(fs.readFileSync(path.join(CLIENTS_DIR, file), "utf8"));
    return {
      slug,
      name: (cfg.brand && cfg.brand.name) || slug,
      displayTitle: (cfg.brand && cfg.brand.displayTitle) || (cfg.brand && cfg.brand.name) || slug,
      instagram: (cfg.brand && cfg.brand.instagram) || "",
    };
  });

  fs.writeFileSync(
    REGISTRY_FILE,
    JSON.stringify({ defaultClient, clients }, null, 2) + "\n",
    "utf8"
  );
}

function cmdList() {
  const files = listClientFiles();
  if (files.length === 0) {
    console.log("Nenhum cliente encontrado em clients/.");
    return;
  }

  console.log("\nClientes configurados:\n");
  for (const file of files) {
    const slug = file.replace(/\.json$/, "");
    const cfg = JSON.parse(fs.readFileSync(path.join(CLIENTS_DIR, file), "utf8"));
    const distPath = path.join(DIST_DIR, `${slug}.html`);
    const built = fs.existsSync(distPath) ? "dist OK" : "sem build";
    console.log(
      `  • ${slug.padEnd(20)} | ${(cfg.brand?.displayTitle || cfg.brand?.name || slug).padEnd(38)} | WA: ${(cfg.contact?.whatsapp || "-").padEnd(15)} | [${built}]`
    );
  }
  console.log("");
}

function cmdNew(positional, flags) {
  const rawSlug = positional[0];
  const slug = sanitizeSlug(rawSlug);
  if (!slug) {
    console.error('Uso: node scripts/novo-cliente.mjs new <slug> [--nome "Empresa"] [--atendente "Nome"] [--whatsapp "5511999999999"]');
    process.exit(1);
  }

  const targetFile = path.join(CLIENTS_DIR, `${slug}.json`);
  if (fs.existsSync(targetFile) && !flags.force) {
    console.error(`Já existe um cliente com slug "${slug}" em clients/${slug}.json. Use --force para sobrescrever.`);
    process.exit(1);
  }

  const template = JSON.parse(fs.readFileSync(TEMPLATE_FILE, "utf8"));
  const nome = flags.nome || slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  const atendente = flags.atendente || template.agent.name;
  const artesa = flags.artesa || flags.responsavel || template.brand.artisan;
  const instagram = flags.instagram
    ? flags.instagram.startsWith("@")
      ? flags.instagram
      : `@${flags.instagram}`
    : `@${slug.replace(/[^a-z0-9._]/g, "")}`;
  const whatsapp = String(flags.whatsapp || template.contact.whatsapp).replace(/\D/g, "");

  template.slug = slug;
  template.brand.name = nome;
  template.brand.displayTitle = `${nome} - Atendente ${atendente}`;
  template.brand.instagram = instagram;
  template.brand.instagramUrl = `https://www.instagram.com/${instagram.replace(/^@/, "")}/`;
  template.brand.artisan = artesa;
  template.agent.name = atendente;
  template.agent.greeting = `Oi! Eu sou a ${atendente}, atendente da ${nome} ✨\n\nPor aqui, montamos seu briefing personalizado e enviamos tudo organizado para o WhatsApp.\n\nComo posso te ajudar hoje?`;
  template.contact.whatsapp = whatsapp;
  template.contact.whatsappDisplay = flags.whatsappDisplay || whatsapp;
  template.contact.directWhatsappMessage = `Olá! Vim pelo atendimento da ${atendente} (${instagram}) e gostaria de conversar sobre um projeto sob encomenda.`;

  fs.writeFileSync(targetFile, JSON.stringify(template, null, 2) + "\n", "utf8");
  syncRegistry();

  console.log(`\n✅ Cliente criado: clients/${slug}.json`);
  console.log(`   • Página dinâmica: index.html?cliente=${slug}`);
  console.log(`   • Editar no Studio: studio.html?cliente=${slug}`);
  console.log(`   • Gerar standalone: node scripts/novo-cliente.mjs build ${slug}\n`);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeInlineJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function buildOne(slug) {
  const cfg = readClient(slug);
  const css = fs.readFileSync(path.join(ENGINE_DIR, "styles.css"), "utf8");
  const themeJs = fs.readFileSync(path.join(ENGINE_DIR, "theme.js"), "utf8");
  const chatJs = fs.readFileSync(path.join(ENGINE_DIR, "chat-engine.js"), "utf8");

  const title = (cfg.brand && (cfg.brand.displayTitle || cfg.brand.name)) || slug;
  const desc = `${title} — ${(cfg.brand && cfg.brand.tagline) || "Atendimento personalizado sob encomenda"}`;
  const themeColor = (cfg.theme && cfg.theme.primary) || "#661748";

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}" />
  <meta name="theme-color" content="${escapeHtml(themeColor)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
${css}
  </style>
</head>
<body class="wl-client-page">
  <div class="wl-app-frame" id="wl-app"></div>
  <script>window.__CLIENT_CONFIG__ = ${safeInlineJson(cfg)};</script>
  <script>
${themeJs}
  </script>
  <script>
${chatJs}
  </script>
  <script>
    (function bootStandalone() {
      var mountEl = document.getElementById("wl-app");
      var cfg = window.__CLIENT_CONFIG__;
      window.WhiteLabelTheme.applyTheme(cfg, document.documentElement, { updateDocument: true });
      new window.WhiteLabelChat(mountEl, cfg, {
        applyThemeToContainer: false,
        updateDocument: true,
      });
    })();
  </script>
</body>
</html>
`;

  fs.mkdirSync(DIST_DIR, { recursive: true });
  const outPath = path.join(DIST_DIR, `${slug}.html`);
  fs.writeFileSync(outPath, html, "utf8");
  const kb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
  console.log(`✅ Build standalone gerado: dist/${slug}.html (${kb} KB)`);
}

function cmdBuild(positional, flags) {
  if (flags.all || positional[0] === "--all") {
    const files = listClientFiles();
    files.forEach((f) => buildOne(f.replace(/\.json$/, "")));
    return;
  }

  const slug = sanitizeSlug(positional[0] || "joice-flores");
  buildOne(slug);
}

function printHelp() {
  console.log(`
CLI White-Label — Agentes de Atendimento

Uso:
  node scripts/novo-cliente.mjs list
  node scripts/novo-cliente.mjs new <slug> [--nome "Empresa"] [--atendente "Nome"] [--artesa "Responsável"] [--whatsapp "5511999999999"] [--instagram "@perfil"]
  node scripts/novo-cliente.mjs build <slug>
  node scripts/novo-cliente.mjs build --all
`);
}

const [, , command, ...rest] = process.argv;
const { flags, positional } = parseFlags(rest);

try {
  if (command === "list") {
    cmdList();
  } else if (command === "new") {
    cmdNew(positional, flags);
  } else if (command === "build") {
    cmdBuild(positional, flags);
  } else {
    printHelp();
  }
} catch (err) {
  console.error(`\n❌ Erro: ${err.message}\n`);
  process.exit(1);
}
