/**
 * Locate a real bash (Git Bash on Windows), avoiding the Windows Store / WSL
 * bash.exe shim that is often first on PATH. Shared by scripts/run-bash.mjs and
 * tests that must spawn bash by absolute path with node stripped from PATH (#788).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/**
 * @returns {string | null}
 */
export function findBash() {
  if (process.env.GIT_BASH && fs.existsSync(process.env.GIT_BASH)) {
    return process.env.GIT_BASH;
  }
  const candidates = [];
  if (process.env.PROGRAMFILES) {
    candidates.push(
      path.join(process.env.PROGRAMFILES, "Git", "bin", "bash.exe"),
      path.join(process.env.PROGRAMFILES, "Git", "usr", "bin", "bash.exe"),
    );
  }
  if (process.env["PROGRAMFILES(X86)"]) {
    candidates.push(
      path.join(process.env["PROGRAMFILES(X86)"], "Git", "bin", "bash.exe"),
    );
  }
  if (process.env.LOCALAPPDATA) {
    candidates.push(
      path.join(process.env.LOCALAPPDATA, "Programs", "Git", "bin", "bash.exe"),
    );
  }
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const git = spawnSync("git", ["--exec-path"], { encoding: "utf8" });
  if (git.status === 0 && git.stdout) {
    const execPath = git.stdout.trim();
    const fromGit = path.resolve(execPath, "..", "..", "bin", "bash.exe");
    if (fs.existsSync(fromGit)) return fromGit;
    const fromGitUnix = path.resolve(execPath, "..", "..", "bin", "bash");
    if (fs.existsSync(fromGitUnix)) return fromGitUnix;
  }
  return process.platform === "win32" ? null : "bash";
}
