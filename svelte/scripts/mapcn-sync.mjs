#!/usr/bin/env node
/**
 * Installs or updates the mapcn map components in a shadcn-svelte project,
 * into a folder of your choice. Copy it into the project and run it from the
 * folder that holds `components.json`:
 *
 *   curl -fsSL https://raw.githubusercontent.com/deepflowteam/mapcn/main/svelte/scripts/mapcn-sync.mjs -o scripts/mapcn.mjs
 *   node scripts/mapcn.mjs [ref]        # or bun scripts/mapcn.mjs [ref]
 *
 * - ref: a branch, tag or commit of deepflowteam/mapcn (default main). The
 *   commit installed is written to `<folder>/.version`.
 * - The files go to `<components alias>/mapcn/` (`--name` changes the folder
 *   name, `--dir` the components folder). That folder is deleted and written
 *   again, so a file removed upstream does not linger: keep your own
 *   extensions outside it.
 * - The registry placeholders (`$UTILS$`, ...) become the aliases of
 *   `components.json`.
 * - npm packages are added when missing or raised when installed below the
 *   version the map needs, with the project's package manager; a newer version
 *   you have is left alone.
 * - The MapLibre popup and attribution styles go to the stylesheet of
 *   `components.json`, between `mapcn:start` and `mapcn:end` comments, which
 *   are rewritten on every run. They are scoped to the map's container
 *   (`[data-slot="map"]`), so other MapLibre maps in the project keep their
 *   own popup styles.
 *
 * Options: `--dir <path>` sets the components folder when the alias cannot be
 * resolved; `--name <folder>` the folder name (default mapcn); `--registry
 * <url|file>` reads the item from elsewhere (tests); `--no-deps-install`
 * skips the npm packages.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO = "deepflowteam/mapcn";
const ITEM_PATH = "svelte/static/r/map.json";
const cwd = process.cwd();

const args = process.argv.slice(2);
const option = (name) => {
	const i = args.indexOf(name);
	if (i < 0) return undefined;
	const value = args[i + 1];
	args.splice(i, 2);
	return value;
};
const flag = (name) => {
	const i = args.indexOf(name);
	if (i >= 0) args.splice(i, 1);
	return i >= 0;
};
if (args.includes("--help") || args.includes("-h")) {
	console.log(
		"usage: mapcn [ref] [--dir <components folder>] [--name <folder>] [--registry <url|file>] [--no-deps-install]"
	);
	process.exit(0);
}
const dirOption = option("--dir");
const name = option("--name") ?? "mapcn";
const registryOption = option("--registry");
const skipDeps = flag("--no-deps-install");
const ref = args[0] ?? "main";

const fail = (message) => {
	console.error(`mapcn: ${message}`);
	process.exit(1);
};
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const configFile = path.join(cwd, "components.json");
if (!fs.existsSync(configFile))
	fail("no components.json here: run it from your shadcn-svelte project");
const config = readJson(configFile);
const aliases = config.aliases ?? {};
const pkgFile = path.join(cwd, "package.json");
const pkg = fs.existsSync(pkgFile) ? readJson(pkgFile) : {};

/** The folder `<prefix><rest>` maps to through an exports/imports map. */
const throughMap = (map, prefix, rest) => {
	if (!map) return null;
	const want = `${prefix}${rest}/`;
	for (const [key, value] of Object.entries(map)) {
		const target = [value]
			.flat()
			.map((t) => (typeof t === "string" ? t : t?.default))
			.find((t) => typeof t === "string" && t.includes("*"));
		if (!key.includes("*") || !target) continue;
		const keyPrefix = key.split("*")[0];
		if (!want.startsWith(keyPrefix)) continue;
		return path.join(cwd, target.split("*")[0], want.slice(keyPrefix.length));
	}
	return null;
};

/**
 * The folder an import alias points to: `$lib/...` is `src/lib/...` (the
 * SvelteKit default); `#...` goes through the `imports` map of package.json
 * (SvelteKit 3); a self reference `<package name>/<sub>` goes through its
 * `exports` map (a workspace UI package).
 */
const aliasDir = (alias) => {
	if (!alias) return null;
	if (alias === "$lib" || alias.startsWith("$lib/"))
		return path.join(cwd, "src/lib", alias.slice("$lib".length));
	if (alias.startsWith("#"))
		return (
			throughMap(pkg.imports, "#", alias.slice(1)) ??
			(alias === "#lib" || alias.startsWith("#lib/")
				? path.join(cwd, "src/lib", alias.slice("#lib".length))
				: null)
		);
	if (pkg.name && alias.startsWith(`${pkg.name}/`))
		return throughMap(pkg.exports, "./", alias.slice(pkg.name.length + 1));
	return null;
};

const componentsDir = dirOption ? path.resolve(cwd, dirOption) : aliasDir(aliases.components);
if (!componentsDir)
	fail(`cannot resolve the components alias "${aliases.components}"; pass --dir <folder>`);

const fetchJson = async (url) => {
	const res = await fetch(url, { headers: { "User-Agent": "mapcn-sync" } });
	if (!res.ok) fail(`${url}: HTTP ${res.status}`);
	return res.json();
};

let item;
let version;
if (registryOption) {
	item = /^https?:/.test(registryOption)
		? await fetchJson(registryOption)
		: readJson(path.resolve(cwd, registryOption));
	version = registryOption;
} else {
	const { sha } = await fetchJson(`https://api.github.com/repos/${REPO}/commits/${ref}`);
	item = await fetchJson(`https://raw.githubusercontent.com/${REPO}/${sha}/${ITEM_PATH}`);
	version = `${REPO}@${sha}`;
}

// 1. Files: the folder is written from scratch. Targets are `map/<file>`.
const withAliases = (content) =>
	Object.entries(aliases).reduce(
		(text, [key, alias]) => text.replaceAll(`$${key.toUpperCase()}$`, alias),
		content
	);
const rootDir = path.join(componentsDir, name);
fs.rmSync(rootDir, { recursive: true, force: true });
for (const file of item.files) {
	const target = path.join(rootDir, file.target.split("/").slice(1).join("/"));
	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, withAliases(file.content));
}
fs.writeFileSync(path.join(rootDir, ".version"), `${version}\n`);
console.log(`mapcn: ${item.files.length} files from ${version} in ${path.relative(cwd, rootDir)}`);

// 2. npm packages that are missing, or installed below the version the map
// needs; any newer version you have is kept.
const packageManager = (() => {
	for (let dir = cwd; ; dir = path.dirname(dir)) {
		const has = (file) => fs.existsSync(path.join(dir, file));
		if (has("bun.lock") || has("bun.lockb")) return ["bun", "add"];
		if (has("pnpm-lock.yaml")) return ["pnpm", "add"];
		if (has("yarn.lock")) return ["yarn", "add"];
		if (has("package-lock.json")) return ["npm", "install"];
		if (path.dirname(dir) === dir) return ["npm", "install"];
	}
})();
const run = (command) => {
	console.log(`$ ${command.join(" ")}`);
	const [cmd, ...rest] = command;
	const result = spawnSync(cmd, rest, { cwd, stdio: "inherit" });
	if (result.status !== 0) fail(`${command.join(" ")} exited with ${result.status}`);
};
const have = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
const nameOf = (dep) => {
	const at = dep.lastIndexOf("@");
	return at > 0 ? dep.slice(0, at) : dep;
};
const versionOf = (range) => {
	const parts = (range?.match(/\d+(\.\d+){0,2}/)?.[0] ?? "").split(".").filter(Boolean);
	return parts.length ? [0, 1, 2].map((i) => Number(parts[i] ?? 0)) : [];
};
const below = (a, b) => {
	for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] < b[i];
	return false;
};
/** The version installed for `name`, from the nearest node_modules. */
const installedVersion = (dep) => {
	for (let dir = cwd; ; dir = path.dirname(dir)) {
		const file = path.join(dir, "node_modules", dep, "package.json");
		if (fs.existsSync(file)) return readJson(file).version;
		if (path.dirname(dir) === dir) return null;
	}
};
const needed = (deps = []) =>
	deps.filter((dep) => {
		const depName = nameOf(dep);
		if (!have[depName]) return true;
		const need = versionOf(dep.slice(depName.length + 1));
		const got = versionOf(installedVersion(depName) ?? have[depName]);
		return need.length === 3 && got.length === 3 && below(got, need);
	});
const neededDeps = needed(item.dependencies);
const neededDevDeps = needed(item.devDependencies);
if (!skipDeps) {
	if (neededDeps.length) run([...packageManager, ...neededDeps]);
	if (neededDevDeps.length) run([...packageManager, "-D", ...neededDevDeps]);
}

// 3. The item's CSS, between markers that are rewritten on every run.
const SCOPE = '[data-slot="map"]';
const scoped = (selector) =>
	selector
		.split(",")
		.map((part) => `${SCOPE} ${part.trim()}`)
		.join(", ");
const toCss = (rules, indent = "") =>
	Object.entries(rules)
		.map(([selector, body]) => {
			if (selector.startsWith("@apply") && Object.keys(body).length === 0)
				return `${indent}${selector};`;
			const head = selector.startsWith("@") ? selector : scoped(selector);
			return `${indent}${head} {\n${toCss(body, `${indent}\t`)}\n${indent}}`;
		})
		.join("\n");
const css = config.tailwind?.css && path.join(cwd, config.tailwind.css);
let cssWritten = false;
if (item.css && css && fs.existsSync(css)) {
	const start = "/* mapcn:start (written by scripts/mapcn.mjs; edits are overwritten) */";
	const end = "/* mapcn:end */";
	const block = `${start}\n${toCss(item.css)}\n${end}`;
	const text = fs.readFileSync(css, "utf8");
	const from = text.indexOf("/* mapcn:start");
	const to = text.indexOf(end);
	const next =
		from >= 0 && to > from
			? `${text.slice(0, from)}${block}${text.slice(to + end.length)}`
			: `${text.trimEnd()}\n\n${block}\n`;
	if (next !== text) {
		fs.writeFileSync(css, next);
		cssWritten = true;
	}
}

console.log(
	[
		"mapcn: done",
		skipDeps && [...neededDeps, ...neededDevDeps].length
			? `packages to add: ${[...neededDeps, ...neededDevDeps].join(" ")}`
			: [...neededDeps, ...neededDevDeps].length &&
				`packages added or raised: ${[...neededDeps, ...neededDevDeps].join(" ")}`,
		cssWritten && `styles written to ${config.tailwind.css}`,
	]
		.filter(Boolean)
		.join(", ")
);
