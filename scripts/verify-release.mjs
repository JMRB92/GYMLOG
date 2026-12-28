import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const read = (file) => readFile(path.join(root, file), "utf8");
const fail = (message) => { throw new Error("[GYM LOG release] " + message); };
const [html, sw, manifest] = await Promise.all([read("index.html"), read("sw.js"), read("manifest.webmanifest").then(JSON.parse)]);

const titleVersion = html.match(/<title>GYM LOG ([0-9.]+)<\/title>/)?.[1];
const headerVersion = html.match(/class="version-tag" aria-label="Versión ([0-9.]+)">v([0-9.]+)<\/div>/);
if (!titleVersion || !headerVersion || headerVersion[1] !== titleVersion || headerVersion[2] !== titleVersion) {
  fail("La versión del título y la etiqueta de cabecera no coinciden.");
}
if ((html.match(/class="version-tag"/g) || []).length !== 1) fail("Debe existir una sola etiqueta de versión.");

if (manifest.version !== titleVersion || manifest.name !== `GYM LOG ${titleVersion}`) fail("La versión del manifiesto PWA no coincide con la versión de la aplicación.");
const cacheName = sw.match(/const CACHE='([^']+)'/)?.[1];
if (!cacheName || !cacheName.startsWith(`gymlog-production-v${titleVersion}-`) || !/-r\\d+-webp(?:-qr)?$/.test(cacheName)) fail("La caché PWA no corresponde a la versión visible o carece de revisión explícita.");

const shellSource = sw.match(/const SHELL=(\[[\s\S]*?\]);/)?.[1];
if (!shellSource) fail("No se pudo leer el inventario SHELL del Service Worker.");
if (/\bCORE\b/.test(sw) && !/\b(?:const|let|var)\s+CORE\b/.test(sw)) fail("El instalador referencia CORE sin declararlo.");
if (!/const CORE_SHELL=SHELL\.filter\(path=>!path\.endsWith\('\.webp'\)\|\|path==='\.\/gym-log-logo\.webp'\|\|path==='\.\/assets-gymlog247-qr\.webp'\)/.test(sw)) fail("El logotipo y el QR WebP deben instalarse en la caché principal junto al shell.");
if (!/cache\.addAll\(CORE_SHELL\.map\(path=>new Request\(path,\{cache:'reload'\}\)\)\)/.test(sw)) fail("El Service Worker debe precargar únicamente el inventario CORE_SHELL.");
const shell = [...shellSource.matchAll(/'([^']+)'/g)].map((match) => match[1]);
if (!shell.length) fail("El inventario SHELL está vacío.");

function normalize(value) {
  if (value.includes("${") || value.includes("}")) return null;
  if (/^(https?:|data:|blob:|mailto:|tel:|javascript:|#)/i.test(value)) return null;
  let pathname = value.split(/[?#]/, 1)[0].replace(/^\.\//, "").replace(/^\//, "");
  if (!pathname || pathname === ".") pathname = "index.html";
  return pathname;
}

const shellPaths = [...new Set(shell.map(normalize).filter(Boolean))];
async function walkFiles(directory) {
  const found = [];
  for (const entry of await readdir(path.join(root, directory), { withFileTypes: true })) {
    const relative = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await walkFiles(relative));
    else if (entry.isFile()) found.push(relative);
  }
  return found;
}
const catalogImages = (await walkFiles("assets/technogym")).filter((file) => /\.webp$/i.test(file)).sort();
let stretchingImages = [];
try { stretchingImages = (await walkFiles("assets/stretching")).filter((file) => /\.webp$/i.test(file)).sort(); }
catch { fail("Falta assets/stretching: se requieren exactamente 40 imágenes WebP originales."); }
if (stretchingImages.length !== 40) fail("El catálogo de estiramientos debe contener exactamente 40 imágenes WebP; encontradas: " + stretchingImages.length);

const htmlRefs = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1]).map(normalize).filter(Boolean);
const manifest = JSON.parse(await read("manifest.webmanifest"));
const manifestRefs = (manifest.icons || []).map((icon) => normalize(icon.src)).filter(Boolean);
const required = [...new Set(["index.html", "sw.js", "manifest.webmanifest", ...shellPaths, ...htmlRefs, ...manifestRefs, ...catalogImages, ...stretchingImages])];

const missing = [];
for (const file of required) {
  try {
    const info = await stat(path.join(root, file));
    if (!info.isFile()) missing.push(file + " (no es archivo)");
  } catch {
    missing.push(file);
  }
}
if (missing.length) fail("Faltan recursos locales: " + missing.join(", "));

const shellSet = new Set(shellPaths);
const shellExact = new Set(shell.map((value) => value.replace(/^\.\//, "")));
const criticalAssetRefs = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((value) => !value.includes("$"+"{") && !value.includes("}") && /\.(?:js|css)(?:\?|$)/i.test(value));
const mismatchedCacheKeys = criticalAssetRefs.filter((value) => !shellExact.has(value.replace(/^\.\//, "")));
if (mismatchedCacheKeys.length) fail("Las referencias de scripts/estilos no coinciden exactamente con las claves PWA: " + mismatchedCacheKeys.join(", "));
const uncachedCritical = htmlRefs.filter((file) => /\.(?:js|css)$/i.test(file) && !shellSet.has(file));
if (uncachedCritical.length) fail("Scripts/estilos críticos no incluidos en SHELL: " + [...new Set(uncachedCritical)].join(", "));

if (!html.includes('src="js/concurrent-merge.js?v=1"') || !shellSet.has("js/concurrent-merge.js")) {
  fail("El motor de concurrencia no está cargado y precargado por la PWA.");
}
if (!sw.includes("const DEFERRED_IMAGES=SHELL.filter(path=>path.endsWith('.webp')&&path!=='./gym-log-logo.webp'&&path!=='./assets-gymlog247-qr.webp')")) {
  fail("La política de imágenes diferidas no coincide con el inventario SHELL.");
}
if (sw.includes("TECHNOGYM_IMAGES")) fail("No se debe precargar masivamente el catálogo de imágenes.");
if (!sw.includes("url.href.startsWith(scopeUrl('./assets/'))&&url.pathname.endsWith('.webp')")) {
  fail("Falta la caché bajo demanda para imágenes locales del catálogo.");
}
if (sw.includes("caches.delete(") || sw.includes("cache.delete(")) fail("El Service Worker no debe borrar cachés ni expulsar imágenes.");
const executableSw = sw.replace(/^\s*\/\/.*$/gm, "");
if (/\b(?:indexedDB|localStorage|sessionStorage)\s*\./i.test(executableSw)) fail("El Service Worker no debe acceder al almacenamiento de datos del usuario.");

function classifyCache(file) {
  if (file.startsWith("assets/technogym/")) return "lazy-catalog-image";
  if (file.startsWith("assets/stretching/")) return "lazy-stretching-image";
  if (["gym-log-logo.webp", "assets-gymlog247-qr.webp"].includes(file)) return "core";
  return /\.webp$/i.test(file) ? "deferred-routine-image" : "core";
}

const resources = [];
for (const file of [...new Set([...shellPaths, ...catalogImages, ...stretchingImages])].sort()) {
  const bytes = await readFile(path.join(root, file));
  resources.push({
    path: file,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    cacheClass: classifyCache(file)
  });
}
for (const file of ["index.html", "sw.js"]) {
  const bytes = await readFile(path.join(root, file));
  if (!resources.some((item) => item.path === file)) {
    resources.push({
      path: file,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      cacheClass: "release-control"
    });
  }
}
resources.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

const output = {
  schemaVersion: 1,
  application: "GYM LOG",
  applicationVersion: titleVersion,
  serviceWorkerCache: cacheName,
  buildMode: "static-no-bundler",
  resourcePolicy: {
    coreResources: resources.filter((item) => item.cacheClass === "core").length,
    deferredRoutineImages: resources.filter((item) => item.cacheClass === "deferred-routine-image").length,
    lazyCatalogImages: resources.filter((item) => item.cacheClass === "lazy-catalog-image").length,
    lazyStretchImages: resources.filter((item) => item.cacheClass === "lazy-stretching-image").length,
    catalogImages: "cached on first request; not bulk-prefetched",
    stretchingImages: "warmed on first visit to Estiramientos for offline use"
  },
  resources
};
process.stdout.write(JSON.stringify(output, null, 2) + "\n");
