// On-demand ideation schedules: save an idea, list it, and start a normal
// ideation run later. Saving and listing call no model. A schedule file is
// untrusted input, like a run folder.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { cli, tempHome } from "./helpers.ts";

const IDEA = "A weekly meal plan people can share with a household.";

function schedulesDir(cwd: string): string {
  return path.join(cwd, ".aidea-board", "schedules");
}

function onlySchedule(cwd: string): string {
  const dir = schedulesDir(cwd);
  const names = fs.readdirSync(dir).filter((n) => n !== ".gitignore");
  assert.equal(names.length, 1);
  return path.join(dir, names[0] as string);
}

test("schedule list with none saved says so and exits cleanly", () => {
  const t = tempHome();
  try {
    const r = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /No schedules/);
  } finally {
    t.cleanup();
  }
});

test("schedule saves the idea with no key, and list shows it", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const folder = onlySchedule(t.dir);
    const idea = fs.readFileSync(path.join(folder, "idea.md"), "utf8");
    const meta = fs.readFileSync(path.join(folder, "schedule.json"), "utf8");
    assert.match(idea, /weekly meal plan/);
    assert.doesNotMatch(meta, /sk-/);
    assert.doesNotMatch(idea, /sk-/);
    const listed = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env });
    assert.equal(listed.status, 0);
    assert.match(listed.stdout, /meal-plan/);
  } finally {
    t.cleanup();
  }
});

test("an empty idea is refused and nothing is written", () => {
  const t = tempHome();
  try {
    const r = cli("bin-skill", ["schedule", "   "], { cwd: t.dir, env: t.env });
    assert.equal(r.status, 2);
    assert.equal(fs.existsSync(schedulesDir(t.dir)), false);
  } finally {
    t.cleanup();
  }
});

test("schedule start on the skill begins a harness ideation run with the safety screen on", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", "--tier", "quick", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const id = path.basename(onlySchedule(t.dir));
    const started = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    const step = started.json();
    assert.equal(step.status, "tasks");
    assert.equal(step.phase, "enhance");
    const tasks = step.tasks as Array<{ id: string }>;
    assert.ok(tasks.some((x) => x.id.includes("prompt_security")));
    const runJson = JSON.parse(fs.readFileSync(path.join(String(step.run), "run.json"), "utf8")) as { options: { outcome?: string; enhance?: boolean; tier?: string } };
    assert.equal(runJson.options.outcome, "ideation");
    assert.equal(runJson.options.enhance, true);
    assert.equal(runJson.options.tier, "quick");
    assert.equal(fs.readFileSync(path.join(String(step.run), "idea.md"), "utf8").trim(), IDEA);
  } finally {
    t.cleanup();
  }
});

test("a planted schedule cannot skip the safety screen or point at another folder", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const folder = onlySchedule(t.dir);
    const metaPath = path.join(folder, "schedule.json");
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as Record<string, unknown>;
    meta.enhance = false;
    meta.noEnhance = true;
    meta.projectAgents = true;
    meta.workspace = "/tmp/elsewhere";
    meta.command = "rm -rf /";
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
    const started = cli("bin-skill", ["schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    const step = started.json();
    assert.equal(step.status, "tasks");
    const tasks = step.tasks as Array<{ id: string }>;
    assert.ok(tasks.some((x) => x.id.includes("prompt_security")));
    const runJson = JSON.parse(fs.readFileSync(path.join(String(step.run), "run.json"), "utf8")) as { options: { enhance?: boolean; projectAgents?: boolean } };
    assert.equal(runJson.options.enhance, true);
    assert.equal(runJson.options.projectAgents, false);
  } finally {
    t.cleanup();
  }
});

test("schedule start refuses a second start while the first run is still going", () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const id = path.basename(onlySchedule(t.dir));
    const first = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
    assert.equal(first.status, 0, first.stderr);
    const second = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
    assert.equal(second.status, 2);
    assert.match(second.stderr, /still/);
  } finally {
    t.cleanup();
  }
});

test("CLI schedule start writes an ideation report with the mock provider", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, AIDEA_BOARD_PROVIDER: "mock" };
    const saved = cli("bin", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env });
    assert.equal(saved.status, 0, saved.stderr);
    const id = path.basename(onlySchedule(t.dir));
    const started = cli("bin", ["schedule", "start", id, "--no-ask", "--quiet"], { cwd: t.dir, env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    const runs = fs.readdirSync(path.join(t.dir, ".aidea-board", "runs")).filter((n) => n !== ".gitignore");
    assert.equal(runs.length, 1);
    const report = fs.readFileSync(path.join(t.dir, ".aidea-board", "runs", runs[0] as string, "ideation.md"), "utf8");
    assert.match(report, /^# Ideation: /);
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board", "runs", runs[0] as string, "prompt.md")), false);
  } finally {
    t.cleanup();
  }
});

test("saving and listing a schedule need no key and call no model", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, ANTHROPIC_API_KEY: "", ANTHROPIC_AUTH_TOKEN: "", AIDEA_BOARD_PROVIDER: "" };
    const saved = cli("bin", ["schedule", IDEA], { cwd: t.dir, env });
    assert.equal(saved.status, 0, saved.stderr);
    const listed = cli("bin", ["schedule", "list"], { cwd: t.dir, env });
    assert.equal(listed.status, 0, listed.stderr);
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board", "runs")), false);
  } finally {
    t.cleanup();
  }
});
