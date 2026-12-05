import esbuild from "esbuild";
import process from "process";

const prod = process.argv[2] !== "dev";

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr"
  ],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: "main.js",
  footer: {
    js: `
/* CommonJS & Obsidian Plugin Compatibility */
if (typeof module !== "undefined" && module.exports) {
  const pluginClass = typeof DevLogPlugin !== "undefined" ? DevLogPlugin : (module.exports.default || module.exports);
  const testExports = pluginClass.__test || (typeof __test !== "undefined" ? __test : module.exports.__test);
  module.exports = pluginClass;
  module.exports.default = pluginClass;
  module.exports.__test = testExports;
}
`
  }
});

if (prod) {
  await context.rebuild();
  process.exit(0);
} else {
  await context.watch();
}
