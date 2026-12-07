// Builds the shadcn-svelte registry into `static/r/`.
//
// The `map` item's file list is generated from `src/lib/registry/ui/map/`, so
// porting a new upstream file only means adding it to that folder.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const registryPath = join(root, "registry.json");
const mapDir = "src/lib/registry/ui/map";

type RegistryFile = { path: string; type: string; target?: string };
type RegistryItem = { name: string; files: RegistryFile[] };

const registry = JSON.parse(readFileSync(registryPath, "utf8")) as { items: RegistryItem[] };

const mapItem = registry.items.find((item) => item.name === "map");
if (!mapItem) throw new Error("registry.json has no `map` item");

mapItem.files = readdirSync(join(root, mapDir))
	.filter((file) => /\.(svelte|ts)$/.test(file))
	.sort()
	.map((file) => ({ path: `${mapDir}/${file}`, type: "registry:ui" }));

writeFileSync(registryPath, `${JSON.stringify(registry, null, "\t")}\n`);

execFileSync("npx", ["shadcn-svelte", "registry", "build", "--output", "static/r"], {
	cwd: root,
	stdio: "inherit",
});
