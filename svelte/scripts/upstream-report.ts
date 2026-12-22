// Lists what changed upstream between two refs and where each change lives in
// the Svelte port, as Markdown. Run from the repository root:
//
//   git fetch upstream main
//   node svelte/scripts/upstream-report.ts main upstream/main
//
// `src/registry/map.tsx` is one file upstream but a folder here, so its changes
// are reported per top-level declaration (component, hook, helper or type) and
// mapped to the Svelte file that holds it.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

const [base, head] = process.argv.slice(2);
if (!base || !head) {
	console.error("Usage: node svelte/scripts/upstream-report.ts <base> <head>");
	process.exit(1);
}

const MAP_TSX = "src/registry/map.tsx";
const SVELTE_MAP_DIR = "svelte/src/lib/registry/ui/map";
const SVELTE_BLOCKS_DIR = "svelte/src/lib/registry/blocks";

// React-only names, and names whose Svelte home isn't found by file name.
const DECLARATION_FILES: Record<string, string> = {
	useStableValue: "map.svelte",
	DefaultLoader: "map.svelte",
	MapProps: "map.svelte",
	MapRef: "map.svelte",
	useResolvedTheme: "resolved-theme.svelte.ts",
	MapContext: "context.ts",
	MapContextValue: "context.ts",
	useMap: "context.ts",
	useMapLib: "context.ts",
	MarkerContext: "context.ts",
	MarkerContextValue: "context.ts",
	useMarkerContext: "context.ts",
	DefaultMarkerIcon: "marker-content.svelte",
	positionClasses: "map-controls.svelte",
	RouteContext: "route-context.ts",
	RouteContextValue: "route-context.ts",
	useMapRoute: "route-context.ts",
};

// Upstream files outside map.tsx and the blocks folder that the port mirrors.
const OTHER_FILES: Record<string, string> = {
	"src/lib/use-world-data.ts": "svelte/src/lib/registry/lib/use-world-data.svelte.ts",
};

function git(...args: string[]) {
	return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function listFiles(dir: string): string[] {
	if (!existsSync(dir)) return [];
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name));
}

const svelteMapFiles = listFiles(SVELTE_MAP_DIR);
const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Svelte files that hold a declaration from upstream map.tsx. */
function svelteFilesFor(name: string): string[] {
	const mapped = DECLARATION_FILES[name];
	if (mapped) return [join(SVELTE_MAP_DIR, mapped)];

	// Components and their prop types: `MapRoute`, `MapRouteProps` → map-route.svelte
	const stem = squash(name.replace(/(Props|ContextValue)$/, ""));
	const byName = svelteMapFiles.filter(
		(file) => squash(basename(file).replace(/\.svelte(\.ts)?$|\.ts$/, "")) === stem
	);
	if (byName.length > 0) return byName;

	// Helpers, constants and types keep their names: find where they're defined.
	const definition = new RegExp(
		`(function|const|let|type|interface|class)\\s+${name}\\b|export\\s+type\\s+\\{[^}]*\\b${name}\\b`
	);
	const defined = svelteMapFiles.filter((file) => definition.test(readFileSync(file, "utf8")));
	if (defined.length > 0) return defined;

	return svelteMapFiles.filter((file) =>
		new RegExp(`\\b${name}\\b`).test(readFileSync(file, "utf8"))
	);
}

/** Changed line numbers in `head`'s version of a file (deletions map to the line after). */
function changedLines(file: string): number[] {
	const diff = git("diff", "-U0", `${base}...${head}`, "--", file);
	const lines: number[] = [];
	for (const match of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
		const start = Number(match[1]);
		const count = match[2] === undefined ? 1 : Number(match[2]);
		if (count === 0) lines.push(Math.max(1, start));
		for (let i = 0; i < count; i += 1) lines.push(start + i);
	}
	return lines;
}

/** Top-level declarations in `head`'s map.tsx that contain changed lines. */
function changedDeclarations(): string[] {
	let source: string;
	try {
		source = git("show", `${head}:${MAP_TSX}`);
	} catch {
		return [];
	}
	const declarations: { line: number; name: string }[] = [];
	source.split("\n").forEach((text, index) => {
		const match = text.match(
			/^(?:export\s+)?(?:async\s+)?(?:function|const|let|type|interface|class)\s+([A-Za-z_]\w*)/
		);
		if (match) declarations.push({ line: index + 1, name: match[1] });
	});

	const names = new Set<string>();
	for (const line of changedLines(MAP_TSX)) {
		let owner = "(imports and file header)";
		for (const declaration of declarations) {
			if (declaration.line > line) break;
			owner = declaration.name;
		}
		names.add(owner);
	}
	return [...names];
}

/** Svelte counterpart of an upstream block file, e.g. `page.tsx` → `page.svelte`. */
function blockCounterpart(file: string): string {
	const relative = file.slice("src/registry/blocks/".length);
	return join(SVELTE_BLOCKS_DIR, relative.replace(/\.tsx$/, ".svelte"));
}

const commits = git("log", "--format=- %h %s", `${base}..${head}`).trim();
const changed = git("diff", "--name-status", `${base}...${head}`)
	.trim()
	.split("\n")
	.filter(Boolean)
	.map((line) => {
		const [status, ...paths] = line.split("\t");
		return { status: status[0], path: paths[paths.length - 1] };
	});

const mirror: string[] = [];
const missing: string[] = [];
const shared: string[] = [];
const upstreamOnly: string[] = [];

for (const { status, path } of changed) {
	if (path === MAP_TSX) {
		for (const name of changedDeclarations()) {
			const files = name.startsWith("(") ? [] : svelteFilesFor(name);
			if (files.length > 0) {
				mirror.push(`- \`${MAP_TSX}\` → \`${name}\`: ${files.map((f) => `\`${f}\``).join(", ")}`);
			} else {
				missing.push(
					`- \`${MAP_TSX}\` → \`${name}\` (check imports/exports in \`${SVELTE_MAP_DIR}/index.ts\`, or port it)`
				);
			}
		}
	} else if (path === "src/registry/blocks/__index__.tsx") {
		// The docs site's block list. The port's demo routes stand in for it.
		upstreamOnly.push(`- \`${path}\``);
	} else if (path.startsWith("src/registry/blocks/")) {
		const target = blockCounterpart(path);
		if (status === "D") mirror.push(`- \`${path}\` was deleted → remove \`${target}\``);
		else if (existsSync(target)) mirror.push(`- \`${path}\` → \`${target}\``);
		else missing.push(`- \`${path}\` → expected \`${target}\``);
	} else if (path in OTHER_FILES) {
		mirror.push(`- \`${path}\` → \`${OTHER_FILES[path]}\``);
	} else if (path === "registry.json") {
		shared.push(
			"- `registry.json` → block items are derived from it by `svelte/scripts/build-registry.ts` (extend `DEPENDENCY_MAP` / `LIB_FILE_MAP` there for new React dependencies or lib files); mirror changes to the `map` item (dependencies, css) in `svelte/registry.json`"
		);
	} else if (path === "src/styles/globals.css") {
		shared.push(
			"- `src/styles/globals.css` → if `.maplibregl-*` rules changed, update the `css` of the `map` item in `svelte/registry.json` and `svelte/src/routes/layout.css`"
		);
	} else if (path === "package.json") {
		shared.push(
			"- `package.json` → if `maplibre-gl` changed major version, update `svelte/package.json` and `svelte/registry.json`"
		);
	} else {
		upstreamOnly.push(`- \`${path}\``);
	}
}

const section = (title: string, lines: string[], note = "") =>
	lines.length === 0 ? "" : `## ${title}\n\n${note}${lines.join("\n")}\n\n`;

process.stdout.write(
	`## Upstream commits\n\n${commits || "(none)"}\n\n` +
		section("Mirror in the Svelte port", mirror) +
		section(
			"No Svelte counterpart found",
			missing,
			"New or renamed upstream code: port it, or add a name to `DECLARATION_FILES` in `svelte/scripts/upstream-report.ts`.\n\n"
		) +
		section("Shared registry, CSS and dependencies", shared) +
		(upstreamOnly.length === 0
			? ""
			: `<details><summary>Upstream only, no Svelte change needed (${upstreamOnly.length})</summary>\n\n${upstreamOnly.join("\n")}\n\n</details>\n`)
);
