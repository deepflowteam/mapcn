// Builds the shadcn-svelte registry into `static/r/`.
//
// `registry.json` is generated: the `map` item's files come from
// `src/lib/registry/ui/map/`, and the block items are derived from upstream's
// `../registry.json` (title, description, categories, meta, dependencies),
// with each block's files taken from `src/lib/registry/blocks/<name>/`. So
// porting an upstream change only means changing the Svelte sources.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const registryPath = join(root, "registry.json");
const upstreamRegistryPath = join(root, "..", "registry.json");
const mapDir = "src/lib/registry/ui/map";
const blocksDir = "src/lib/registry/blocks";

/** Where the `map` item is served; blocks depend on it by URL. */
const MAP_ITEM_URL =
	"https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/static/r/map.json";

/** React dependencies → their Svelte counterparts. */
const DEPENDENCY_MAP: Record<string, string[]> = {
	"lucide-react": ["@lucide/svelte"],
	"next-themes": ["mode-watcher"],
	recharts: ["layerchart", "d3-shape"],
	shadcn: ["shadcn-svelte@^1.8.2"],
};

/** Type packages the Svelte counterparts of a React dependency need. */
const DEV_DEPENDENCY_MAP: Record<string, string[]> = {
	recharts: ["@types/d3-shape"],
};

/** CSS at-rules in upstream items → their Svelte counterparts. */
const CSS_MAP: Record<string, string> = {
	'@import "shadcn/tailwind.css"': '@import "shadcn-svelte/tailwind.css"',
};

/** React-only files → their Svelte counterparts, by upstream path. */
const LIB_FILE_MAP: Record<string, string> = {
	"src/lib/use-world-data.ts": "src/lib/registry/lib/use-world-data.svelte.ts",
};

type RegistryFile = { path: string; type: string; target?: string };
type RegistryItem = {
	name: string;
	type: string;
	title?: string;
	description?: string;
	dependencies?: string[];
	devDependencies?: string[];
	css?: Record<string, unknown>;
	registryDependencies?: string[];
	files: RegistryFile[];
	categories?: string[];
	meta?: Record<string, unknown>;
	[key: string]: unknown;
};
type Registry = { items: RegistryItem[]; [key: string]: unknown };

function listFiles(dir: string): string[] {
	return readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile() && /\.(svelte|ts)$/.test(entry.name))
		.map((entry) => relative(root, join(entry.parentPath, entry.name)))
		.sort();
}

/** `shadcn@^4.24.1` → `shadcn`; scoped names keep their leading `@`. */
function packageName(dependency: string) {
	const at = dependency.lastIndexOf("@");
	return at > 0 ? dependency.slice(0, at) : dependency;
}

function svelteDependencies(dependencies: string[] = []) {
	const mapped = dependencies.flatMap(
		(dependency) => DEPENDENCY_MAP[packageName(dependency)] ?? [dependency]
	);
	return [...new Set(mapped)];
}

function blockItem(upstream: RegistryItem): RegistryItem | null {
	const dir = `${blocksDir}/${upstream.name}`;
	if (!existsSync(join(root, dir))) return null;

	// The route the block installs to, from upstream's `app/<route>/page.tsx`.
	const pageTarget = upstream.files.find((file) => file.type === "registry:page")?.target;
	const route = pageTarget?.match(/^app\/(.+)\/page\.tsx$/)?.[1] ?? upstream.name;

	const files: RegistryFile[] = listFiles(dir).map((path) => {
		const inBlock = path.slice(dir.length + 1);
		const target = inBlock === "page.svelte" ? "+page.svelte" : inBlock;
		return { path, type: "registry:page", target: `${route}/${target}` };
	});
	for (const file of upstream.files) {
		const lib = LIB_FILE_MAP[file.path];
		if (lib) files.push({ path: lib, type: "registry:lib" });
	}

	const devDependencies = (upstream.dependencies ?? []).flatMap(
		(dependency) => DEV_DEPENDENCY_MAP[packageName(dependency)] ?? []
	);

	return {
		name: upstream.name,
		type: upstream.type,
		title: upstream.title,
		description: upstream.description,
		dependencies: svelteDependencies(upstream.dependencies),
		...(devDependencies.length > 0 && { devDependencies }),
		registryDependencies: (upstream.registryDependencies ?? []).map((dependency) =>
			dependency === "@mapcn/map" ? MAP_ITEM_URL : dependency
		),
		files,
		...(upstream.css && {
			css: Object.fromEntries(
				Object.entries(upstream.css).map(([rule, body]) => [CSS_MAP[rule] ?? rule, body])
			),
		}),
		...(upstream.categories && { categories: upstream.categories }),
		...(upstream.meta && { meta: upstream.meta }),
	};
}

const registry = JSON.parse(readFileSync(registryPath, "utf8")) as Registry;
const upstream = JSON.parse(readFileSync(upstreamRegistryPath, "utf8")) as Registry;

const mapItem = registry.items.find((item) => item.name === "map");
if (!mapItem) throw new Error("registry.json has no `map` item");
mapItem.files = listFiles(mapDir).map((path) => ({ path, type: "registry:ui" }));

const blocks: RegistryItem[] = [];
const unported: string[] = [];
for (const item of upstream.items) {
	if (item.type !== "registry:block") continue;
	const block = blockItem(item);
	if (block) blocks.push(block);
	else unported.push(item.name);
}
registry.items = [mapItem, ...blocks];

writeFileSync(registryPath, `${JSON.stringify(registry, null, "\t")}\n`);
if (unported.length > 0) {
	console.warn(`Upstream blocks without a Svelte port (skipped): ${unported.join(", ")}`);
}

execFileSync("npx", ["shadcn-svelte", "registry", "build", "--output", "static/r"], {
	cwd: root,
	stdio: "inherit",
});
