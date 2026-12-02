import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const sourceRoot = path.resolve("frontend/src");
const localeRoot = path.join(sourceRoot, "i18n/locales");
const sharedTypesFile = path.resolve("shared/src/types/directory.ts");
const locales = ["en", "de"];

function flatten(value, prefix = "", result = new Set()) {
  for (const [key, child] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) {
      flatten(child, fullKey, result);
    } else {
      result.add(fullKey);
    }
  }
  return result;
}

async function findTsxFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return findTsxFiles(entryPath);
      return entry.name.endsWith(".tsx") ? [entryPath] : [];
    }),
  );
  return nested.flat();
}

const localeKeys = new Map();
for (const locale of locales) {
  const contents = await readFile(path.join(localeRoot, `${locale}.json`), "utf8");
  localeKeys.set(locale, flatten(JSON.parse(contents)));
}

let hasErrors = false;
const englishKeys = localeKeys.get("en");
const germanKeys = localeKeys.get("de");

for (const key of englishKeys) {
  if (!germanKeys.has(key)) {
    console.error(`Missing German translation: ${key}`);
    hasErrors = true;
  }
}
for (const key of germanKeys) {
  if (!englishKeys.has(key)) {
    console.error(`Missing English translation: ${key}`);
    hasErrors = true;
  }
}

const sharedTypes = await readFile(sharedTypesFile, "utf8");
const wellKnownIds = sharedTypes.match(/export type WellKnownPrincipalNameId\s*=\s*([\s\S]*?);/);
if (!wellKnownIds) {
  throw new Error(`Could not find WellKnownPrincipalNameId in ${sharedTypesFile}`);
}
for (const [, id] of wellKnownIds[1].matchAll(/"([^"]+)"/g)) {
  const key = `gpo.wellKnownSids.${id}`;
  if (!englishKeys.has(key)) {
    console.error(`Missing locale key for well-known principal ID: ${key}`);
    hasErrors = true;
  }
}

const sourceFiles = await findTsxFiles(sourceRoot);
for (const file of sourceFiles) {
  const source = await readFile(file, "utf8");
  const referencedKeys = new Set(
    [...source.matchAll(/\bt\(\s*["']([^"']+)["']/g)].map(([, key]) => key),
  );
  for (const [, key] of source.matchAll(/["'](directory\.(?:type|scope|groupType)\.[\w]+)["']/g)) {
    referencedKeys.add(key);
  }
  for (const key of referencedKeys) {
    if (!englishKeys.has(key)) {
      console.error(`${path.relative(process.cwd(), file)}: missing locale key ${key}`);
      hasErrors = true;
    }
  }
}

if (hasErrors) process.exitCode = 1;
else console.log(`i18n check passed (${englishKeys.size} keys, ${sourceFiles.length} TSX files).`);
