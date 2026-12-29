// The tool was called agent-review until December 2026. What people saved under that name must keep working.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { defaultRunsDir, envSetting, projectAgentsDir, userConfigDir } from "../src/storage/paths.ts";
import { cli, tempHome } from "./helpers.ts";

const mkdir = (...p: string[]): string => {
  const dir = path.join(...p);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

test("the old settings folder is used until a new one exists", () => {
  const t = tempHome();
  try {
    const env = { XDG_CONFIG_HOME: t.dir };
    assert.equal(userConfigDir(env), path.join(t.dir, "aidea-board"), "a new install gets the new name");
    const old = mkdir(t.dir, "agent-review");
    assert.equal(userConfigDir(env), old);
    const current = mkdir(t.dir, "aidea-board");
    assert.equal(userConfigDir(env), current);
  } finally {
    t.cleanup();
  }
});

test("runs and a project's reviewers are found under the old folder, each on its own", () => {
  const t = tempHome();
  try {
    assert.equal(defaultRunsDir(t.dir), path.join(t.dir, ".aidea-board", "runs"));
    const oldRuns = mkdir(t.dir, ".agent-review", "runs");
    const newAgents = mkdir(t.dir, ".aidea-board", "agents");
    assert.equal(defaultRunsDir(t.dir), oldRuns, "shipping reviewers under the new name does not hide the old runs");
    assert.equal(projectAgentsDir(t.dir), newAgents);
    const newRuns = mkdir(t.dir, ".aidea-board", "runs");
    assert.equal(defaultRunsDir(t.dir), newRuns);
  } finally {
    t.cleanup();
  }
});

test("the old environment variables still count, after the new ones", () => {
  assert.equal(envSetting("RUNS_DIR", { AGENT_REVIEW_RUNS_DIR: "/old" }), "/old");
  assert.equal(envSetting("RUNS_DIR", { AGENT_REVIEW_RUNS_DIR: "/old", AIDEA_BOARD_RUNS_DIR: "/new" }), "/new");
  assert.equal(envSetting("RUNS_DIR", { AGENT_REVIEW_RUNS_DIR: "/old", AIDEA_BOARD_RUNS_DIR: "" }), "/old");
  assert.equal(envSetting("RUNS_DIR", {}), undefined);
});

test("a config, a run and a new run from before the rename all work from the command line", () => {
  const t = tempHome();
  try {
    const { AIDEA_BOARD_HOME: _home, ...rest } = t.env;
    const env = { ...rest, AGENT_REVIEW_HOME: "", XDG_CONFIG_HOME: path.join(t.dir, "xdg"), AIDEA_BOARD_PROVIDER: "", AGENT_REVIEW_PROVIDER: "mock" };
    fs.writeFileSync(path.join(mkdir(t.dir, "xdg", "agent-review"), "config.json"), JSON.stringify({ tier: "quick" }));
    const runs = mkdir(t.dir, ".agent-review", "runs");

    const run = cli("bin", ["run", "--title", "old place", "--no-enhance", "--quiet", "--json", "Add a dark mode"], { cwd: t.dir, env });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(fs.readdirSync(runs).filter((f) => f.endsWith("-old-place")).length, 1);
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board")), false, "runs are not split over two folders");
    assert.match(cli("bin", ["runs", "show", "last"], { cwd: t.dir, env }).stdout, /old-place/);

    const doctor = cli("bin", ["doctor", "--offline"], { cwd: t.dir, env });
    assert.match(doctor.stdout, /xdg\/agent-review\/config\.json/);
    assert.match(doctor.stdout, /rename agent-review to aidea-board/);
    assert.match(doctor.stdout, /rename it to \.aidea-board/);
    const init = cli("bin", ["config", "init"], { cwd: t.dir, env });
    assert.equal(init.status, 2, "the old config is not shadowed by a fresh one");
  } finally {
    t.cleanup();
  }
});

test("an old project folder that is a link is refused like a new one", () => {
  const t = tempHome();
  try {
    const proj = mkdir(t.dir, "proj");
    fs.symlinkSync(mkdir(t.dir, "elsewhere"), path.join(proj, ".agent-review"));
    mkdir(t.dir, "elsewhere", "runs");
    const r = cli("bin-skill", ["runs", "list"], { cwd: proj, env: t.env });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /symbolic link/);
  } finally {
    t.cleanup();
  }
});
