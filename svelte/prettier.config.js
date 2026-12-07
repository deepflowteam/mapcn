/** @type {import("prettier").Config} */
const config = {
	// Same style as shadcn-svelte's own components.
	useTabs: true,
	singleQuote: false,
	trailingComma: "es5",
	printWidth: 100,
	plugins: ["prettier-plugin-svelte", "prettier-plugin-tailwindcss"],
	overrides: [{ files: "*.svelte", options: { parser: "svelte" } }],
	tailwindStylesheet: "./src/routes/layout.css",
};

export default config;
