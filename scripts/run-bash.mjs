#!/usr/bin/env node
/**
 * Locate a real bash (Git Bash on Windows) and run a script with remaining args.
 * Avoids the Windows Store / WSL bash.exe shim that is often first on PATH.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findBash } from "./lib/find-bash.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const scriptArg = process.argv[2];
if (!scriptArg) {
  process.stderr.write("usage: run-bash.mjs <script> [args...]\n");
  process.exit(2);
}

const scriptPath = path.isAbsolute(scriptArg)
  ? scriptArg
  : path.join(root, scriptArg);
const bash = findBash();
if (!bash) {
  process.stderr.write(
    "run-bash: could not find Git Bash. Install Git for Windows or set GIT_BASH.\n",
  );
  process.exit(2);
}

const result = spawnSync(bash, [scriptPath, ...process.argv.slice(3)], {
  cwd: root,
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 2);
