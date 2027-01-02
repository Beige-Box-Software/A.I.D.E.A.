// Where AIDEA keeps files. No server, no database: the user's config
// and their own reviewers live in the user config folder; runs live next to
// the project they are about, so a coding agent can read the prompt.
//
// The tool was called agent-review until December 2026. Folders and variables
// under the old name still work, so nobody loses a key lookup, a reviewer or a
// run to the rename: an old folder is used as it is while no new one stands in
// its place. Nothing is moved or copied, because the config folder can hold a key.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const APP_DIR_NAME = "aidea-board";
/** Folder inside a project. Holds runs/ and optionally agents/ shared with the repo. */
export const PROJECT_DIR_NAME = ".aidea-board";
export const OLD_APP_DIR_NAME = "agent-review";
export const OLD_PROJECT_DIR_NAME = ".agent-review";

/** AIDEA_BOARD_<name>, else the variable's old name, AGENT_REVIEW_<name>. An empty value counts as not set. */
export function envSetting(name: "HOME" | "RUNS_DIR" | "PROVIDER" | "DEBUG", env: NodeJS.ProcessEnv = process.env): string | undefined {
  return env[`AIDEA_BOARD_${name}`] || env[`AGENT_REVIEW_${name}`] || undefined;
}

/** True for anything at that path, also a link that points nowhere: the callers refuse links, so one must not be passed over. */
function present(p: string): boolean {
  try {
    fs.lstatSync(p);
    return true;
  } catch (err) {
    // Something is there that cannot be looked at: let the command that uses it say so.
    const code = (err as NodeJS.ErrnoException).code;
    return code !== "ENOENT" && code !== "ENOTDIR";
  }
}

function newOrOld(current: string, old: string): string {
  return !present(current) && present(old) ? old : current;
}

/** $AIDEA_BOARD_HOME, else aidea-board/ in $XDG_CONFIG_HOME, in %APPDATA% on Windows, or in ~/.config (also on macOS, like most dev CLIs). An agent-review/ folder there is used while there is no aidea-board/. */
export function userConfigDir(env: NodeJS.ProcessEnv = process.env): string {
  const home = envSetting("HOME", env);
  if (home) return path.resolve(home);
  const base = env.XDG_CONFIG_HOME ? env.XDG_CONFIG_HOME : process.platform === "win32" && env.APPDATA ? env.APPDATA : path.join(os.homedir(), ".config");
  return newOrOld(path.join(base, APP_DIR_NAME), path.join(base, OLD_APP_DIR_NAME));
}

export function userConfigFile(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(userConfigDir(env), "config.json");
}

export function userAgentsDir(env: NodeJS.ProcessEnv = process.env): string {
  return path.join(userConfigDir(env), "agents");
}

// runs/ and agents/ are looked up one by one: a repository can ship .aidea-board/agents/ while the runs are still in .agent-review/runs/.
function inProject(cwd: string, folder: "runs" | "agents"): string {
  return newOrOld(path.join(cwd, PROJECT_DIR_NAME, folder), path.join(cwd, OLD_PROJECT_DIR_NAME, folder));
}

export function projectAgentsDir(cwd: string = process.cwd()): string {
  return inProject(cwd, "agents");
}

export function defaultRunsDir(cwd: string = process.cwd()): string {
  return inProject(cwd, "runs");
}

/**
 * Saved ideation requests. Always under the new name: no schedule was ever saved under the old one, and a
 * folder that follows the runs folder would change place, and hide the person's schedules, when old runs appear.
 */
export function defaultSchedulesDir(cwd: string = process.cwd()): string {
  return path.join(cwd, PROJECT_DIR_NAME, "schedules");
}
