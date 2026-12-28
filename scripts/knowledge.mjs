#!/usr/bin/env node
/**
 * Automação local de conhecimento: Graphify (AST local) + Obsidian Vault.
 * - Não usa APIs pagas nem envia código para serviços externos.
 * - Atualiza apenas blocos delimitados <!-- AUTO:START nome --> ... <!-- AUTO:END nome -->.
 * - Funciona graciosamente mesmo se Graphify ou Obsidian não estiverem configurados.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const LOCAL_CONFIG_PATH = path.join(ROOT, ".knowledge.local.json");
const GRAPH_DIR = path.join(ROOT, "graphify-out");
const GRAPH_JSON = path.join(GRAPH_DIR, "graph.json");

const command = process.argv[2] || "status";

function readJsonSafe(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function readTextSafe(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function loadConfig() {
  const local = readJsonSafe(LOCAL_CONFIG_PATH) || {};
  const defaultVault = path.resolve(ROOT, "..", "Fidelidade Digital SaaS");
  return {
    vaultPath: process.env.OBSIDIAN_VAULT_PATH || local.vaultPath || (fs.existsSync(defaultVault) ? defaultVault : null),
    graphifyBin: process.env.GRAPHIFY_BIN || local.graphifyBin || "graphify",
  };
}

function checkGraphify(bin) {
  const res = spawnSync(bin, ["--version"], { encoding: "utf8" });
  if (res.status === 0) {
    return { available: true, version: (res.stdout || res.stderr).trim() };
  }
  return { available: false, version: null };
}

function replaceAutoBlock(filePath, blockName, newContent) {
  if (!fs.existsSync(filePath)) return { updated: false, reason: "missing" };
  const raw = fs.readFileSync(filePath, "utf8");
  const startTag = `<!-- AUTO:START ${blockName} -->`;
  const endTag = `<!-- AUTO:END ${blockName} -->`;
  const startIdx = raw.indexOf(startTag);
  const endIdx = raw.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return { updated: false, reason: "no-markers" };
  }
  const before = raw.slice(0, startIdx + startTag.length);
  const after = raw.slice(endIdx);
  const next = `${before}\n${newContent.trim()}\n${after}`;
  if (next === raw) return { updated: false, reason: "unchanged" };
  fs.writeFileSync(filePath, next, "utf8");
  return { updated: true, reason: "ok" };
}

function buildGraphSummary() {
  const graph = readJsonSafe(GRAPH_JSON);
  if (!graph) {
    return {
      summary: "_Grafo ainda não gerado. Execute `pnpm knowledge:update`._",
      modules: "_Grafo ainda não gerado._",
      deps: "_Grafo ainda não gerado._",
    };
  }
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph.links)
    ? graph.links
    : Array.isArray(graph.edges)
      ? graph.edges
      : [];

  const byFile = new Map();
  const degree = new Map();
  for (const n of nodes) {
    const file = n.source_file || n.file || n.path || "";
    if (file) {
      const norm = String(file).replace(/\\/g, "/");
      const dir = norm.includes("/") ? norm.split("/").slice(0, 2).join("/") : "raiz";
      byFile.set(dir, (byFile.get(dir) || 0) + 1);
    }
    degree.set(n.id, 0);
  }
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) || 0) + 1);
    degree.set(e.target, (degree.get(e.target) || 0) + 1);
  }
  const topNodes = [...nodes]
    .map((n) => ({ label: n.label || n.name || n.id, file: n.source_file || "", deg: degree.get(n.id) || 0 }))
    .sort((a, b) => b.deg - a.deg)
    .slice(0, 12);

  const now = new Date().toISOString().slice(0, 16).replace("T", " ");
  const summary = [
    `- **Atualizado em:** ${now} UTC`,
    `- **Nós:** ${nodes.length}`,
    `- **Arestas:** ${edges.length}`,
    `- **Fonte:** \`graphify-out/graph.json\` (AST local, sem API externa)`,
    "",
    "### Principais nós conectados (hubs)",
    ...topNodes.map((n) => `- \`${n.label}\` (${n.deg} conexões)${n.file ? ` — \`${String(n.file).replace(/\\/g, "/")}\`` : ""}`),
  ].join("\n");

  const sortedDirs = [...byFile.entries()].sort((a, b) => b[1] - a[1]);
  const modules = sortedDirs.length
    ? [
        "| Diretório / Módulo | Nós |",
        "| --- | ---: |",
        ...sortedDirs.map(([d, c]) => `| \`${d}\` | ${c} |`),
      ].join("\n")
    : "_Nenhum módulo mapeado ainda._";

  const pkg = readJsonSafe(path.join(ROOT, "package.json")) || {};
  const depsCount = Object.keys(pkg.dependencies || {}).length;
  const devDepsCount = Object.keys(pkg.devDependencies || {}).length;
  const deps = [
    `- **Dependências de produção:** ${depsCount}`,
    `- **Dependências de desenvolvimento:** ${devDepsCount}`,
    `- **Arestas internas mapeadas pelo Graphify:** ${edges.length}`,
  ].join("\n");

  return { summary, modules, deps };
}

function buildPackagesMarkdown() {
  const pkg = readJsonSafe(path.join(ROOT, "package.json"));
  if (!pkg) return "_package.json não encontrado._";
  const prod = Object.entries(pkg.dependencies || {}).sort();
  const dev = Object.entries(pkg.devDependencies || {}).sort();
  return [
    "### Produção",
    "| Pacote | Versão |",
    "| --- | --- |",
    ...prod.map(([k, v]) => `| \`${k}\` | \`${v}\` |`),
    "",
    "### Desenvolvimento",
    "| Pacote | Versão |",
    "| --- | --- |",
    ...dev.map(([k, v]) => `| \`${k}\` | \`${v}\` |`),
  ].join("\n");
}

function cmdInit() {
  const cfg = loadConfig();
  if (!fs.existsSync(LOCAL_CONFIG_PATH)) {
    fs.writeFileSync(
      LOCAL_CONFIG_PATH,
      JSON.stringify(
        {
          vaultPath: cfg.vaultPath || "",
          graphifyBin: cfg.graphifyBin,
          note: "Arquivo local privado — ignorado pelo Git.",
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );
    console.log("Criado .knowledge.local.json (ignorado pelo Git).");
  } else {
    console.log(".knowledge.local.json já existe.");
  }
  const g = checkGraphify(cfg.graphifyBin);
  console.log(`Graphify: ${g.available ? `OK (${g.version})` : "indisponível (opcional)"}`);
  console.log(`Obsidian Vault: ${cfg.vaultPath && fs.existsSync(cfg.vaultPath) ? "OK" : "não encontrado (configure vaultPath em .knowledge.local.json)"}`);
}

function cmdUpdate() {
  const cfg = loadConfig();
  const g = checkGraphify(cfg.graphifyBin);
  if (!g.available) {
    console.log("Graphify indisponível — pulando atualização do grafo sem erro.");
    return;
  }
  const args = fs.existsSync(GRAPH_JSON)
    ? ["update", ".", "--force"]
    : ["extract", ".", "--code-only"];
  console.log(`Executando: ${cfg.graphifyBin} ${args.join(" ")}`);
  const res = spawnSync(cfg.graphifyBin, args, {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (res.status !== 0 && args[0] === "update") {
    console.log("Fallback para extração local completa (--code-only)...");
    const fb = spawnSync(cfg.graphifyBin, ["extract", ".", "--code-only"], {
      cwd: ROOT,
      stdio: "inherit",
    });
    if (fb.status !== 0) {
      console.warn("Aviso: Graphify retornou código", fb.status);
    }
  }
}

function cmdStatus() {
  const cfg = loadConfig();
  const g = checkGraphify(cfg.graphifyBin);
  const graph = readJsonSafe(GRAPH_JSON);
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes.length : 0;
  const edges = Array.isArray(graph?.links)
    ? graph.links.length
    : Array.isArray(graph?.edges)
      ? graph.edges.length
      : 0;
  const vaultOk = Boolean(cfg.vaultPath && fs.existsSync(cfg.vaultPath));
  console.log("=== Knowledge Status ===");
  console.log(`Graphify CLI : ${g.available ? g.version : "indisponível"}`);
  console.log(`Graph JSON   : ${graph ? `${nodes} nós, ${edges} arestas` : "não gerado"}`);
  console.log(`Obsidian     : ${vaultOk ? "configurado" : "não encontrado"}`);
  console.log(`docs/STATUS  : ${fs.existsSync(path.join(ROOT, "docs/STATUS.md")) ? "OK" : "ausente"}`);
  console.log(`docs/HANDOFF : ${fs.existsSync(path.join(ROOT, "docs/HANDOFF.md")) ? "OK" : "ausente"}`);
}

function cmdSync() {
  const cfg = loadConfig();
  if (!cfg.vaultPath || !fs.existsSync(cfg.vaultPath)) {
    console.log("Vault Obsidian não configurado/encontrado — sincronização pulada sem erro.");
    return;
  }
  const graphData = buildGraphSummary();
  const statusMd = readTextSafe(path.join(ROOT, "docs/STATUS.md")) || "_docs/STATUS.md ausente._";
  const tasksMd = readTextSafe(path.join(ROOT, "docs/TASKS.md")) || "_docs/TASKS.md ausente._";
  const handoffMd = readTextSafe(path.join(ROOT, "docs/HANDOFF.md")) || "_docs/HANDOFF.md ausente._";
  const changelogMd = readTextSafe(path.join(ROOT, "CHANGELOG.md")) || "_CHANGELOG.md ausente._";
  const packagesMd = buildPackagesMarkdown();

  const targets = [
    ["00 - Dashboard/Status Atual.md", "status", statusMd],
    ["00 - Dashboard/Proximas Tarefas.md", "tasks", tasksMd],
    ["03 - Desenvolvimento/Dependencias.md", "packages", packagesMd],
    ["07 - Agentes/Handoff.md", "handoff", handoffMd],
    ["08 - Graphify/Mapa do Projeto.md", "graph-summary", graphData.summary],
    ["08 - Graphify/Modulos.md", "modules", graphData.modules],
    ["08 - Graphify/Dependencias.md", "dependencies", graphData.deps],
    ["09 - Historico/Changelog.md", "changelog", changelogMd],
  ];

  let updatedCount = 0;
  let unchanged = 0;
  for (const [rel, block, content] of targets) {
    const abs = path.join(cfg.vaultPath, rel);
    const res = replaceAutoBlock(abs, block, content);
    console.log(`${res.updated ? "UPDATED" : res.reason.toUpperCase()} — ${rel} [${block}]`);
    if (res.updated) updatedCount++;
    else if (res.reason === "unchanged") unchanged++;
  }
  const ok = updatedCount + unchanged;
  console.log(`Blocos válidos: ${ok}/${targets.length}. Atualizados: ${updatedCount}. Sem mudança: ${unchanged}.`);
  if (ok !== targets.length) process.exitCode = 1;
}

if (command === "init") cmdInit();
else if (command === "update") cmdUpdate();
else if (command === "status") cmdStatus();
else if (command === "sync") cmdSync();
else {
  console.error("Uso: node scripts/knowledge.mjs <init|update|status|sync>");
  process.exit(1);
}
