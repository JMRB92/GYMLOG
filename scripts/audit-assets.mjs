import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const textExtensions = new Set([".html",".js",".mjs",".css",".json",".webmanifest",".yml",".yaml",".py",".md",".txt",".toml",".sh"]);
const imageExtensions = new Set([".png",".jpg",".jpeg",".webp",".gif",".avif",".svg"]);
const dynamicDirectories = [
  "assets/review-exercises/",
  "assets/technogym-illustrations/",
  "assets/technogym/",
  "assets/stretching/",
  "assets/exercises/"
];

async function walk(dir, relative = "") {
  const entries = await readdir(path.join(root, dir), { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const rel = path.posix.join(relative, entry.name);
    const full = path.join(root, rel);
    if (entry.isDirectory()) result.push(...await walk(rel, rel));
    else if (entry.isFile()) result.push(rel);
  }
  return result;
}

const files = await walk(".");
const textFiles = files.filter(file => textExtensions.has(path.extname(file).toLowerCase()));
const corpus = (await Promise.all(textFiles.map(file => readFile(path.join(root,file),"utf8").catch(()=> "")))).join("\n");
const images = files.filter(file => imageExtensions.has(path.extname(file).toLowerCase()));
const direct = [], dynamic = [], candidates = [];
let totalBytes = 0;
for (const file of images) {
  const bytes = (await stat(path.join(root,file))).size;
  totalBytes += bytes;
  const normalized = file.replaceAll("\\","/");
  const basename = path.posix.basename(normalized);
  if (corpus.includes(normalized) || (normalized.split("/").length === 1 && corpus.includes(basename))) {
    direct.push({ path: normalized, bytes });
    continue;
  }
  const dynamicPrefix = dynamicDirectories.find(prefix => normalized.startsWith(prefix) && corpus.includes(prefix));
  if (dynamicPrefix) {
    dynamic.push({ path: normalized, bytes, matchedPrefix: dynamicPrefix });
    continue;
  }
  candidates.push({ path: normalized, bytes, reason: "No direct path or known dynamic-directory reference found; manual review required." });
}
const report = {
  generatedAt: new Date().toISOString(),
  imageCount: images.length,
  totalBytes,
  directReferenceCount: direct.length,
  dynamicReferenceCount: dynamic.length,
  candidateCount: candidates.length,
  dynamicDirectories,
  candidates: candidates.sort((a,b)=>b.bytes-a.bytes || a.path.localeCompare(b.path))
};
console.log(JSON.stringify(report,null,2));
