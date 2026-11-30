// Verifica los presupuestos de rendimiento sobre dist/ (tamaños en KB gzip).
// Uso: npm run build-prod && npm run check-budget
import {existsSync, readdirSync, readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {join} from "node:path";

const DIST = "dist";
const ASSETS = join(DIST, "assets");

// Objetivos de la fase 2 de docs/design/front-design-system.md (sección 6.1), con un margen de 5 KB en /auth y en el CSS
// para absorber las pantallas nuevas y los componentes base. Se endurecen de nuevo al terminar la migración del diseño.
const BUDGETS = {
    initialJs: 85,
    authJs: 115,
    homeJs: 195,
    pageChunk: 25,
    blockingCss: 55,
};

if (!existsSync(join(DIST, "index.html"))) {
    console.error("No existe dist/index.html. Ejecuta antes npm run build-prod.");
    process.exit(2);
}

const gzCache = new Map();
const gzKb = (file) => {
    if (!gzCache.has(file)) gzCache.set(file, gzipSync(readFileSync(join(ASSETS, file))).length / 1024);
    return gzCache.get(file);
};

const jsFiles = readdirSync(ASSETS).filter((f) => f.endsWith(".js"));

/** Importaciones estáticas de un chunk (import"./x.js" y from"./x.js"); excluye import("./x.js"). */
const staticImports = (file) => {
    const src = readFileSync(join(ASSETS, file), "utf8");
    const found = new Set();
    for (const m of src.matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) found.add(m[1]);
    return [...found];
};

const closure = (roots) => {
    const seen = new Set();
    const visit = (f) => {
        if (seen.has(f) || !existsSync(join(ASSETS, f))) return;
        seen.add(f);
        staticImports(f).forEach(visit);
    };
    roots.forEach(visit);
    return seen;
};

const sum = (files) => [...files].reduce((s, f) => s + gzKb(f), 0);

const html = readFileSync(join(DIST, "index.html"), "utf8");
const htmlAssets = (ext) =>
    [...html.matchAll(new RegExp(`(?:src|href)="/assets/([^"]+\\.${ext})"`, "g"))].map((m) => m[1]);

const initial = closure(htmlAssets("js"));
const chunkNamed = (prefix) => jsFiles.find((f) => f.startsWith(`${prefix}-`));
const scenario = (...prefixes) => {
    const files = prefixes.map(chunkNamed);
    if (files.some((f) => !f)) return undefined;
    return sum(new Set([...initial, ...closure(files)]));
};

const pageChunks = jsFiles
    .filter((f) => !f.startsWith("vendor-") && !initial.has(f))
    .map((f) => ({file: f, kb: gzKb(f)}))
    .sort((a, b) => b.kb - a.kb);

const cssKb = htmlAssets("css").reduce((s, f) => s + gzKb(f), 0);

const rows = [
    ["JS inicial (entry + estáticos)", sum(initial), BUDGETS.initialJs],
    ["JS /auth (login completo)", scenario("AuthPage"), BUDGETS.authJs],
    ["JS /home (MainLayout + HomeRouting)", scenario("MainLayout", "HomeRouting"), BUDGETS.homeJs],
    ["Mayor chunk de pantalla", pageChunks[0]?.kb, BUDGETS.pageChunk],
    ["CSS enlazado en index.html", cssKb, BUDGETS.blockingCss],
];

let failed = false;
for (const [name, value, limit] of rows) {
    if (value === undefined) {
        console.log(`?  ${name}: no se encontró el chunk`);
        failed = true;
        continue;
    }
    const ok = value <= limit;
    if (!ok) failed = true;
    console.log(`${ok ? "OK" : "XX"} ${name}: ${value.toFixed(1)} KB gz (límite ${limit})`);
}
console.log(`   Mayor chunk de pantalla: ${pageChunks[0]?.file}`);

const authFile = chunkNamed("AuthPage");
const layoutFile = chunkNamed("MainLayout");
const singleUse = ["vendor-motion", "vendor-date"];
for (const [label, file] of [["shell autenticado", layoutFile], ["login", authFile]]) {
    if (!file) continue;
    const hit = [...closure([file])].filter((f) => singleUse.some((p) => f.startsWith(p)));
    if (hit.length) {
        console.log(`XX vendors de un solo uso en el cierre estático de ${label}: ${hit.join(", ")}`);
        failed = true;
    }
}

process.exit(failed ? 1 : 0);
