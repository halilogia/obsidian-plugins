import { execSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const mode = process.argv[2] || "build";
const tsPlugins = [
  "ai-cockpit",
  "devlog-viewer",
  "gravityhub",
  "obsidian-ai",
  "three-space-graph",
];

const root = process.cwd();

for (const name of tsPlugins) {
  const cwd = path.join(root, "plugins", name);
  console.log(`\n=== [${mode}] ${name} ===`);
  if (mode === "install") {
    execSync("npm ci", { cwd, stdio: "inherit" });
  } else if (mode === "typecheck") {
    execSync("npx tsc --noEmit", { cwd, stdio: "inherit" });
  } else if (mode === "build") {
    execSync("npx tsc --noEmit", { cwd, stdio: "inherit" });
    execSync("npm run build", { cwd, stdio: "inherit" });
  } else {
    console.error(`Unknown mode: ${mode}`);
    process.exit(1);
  }
}
