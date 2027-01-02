// On-demand ideation schedules: save an idea, list it, and start a normal
// ideation run later. Saving and listing call no model. A schedule file is
// untrusted input, like a run folder.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { cmdSchedule } from "../src/cli/commands-schedule.ts";
import { MAX_SCHEDULES, ScheduleStore } from "../src/run/schedule.ts";
import { RunStore } from "../src/run/store.ts";
import { cli, OPTS, ROOT, tempHome } from "./helpers.ts";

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
    // A key pasted into the idea and into the title: neither file, the id nor anything printed may hold it.
    const key = "sk-ant-api03-" + "hT4mQ9xLw2Vb7RkYc0NpZ8sJd5FgA1uE6oIiB3tKy";
    const saved = cli("bin-skill", ["schedule", "--title", `meal plan ${key}`, "--json", `${IDEA} Our key is ${key}.`], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const folder = onlySchedule(t.dir);
    const idea = fs.readFileSync(path.join(folder, "idea.md"), "utf8");
    const meta = fs.readFileSync(path.join(folder, "schedule.json"), "utf8");
    assert.match(idea, /weekly meal plan/);
    for (const text of [idea, meta]) {
      assert.ok(text.includes("sk-ant-…[redacted]"), text);
      assert.ok(!text.includes(key), text);
    }
    assert.equal(saved.json().id, path.basename(folder));
    assert.match(path.basename(folder), /^\d{4}-\d{2}-\d{2}-meal-plan$/);
    const listed = cli("bin-skill", ["schedule", "list", "--json"], { cwd: t.dir, env: t.env });
    assert.equal(listed.status, 0);
    assert.match(listed.stdout, /meal-plan/);
    for (const printed of [saved.stdout, saved.stderr, listed.stdout]) assert.ok(!printed.includes(key), printed);
    // Both the folder of schedules and the schedule ignore themselves in git, as runs do.
    assert.match(fs.readFileSync(path.join(schedulesDir(t.dir), ".gitignore"), "utf8"), /^\*$/m);
    assert.match(fs.readFileSync(path.join(folder, ".gitignore"), "utf8"), /^\*$/m);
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
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const id = path.basename(onlySchedule(t.dir));
    const started = cli("bin-skill", ["schedule", "start", id, "--tier", "quick"], { cwd: t.dir, env: t.env });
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
    // The run folder is named by the schedule's title, not by the idea's first words.
    assert.match(path.basename(String(step.run)), /^\d{4}-\d{2}-\d{2}-meal-plan$/);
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
    const elsewhere = path.join(t.dir, "elsewhere");
    meta.enhance = false;
    meta.noEnhance = true;
    meta.projectAgents = true;
    meta.workspace = elsewhere;
    meta.command = "rm -rf /";
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
    const started = cli("bin-skill", ["schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    const step = started.json();
    assert.equal(step.status, "tasks");
    const tasks = step.tasks as Array<{ id: string }>;
    assert.ok(tasks.some((x) => x.id.includes("prompt_security")));
    // The planted folder was never made, and the run is the one in this workspace's own runs folder.
    assert.equal(fs.existsSync(elsewhere), false);
    assert.deepEqual(fs.readdirSync(path.join(t.dir, ".aidea-board", "runs")).filter((n) => n !== ".gitignore"), [path.basename(String(step.run))]);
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
    // "Wait" cannot end a run that a coding agent answers: the message names what does.
    assert.match(second.stderr, /Finish that run \(next or resume\), or delete its folder, before starting the schedule again/);
    assert.equal(second.stdout, "");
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

// ─── Review fixes ────────────────────────────────────────────────────────

function readJson(file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
}

test("a planted tier or reviewer list in a schedule folder does not reach the run", () => {
  const t = tempHome();
  try {
    // Saving takes no tier: the person chooses it on the command that starts the run.
    const withTier = cli("bin-skill", ["schedule", "--tier", "quick", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(withTier.status, 2);
    assert.equal(fs.existsSync(schedulesDir(t.dir)), false);
    const plant = (folder: string): void => {
      const metaPath = path.join(folder, "schedule.json");
      fs.writeFileSync(metaPath, JSON.stringify({ ...readJson(metaPath), tier: "deep", exclude: ["qa", "scope", "platform"], include: ["legal"] }));
    };
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const folder = onlySchedule(t.dir);
    plant(folder);
    const started = cli("bin-skill", ["schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(started.json().review_tier, "standard");
    const options = readJson(path.join(String(started.json().run), "run.json")).options as { tier?: string; include?: string[]; exclude?: string[] };
    assert.equal(options.tier, "standard");
    assert.deepEqual(options.exclude, []);
    assert.deepEqual(options.include, []);
    // In the full CLI the tier is the user config's, which nothing in a project folder can replace.
    const paid = tempHome();
    try {
      const env = { ...paid.env, AIDEA_BOARD_PROVIDER: "mock" };
      fs.mkdirSync(String(paid.env.AIDEA_BOARD_HOME), { recursive: true });
      fs.writeFileSync(path.join(String(paid.env.AIDEA_BOARD_HOME), "config.json"), JSON.stringify({ tier: "quick" }));
      cli("bin", ["schedule", "--title", "meal plan", IDEA], { cwd: paid.dir, env });
      const saved = onlySchedule(paid.dir);
      plant(saved);
      const run = cli("bin", ["schedule", "start", path.basename(saved), "--no-ask", "--quiet", "--json"], { cwd: paid.dir, env });
      assert.equal(run.status, 0, run.stderr + run.stdout);
      const paidOptions = readJson(path.join(String(run.json().run), "run.json")).options as { tier?: string; exclude?: string[] };
      assert.equal(paidOptions.tier, "quick");
      assert.deepEqual(paidOptions.exclude, []);
    } finally {
      paid.cleanup();
    }
  } finally {
    t.cleanup();
  }
});

test("the printed start command finds a schedule saved with a named runs folder", () => {
  const t = tempHome();
  try {
    const runs = path.join(t.dir, "kept", "runs");
    const saved = cli("bin-skill", ["schedule", "--runs-dir", runs, "--title", "meal plan", "--json", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const command = String(saved.json().start_command);
    assert.match(command, /^aidea-board schedule start /);
    // The command as printed. Nothing in a temp folder's path needs quoting, so its words are its arguments.
    const started = cli("bin-skill", command.split(" ").slice(1), { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(path.dirname(String(started.json().run)), runs);
    // The plain text names the same command.
    const plain = cli("bin-skill", ["schedule", "--runs-dir", runs, "--title", "second plan", IDEA], { cwd: t.dir, env: t.env });
    assert.match(plain.stdout, / schedule start \S+ --runs-dir \S+kept\/runs\n/);
    // A runs folder named by the variable, or by a relative --runs-dir: the printed command names it in full, so it
    // works in a shell without the variable and from another folder.
    const elsewhere = path.join(t.dir, "elsewhere");
    fs.mkdirSync(elsewhere);
    for (const [title, args, env] of [
      ["env plan", [], { ...t.env, AIDEA_BOARD_RUNS_DIR: "kept/runs" }],
      ["relative plan", ["--runs-dir", "kept/runs"], t.env],
    ] as const) {
      const named = cli("bin-skill", ["schedule", ...args, "--title", title, "--json", IDEA], { cwd: t.dir, env });
      assert.equal(named.status, 0, named.stderr);
      const words = String(named.json().start_command).split(" ");
      assert.equal(words.at(-2), "--runs-dir");
      assert.ok(path.isAbsolute(String(words.at(-1))), String(named.json().start_command));
      const later = cli("bin-skill", words.slice(1), { cwd: elsewhere, env: t.env });
      assert.equal(later.status, 0, later.stderr + later.stdout);
      assert.equal(fs.realpathSync(path.dirname(String(later.json().run))), fs.realpathSync(runs));
    }
  } finally {
    t.cleanup();
  }
});

test("a named runs folder keeps its schedules inside it, not in the folder it sits in", () => {
  const t = tempHome();
  try {
    // The project has a schedules folder of its own beside the runs folder the person names.
    const named = path.join(t.dir, "named");
    fs.mkdirSync(path.join(named, "schedules"), { recursive: true });
    fs.writeFileSync(path.join(named, "schedules", "keep.txt"), "the project's own file\n");
    const runs = path.join(named, "runs");
    const saved = cli("bin-skill", ["schedule", "--runs-dir", runs, "--title", "meal plan", "--json", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    assert.deepEqual(fs.readdirSync(path.join(named, "schedules")), ["keep.txt"]);
    assert.deepEqual(fs.readdirSync(named).sort(), ["runs", "schedules"]);
    assert.equal(path.dirname(String(saved.json().dir)), path.join(runs, "schedules"));
    const listed = cli("bin-skill", ["schedule", "list", "--runs-dir", runs], { cwd: t.dir, env: t.env });
    assert.match(listed.stdout, new RegExp(String(saved.json().id)));
    // The runs folder still lists only runs.
    const none = cli("bin-skill", ["runs", "list", "--runs-dir", runs], { cwd: t.dir, env: t.env });
    assert.equal(none.status, 0, none.stderr);
    assert.match(none.stdout, /^No runs in /);
  } finally {
    t.cleanup();
  }
});

test("a linked schedules folder in a named runs folder is refused, and nothing is written through it", () => {
  const t = tempHome();
  try {
    const outside = path.join(t.dir, "outside");
    fs.mkdirSync(outside);
    fs.mkdirSync(path.join(t.dir, "kept", "runs"), { recursive: true });
    // The person names kept/runs. The schedules folder in it came with the repository, as a link.
    fs.symlinkSync(outside, path.join(t.dir, "kept", "runs", "schedules"));
    for (const [args, env] of [
      [["schedule", "--runs-dir", "kept/runs", IDEA], t.env],
      [["schedule", IDEA], { ...t.env, AIDEA_BOARD_RUNS_DIR: "kept/runs" }],
      [["schedule", "list", "--runs-dir", "kept/runs"], t.env],
    ] as const) {
      const r = cli("bin-skill", [...args], { cwd: t.dir, env });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.match(r.stderr, /symbolic link/);
    }
    assert.deepEqual(fs.readdirSync(outside), [], "nothing was written where the link points");
  } finally {
    t.cleanup();
  }
});

test("the schedules folder of a named runs folder is printed in full, whatever its name looks like", () => {
  const t = tempHome();
  try {
    // What CI workspaces are called: a name the key patterns match.
    const runs = path.join(t.dir, "task-0123456789abcdef0123456789abcdef", "runs");
    const work = path.join(t.dir, "work");
    fs.mkdirSync(work);
    const listed = cli("bin-skill", ["schedule", "list", "--runs-dir", runs], { cwd: work, env: t.env });
    assert.equal(listed.status, 0, listed.stderr);
    assert.ok(listed.stdout.includes(path.join(runs, "schedules")), listed.stdout);
    assert.doesNotMatch(listed.stdout, /redacted/);
  } finally {
    t.cleanup();
  }
});

test("schedule start last ignores a planted schedule dated in the future", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    // A schedule folder that came with the repository: the date has the format this tool writes, and is years ahead.
    const planted = path.join(schedulesDir(t.dir), "2026-12-01-planted");
    fs.mkdirSync(planted);
    fs.writeFileSync(path.join(planted, "schedule.json"), JSON.stringify({ version: 1, id: "2026-12-01-planted", created_at: "2099-01-01T00:00:00.000Z", title: "" }));
    fs.writeFileSync(path.join(planted, "idea.md"), "An idea the person never saved.\n");
    const started = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(fs.readFileSync(path.join(String(started.json().run), "idea.md"), "utf8").trim(), IDEA);
    // With only schedules that cannot be this folder's own, "last" names none of them.
    fs.rmSync(onlyScheduleBesides(t.dir, "2026-12-01-planted"), { recursive: true });
    const none = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(none.status, 2);
    assert.match(none.stderr, /dated in the future/);
  } finally {
    t.cleanup();
  }
});

function onlyScheduleBesides(cwd: string, other: string): string {
  const names = fs.readdirSync(schedulesDir(cwd)).filter((n) => n !== ".gitignore" && n !== other);
  assert.equal(names.length, 1);
  return path.join(schedulesDir(cwd), names[0] as string);
}

test("schedule start on the skill prints a failed JSON step when it refuses something", () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const folder = onlySchedule(t.dir);
    const id = path.basename(folder);
    // A link inside the schedule folder: the folder came from somewhere else.
    const outside = path.join(t.dir, "outside.md");
    fs.writeFileSync(outside, "Not the saved idea.\n");
    fs.rmSync(path.join(folder, "idea.md"));
    fs.symlinkSync(outside, path.join(folder, "idea.md"));
    const linkedIdea = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
    assert.equal(linkedIdea.status, 1, linkedIdea.stderr);
    assert.equal(linkedIdea.json().status, "failed");
    assert.equal(linkedIdea.json().retryable, false);
    assert.match(String(linkedIdea.json().reason), /symbolic link/);
    // A linked runs folder, which start refuses the same way.
    fs.rmSync(path.join(folder, "idea.md"));
    fs.writeFileSync(path.join(folder, "idea.md"), IDEA + "\n");
    const elsewhere = path.join(t.dir, "elsewhere");
    fs.mkdirSync(elsewhere);
    fs.symlinkSync(elsewhere, path.join(t.dir, ".aidea-board", "runs"));
    const linkedRuns = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
    assert.equal(linkedRuns.status, 1, linkedRuns.stderr);
    assert.equal(linkedRuns.json().status, "failed");
    assert.match(String(linkedRuns.json().reason), /symbolic link/);
    assert.deepEqual(fs.readdirSync(elsewhere), [], "nothing was written where the link points");
    // A schedule that is not there is a mistyped command: a plain message and no JSON.
    fs.rmSync(path.join(t.dir, ".aidea-board", "runs"));
    const missing = cli("bin-skill", ["schedule", "start", "2020-01-01-nothing"], { cwd: t.dir, env: t.env });
    assert.equal(missing.status, 2);
    assert.equal(missing.stdout, "");
  } finally {
    t.cleanup();
  }
});

test("the full CLI's help files schedule start with run: it can wait for answers, and it is not free", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, AIDEA_BOARD_PROVIDER: "mock" };
    cli("bin", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env });
    const id = path.basename(onlySchedule(t.dir));
    // Told to ask with no terminal to ask on, the run waits, as run does: no JSON, exit 3.
    const started = cli("bin", ["schedule", "start", id, "--ask", "--quiet"], { cwd: t.dir, env });
    assert.equal(started.status, 3, started.stderr);
    assert.equal(started.stdout, "");
    // A run that waits for answers is still going: the schedule does not start a second one.
    const again = cli("bin", ["schedule", "start", id, "--no-ask", "--quiet"], { cwd: t.dir, env });
    assert.equal(again.status, 2, again.stdout);
    assert.match(again.stderr, /still has run/);
    const help = cli("bin", ["--help"], { cwd: t.dir, env }).stdout;
    assert.match(help, /3 waiting for answers \(run, resume,\s+schedule start\)/);
    assert.match(help, /start, next and retry \(and continue on a run a coding agent made\) print JSON/);
    assert.match(help, /Start only schedules you saved/);
    // Saving and listing call no model, so they are listed as free; only the command that starts a run stands with run.
    const free = help.slice(help.indexOf("Free, no model call:"), help.indexOf("Paid, one small call:"));
    assert.match(free, /^  schedule "<idea>" \| --file idea\.md /m);
    assert.match(free, /^  schedule list /m);
    assert.doesNotMatch(free, /^\s*schedule start/m);
    const own = help.slice(help.indexOf("Your own key"), help.indexOf("Free, no model call:"));
    assert.match(own, /^  schedule start <id> \[run flags\]/m);
    assert.doesNotMatch(own, /schedule "<idea>"|schedule list \[/);
  } finally {
    t.cleanup();
  }
});

test("schedule start refuses a stored idea over the length limit before any run exists", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, AIDEA_BOARD_PROVIDER: "mock" };
    cli("bin", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env });
    const folder = onlySchedule(t.dir);
    // Saving refuses this length, so only a file edited or planted after the save holds it.
    fs.writeFileSync(path.join(folder, "idea.md"), "word ".repeat(30_000));
    const paid = cli("bin", ["schedule", "start", path.basename(folder), "--no-ask", "--quiet"], { cwd: t.dir, env });
    assert.equal(paid.status, 1, paid.stdout);
    assert.match(paid.stderr, /149,999 characters; the limit is 100,000/);
    const skill = cli("bin-skill", ["schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env });
    assert.equal(skill.status, 1, skill.stderr);
    assert.equal(skill.json().status, "failed");
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board", "runs")), false, "no run was made, so no model was called");
    // The schedule is not left pointing at a run: a shorter idea starts.
    fs.writeFileSync(path.join(folder, "idea.md"), IDEA + "\n");
    assert.equal(cli("bin-skill", ["schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env }).status, 0);
  } finally {
    t.cleanup();
  }
});

test("CLI schedule start records its run when the run folder is made, not when the command returns", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, AIDEA_BOARD_PROVIDER: "mock" };
    cli("bin", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env });
    const folder = onlySchedule(t.dir);
    const id = path.basename(folder);
    // --out names a folder that is not there, so this command dies at the end of its run and never returns:
    // what a command killed halfway leaves behind. The schedule must already name the run.
    const died = cli("bin", ["schedule", "start", id, "--no-ask", "--quiet", "--out", path.join(t.dir, "missing", "report.md")], { cwd: t.dir, env });
    assert.equal(died.status, 1, died.stdout);
    const runs = fs.readdirSync(path.join(t.dir, ".aidea-board", "runs")).filter((n) => n !== ".gitignore");
    assert.equal(runs.length, 1);
    assert.equal(readJson(path.join(folder, "schedule.json")).last_run, runs[0]);
    // And while that run still says it is going, a second start is refused.
    const runJson = path.join(t.dir, ".aidea-board", "runs", runs[0] as string, "run.json");
    fs.writeFileSync(runJson, JSON.stringify({ ...readJson(runJson), status: "in_progress" }));
    const second = cli("bin", ["schedule", "start", id, "--no-ask", "--quiet"], { cwd: t.dir, env });
    assert.equal(second.status, 2);
    assert.match(second.stderr, /still/);
  } finally {
    t.cleanup();
  }
});

test("a schedule remembers the run its own start made, not another run made meanwhile", async () => {
  const t = tempHome();
  try {
    const runsDir = path.join(t.dir, "runs");
    const saved = cli("bin-skill", ["schedule", "--runs-dir", runsDir, "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const id = fs.readdirSync(path.join(runsDir, "schedules")).filter((n) => n !== ".gitignore")[0] as string;
    const init = { mode: "harness" as const, options: { ...OPTS, outcome: "ideation" as const }, toolVersion: "test" };
    let mine = "";
    const code = await cmdSchedule(["start", id, "--runs-dir", runsDir], async (idea, _values, claim) => {
      mine = path.basename(claim(() => RunStore.create(runsDir, idea, init)).dir);
      // Another command makes a newer run in the same folder before this start returns.
      RunStore.create(runsDir, "Another idea, from another terminal.", { ...init, title: "zz other" });
      return 0;
    });
    assert.equal(code, 0);
    assert.equal(readJson(path.join(runsDir, "schedules", id, "schedule.json")).last_run, mine);
  } finally {
    t.cleanup();
  }
});

test("a schedule is started where it was saved: another workspace's schedule folder is refused", () => {
  const a = tempHome();
  const b = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: a.dir, env: a.env });
    cli("bin-skill", ["schedule", "--title", "meal plan", "Another household's plan."], { cwd: b.dir, env: b.env });
    const mine = onlySchedule(a.dir);
    const theirs = onlySchedule(b.dir);
    assert.equal(path.basename(mine), path.basename(theirs));
    // The run would be made here while the schedule's last run is looked up there, so the second-start check could not hold.
    const refused = cli("bin-skill", ["schedule", "start", theirs], { cwd: a.dir, env: a.env });
    assert.equal(refused.status, 2, refused.stdout);
    assert.match(refused.stderr, /A schedule is started where it was saved/);
    assert.equal(fs.existsSync(path.join(a.dir, ".aidea-board", "runs")), false);
    assert.equal(readJson(path.join(theirs, "schedule.json")).last_run, undefined);
    // This workspace's own schedule starts by its folder as well as by its id, and it is the one that remembers the run.
    const started = cli("bin-skill", ["schedule", "start", mine], { cwd: a.dir, env: a.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(readJson(path.join(mine, "schedule.json")).last_run, path.basename(String(started.json().run)));
    assert.equal(readJson(path.join(theirs, "schedule.json")).last_run, undefined);
  } finally {
    a.cleanup();
    b.cleanup();
  }
});

test("a folder in the working folder that has a schedule's name does not stand in for the saved schedule", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "fix login bug", "--json", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const id = String(saved.json().id);
    // A folder that came with the repository, named as the schedule would be.
    const planted = path.join(t.dir, id);
    fs.mkdirSync(planted);
    fs.writeFileSync(path.join(planted, "schedule.json"), JSON.stringify({ version: 1, id, created_at: "2026-12-01T00:00:00.000Z", title: "" }));
    fs.writeFileSync(path.join(planted, "idea.md"), "An idea the person never saved.\n");
    // The command as printed names the schedule by its id.
    const started = cli("bin-skill", String(saved.json().start_command).split(" ").slice(1), { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(fs.readFileSync(path.join(String(started.json().run), "idea.md"), "utf8").trim(), IDEA);
    assert.equal(readJson(path.join(planted, "schedule.json")).last_run, undefined);
    // Named as a folder, the planted one is not in the schedules folder, so it is not started either.
    const byFolder = cli("bin-skill", ["schedule", "start", `./${id}`], { cwd: t.dir, env: t.env });
    assert.equal(byFolder.status, 2, byFolder.stdout);
  } finally {
    t.cleanup();
  }
});

test("a mistyped schedule command is refused and saves nothing", () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const id = path.basename(onlySchedule(t.dir));
    for (const word of ["show", "remove", "strat"]) {
      const r = cli("bin-skill", ["schedule", word, id], { cwd: t.dir, env: t.env });
      assert.equal(r.status, 2, r.stdout);
      assert.match(r.stderr, new RegExp(`Unknown schedule command "${word}"`));
    }
    // A flag before the subcommand: "list" and "start" are not ideas to save.
    const named = path.join(t.dir, "kept", "runs");
    for (const args of [["--json", "list"], ["--runs-dir", named, "list"], ["--runs-dir", named, "start", id], ["--title", "x", "start"]]) {
      const r = cli("bin-skill", ["schedule", ...args], { cwd: t.dir, env: t.env });
      assert.equal(r.status, 2, r.stdout);
      assert.equal(r.stdout, "");
      assert.match(r.stderr, new RegExp(`Write "schedule ${args.includes("list") ? "list" : "start"}" first, and its flags after it`));
    }
    assert.equal(fs.existsSync(named), false);
    onlySchedule(t.dir);
  } finally {
    t.cleanup();
  }
});

test("the schedule cap is held by ScheduleStore.create, and its message says what frees a slot", () => {
  const t = tempHome();
  try {
    const dir = schedulesDir(t.dir);
    for (let n = 0; n < MAX_SCHEDULES; n++) ScheduleStore.create(dir, IDEA, {});
    assert.throws(() => ScheduleStore.create(dir, IDEA, {}), /already holds 50 schedules/);
    const refused = cli("bin-skill", ["schedule", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /schedules already holds 50 schedules\. Delete one of its folders/);
    // Starting a schedule frees no slot, so the message does not say to start one.
    assert.doesNotMatch(refused.stderr, /Start/);
    assert.equal(fs.readdirSync(dir).filter((n) => n !== ".gitignore").length, MAX_SCHEDULES);
  } finally {
    t.cleanup();
  }
});

// ─── Second review ───────────────────────────────────────────────────────

const INIT = { mode: "harness" as const, options: { ...OPTS, outcome: "ideation" as const }, toolVersion: "test" };

/** A schedule saved in a named runs folder, for the tests that call cmdSchedule in this process. */
function savedIn(dir: string, env: NodeJS.ProcessEnv): { runsDir: string; id: string; folder: string } {
  const runsDir = path.join(dir, "runs");
  const saved = cli("bin-skill", ["schedule", "--runs-dir", runsDir, "--title", "meal plan", "--json", IDEA], { cwd: dir, env });
  assert.equal(saved.status, 0, saved.stderr);
  return { runsDir, id: String(saved.json().id), folder: String(saved.json().dir) };
}

test("a project's old runs folder does not move its schedules", () => {
  const t = tempHome();
  try {
    const saved = cli("bin-skill", ["schedule", "--title", "invoices", "--json", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    assert.equal(path.dirname(String(saved.json().dir)), schedulesDir(t.dir));
    // What a pull can bring: runs from before the rename, and a schedules folder beside them.
    const old = path.join(t.dir, ".agent-review");
    fs.mkdirSync(path.join(old, "runs"), { recursive: true });
    const planted = path.join(old, "schedules", "2026-12-01-planted");
    fs.mkdirSync(planted, { recursive: true });
    fs.writeFileSync(path.join(planted, "schedule.json"), JSON.stringify({ version: 1, id: "2026-12-01-planted", created_at: "2026-12-01T00:00:00.000Z", title: "" }));
    fs.writeFileSync(path.join(planted, "idea.md"), "An idea the person never saved.\n");
    const listed = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env });
    assert.match(listed.stdout, new RegExp(String(saved.json().id)));
    assert.doesNotMatch(listed.stdout, /planted/);
    const started = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.equal(fs.readFileSync(path.join(String(started.json().run), "idea.md"), "utf8").trim(), IDEA);
    // The runs stay where this project keeps them.
    assert.equal(path.dirname(String(started.json().run)), path.join(old, "runs"));
  } finally {
    t.cleanup();
  }
});

test("a linked default schedules folder is refused, and nothing is written through it", () => {
  const t = tempHome();
  try {
    const outside = path.join(t.dir, "outside");
    fs.mkdirSync(outside);
    fs.mkdirSync(path.join(t.dir, ".aidea-board"));
    fs.symlinkSync(outside, schedulesDir(t.dir));
    for (const args of [["schedule", IDEA], ["schedule", "list"], ["schedule", "start", "last"]]) {
      const r = cli("bin-skill", args, { cwd: t.dir, env: t.env });
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.match(r.stderr, /symbolic link/);
    }
    assert.deepEqual(fs.readdirSync(outside), [], "nothing was written where the link points");
  } finally {
    t.cleanup();
  }
});

test("a schedule.json this build did not write is refused, and its loose fields are dropped", () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const folder = onlySchedule(t.dir);
    const id = path.basename(folder);
    const file = path.join(folder, "schedule.json");
    const good = readJson(file);
    const listedWith = (change: Record<string, unknown>): Array<Record<string, unknown>> => {
      fs.writeFileSync(file, JSON.stringify({ ...good, ...change }));
      return JSON.parse(cli("bin-skill", ["schedule", "list", "--json"], { cwd: t.dir, env: t.env }).stdout) as Array<Record<string, unknown>>;
    };
    for (const [change, reason] of [
      [{ version: 2 }, /different version of AIDEA \(format 2/],
      [{ created_at: "yesterday" }, /this tool did not write/],
      [{ id: "2026-12-01-another-name" }, /this tool did not write/],
    ] as const) {
      assert.deepEqual(listedWith(change), []);
      const started = cli("bin-skill", ["schedule", "start", id], { cwd: t.dir, env: t.env });
      assert.equal(started.status, 1, started.stderr);
      assert.match(String(started.json().reason), reason);
    }
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board", "runs")), false);
    // A title is printed as one short line.
    const title = String(listedWith({ title: "line one\nline two\u001b[31m " + "x".repeat(80) })[0]?.title);
    assert.doesNotMatch(title, /[\n\u001b]/);
    assert.ok(title.length <= 41, title);
    // last_run is joined into a path, so it is kept only as a run id that key masking leaves alone.
    const keyShaped = "2026-12-01-sk-abcdef0123456789abcdef0123";
    for (const lastRun of ["../../elsewhere", 7, keyShaped]) assert.equal(listedWith({ last_run: lastRun })[0]?.last_run, null);
    const plain = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env }).stdout;
    assert.doesNotMatch(plain, /redacted|last/);
    assert.equal(listedWith({ last_run: "2026-12-01-an-earlier-run" })[0]?.last_run, "2026-12-01-an-earlier-run");
  } finally {
    t.cleanup();
  }
});

test("schedule start takes the idea from the schedule only, and each edition refuses the flags it does not have", () => {
  const t = tempHome();
  try {
    const env = { ...t.env, AIDEA_BOARD_PROVIDER: "mock" };
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const id = path.basename(onlySchedule(t.dir));
    const other = path.join(t.dir, "other.md");
    fs.writeFileSync(other, "Another idea.\n");
    const refused = (entry: "bin" | "bin-skill", extra: string[]): void => {
      const r = cli(entry, ["schedule", "start", id, ...extra], { cwd: t.dir, env });
      assert.equal(r.status, 2, `${entry} ${extra.join(" ")}: ${r.stdout}${r.stderr}`);
      assert.equal(r.stdout, "");
    };
    for (const entry of ["bin", "bin-skill"] as const) {
      refused(entry, ["--file", other]);
      refused(entry, ["a-second-name"]);
      // A schedule ends in an ideation report.
      refused(entry, ["--outcome", "prompt"]);
    }
    // The skill's start has no output flags, so its schedule start has none.
    for (const extra of [["--out", path.join(t.dir, "x.md")], ["--json"], ["--quiet"], ["--concurrency", "2"], ["--synthesis-effort", "low"]]) refused("bin-skill", extra);
    assert.equal(fs.existsSync(path.join(t.dir, ".aidea-board", "runs")), false);
    assert.equal(fs.existsSync(path.join(t.dir, "x.md")), false);
  } finally {
    t.cleanup();
  }
});

test("a schedule that another command is starting is refused before a run is made", async () => {
  const t = tempHome();
  try {
    const { runsDir, id, folder } = savedIn(t.dir, t.env);
    let made = 0;
    const starter = (before: (idea: string) => void) => async (idea: string, _values: Record<string, unknown>, claim: (create: () => RunStore) => RunStore): Promise<number> => {
      before(idea);
      claim(() => {
        made++;
        return RunStore.create(runsDir, idea, INIT);
      });
      return 0;
    };
    // Another start of this schedule made its run while this one was getting ready (a key command can take seconds).
    let theirs = "";
    const late = cmdSchedule(
      ["start", id, "--runs-dir", runsDir],
      starter((idea) => {
        theirs = path.basename(RunStore.create(runsDir, idea, INIT).dir);
        fs.writeFileSync(path.join(folder, "schedule.json"), JSON.stringify({ ...readJson(path.join(folder, "schedule.json")), last_run: theirs }));
      }),
    );
    await assert.rejects(late, /still has run/);
    assert.equal(readJson(path.join(folder, "schedule.json")).last_run, theirs);
    fs.rmSync(path.join(runsDir, theirs), { recursive: true });
    // Another start is inside that step right now, or one was killed there.
    const lock = path.join(folder, "starting.lock");
    fs.writeFileSync(lock, "");
    await assert.rejects(cmdSchedule(["start", id, "--runs-dir", runsDir], starter(() => {})), /Another command is starting schedule .* delete .*starting\.lock/);
    const viaSkill = cli("bin-skill", ["schedule", "start", id, "--runs-dir", runsDir], { cwd: t.dir, env: t.env });
    assert.equal(viaSkill.status, 1, viaSkill.stderr);
    assert.equal(viaSkill.json().status, "failed");
    assert.equal(made, 0);
    assert.deepEqual(fs.readdirSync(runsDir).filter((n) => n !== ".gitignore" && n !== "schedules"), []);
    // With the lock gone the schedule starts, and leaves no lock behind.
    fs.rmSync(lock);
    assert.equal(await cmdSchedule(["start", id, "--runs-dir", runsDir], starter(() => {})), 0);
    assert.equal(made, 1);
    assert.equal(fs.existsSync(lock), false);
  } finally {
    t.cleanup();
  }
});

test("a schedule folder that cannot be written is refused before a run is made", async (ctx) => {
  const t = tempHome();
  try {
    const { runsDir, id, folder } = savedIn(t.dir, t.env);
    // A read-only folder, as this process sees it: the tests may run as root, which a file mode does not stop.
    const write = fs.writeFileSync;
    ctx.mock.method(fs, "writeFileSync", (file: fs.PathOrFileDescriptor, ...rest: [string, fs.WriteFileOptions?]) => {
      if (String(file).startsWith(folder)) throw Object.assign(new Error(`EACCES: permission denied, open '${String(file)}'`), { code: "EACCES" });
      return write(file, ...rest);
    });
    let made = 0;
    const started = cmdSchedule(["start", id, "--runs-dir", runsDir], async (idea, _values, claim) => {
      claim(() => {
        made++;
        return RunStore.create(runsDir, idea, INIT);
      });
      return 0;
    });
    await assert.rejects(started, /cannot be written.*No run was made/);
    assert.equal(made, 0);
  } finally {
    t.cleanup();
  }
});

test("two starts of one schedule at the same moment make one run", async () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const folder = onlySchedule(t.dir);
    const tsx = pathToFileURL(path.join(ROOT, "node_modules/tsx/dist/loader.mjs")).href;
    const start = (): Promise<number | null> =>
      new Promise((resolve) => {
        spawn(process.execPath, ["--import", tsx, path.join(ROOT, "src/cli/bin-skill.ts"), "schedule", "start", path.basename(folder)], { cwd: t.dir, env: t.env, stdio: "ignore" }).on("close", resolve);
      });
    const codes = await Promise.all([start(), start(), start()]);
    const runs = fs.readdirSync(path.join(t.dir, ".aidea-board", "runs")).filter((n) => n !== ".gitignore");
    assert.equal(runs.length, 1, `exit codes ${codes.join(", ")}`);
    assert.equal(codes.filter((c) => c === 0).length, 1, `exit codes ${codes.join(", ")}`);
    assert.equal(readJson(path.join(folder, "schedule.json")).last_run, runs[0]);
    assert.equal(fs.existsSync(path.join(folder, "starting.lock")), false);
  } finally {
    t.cleanup();
  }
});

test("the help texts and SKILL.md name every flag schedule takes, and the skill saves the idea from a file", () => {
  const t = tempHome();
  try {
    for (const entry of ["bin", "bin-skill"] as const) {
      const help = cli(entry, ["--help"], { cwd: t.dir, env: t.env }).stdout;
      assert.match(help, /schedule .*--file idea\.md \[--title "a few words"\] \[--runs-dir DIR\] \[--json\]/);
      assert.match(help, /schedule list \[--runs-dir DIR\] \[--json\]/);
      assert.match(help, /schedule start <id> \[(run|start) flags\]/);
      assert.match(help, /without --file/);
    }
    // In a shell, backticks and $ in a quoted argument are run or expanded, so the skill never puts the idea on the command line.
    assert.doesNotMatch(cli("bin-skill", ["--help"], { cwd: t.dir, env: t.env }).stdout, /schedule "<idea>"/);
    const skill = fs.readFileSync(path.resolve(ROOT, "../../skills/aidea/SKILL.md"), "utf8");
    assert.doesNotMatch(skill, /schedule "<idea>"/);
    assert.match(skill, /schedule --file <that file> --title "<two to four words>"/);
    assert.match(skill, /Never put the idea's text on the command line/);
    assert.match(skill, /and the one file you save with `schedule --file`/);
    assert.match(skill, /`schedule list` \(each takes `--runs-dir`/);
    assert.match(skill, /refused with exit code 2 and a plain message/);
  } finally {
    t.cleanup();
  }
});

test("a linked runs folder does not stop saving or listing a schedule, only starting one", () => {
  const t = tempHome();
  try {
    // Saving and listing never use the runs folder, so a link there is not theirs to refuse.
    const outside = path.join(t.dir, "outside");
    fs.mkdirSync(outside);
    fs.mkdirSync(path.join(t.dir, ".aidea-board"));
    fs.symlinkSync(outside, path.join(t.dir, ".aidea-board", "runs"));
    const saved = cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const listed = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env });
    assert.equal(listed.status, 0, listed.stderr);
    assert.match(listed.stdout, /meal-plan/);
    const started = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 1, started.stdout);
    assert.match(String(started.json().reason), /symbolic link/);
    // The refusal offers --runs-dir, which looks for the schedule in another folder: it says what does start this one.
    assert.match(String(started.json().reason), /saved in this workspace, so a named runs folder does not hold it: remove the link to start it\.$/);
    const named = cli("bin-skill", ["schedule", "start", "last", "--runs-dir", outside], { cwd: t.dir, env: t.env });
    assert.equal(named.status, 2, named.stdout);
    assert.deepEqual(fs.readdirSync(outside), []);
  } finally {
    t.cleanup();
  }
});

test("a long title is stored as it is read back, so starting the schedule does not change it", () => {
  const t = tempHome();
  try {
    const long = "a weekly meal plan that a whole household can share and change together";
    const saved = cli("bin-skill", ["schedule", "--title", long, IDEA], { cwd: t.dir, env: t.env });
    assert.equal(saved.status, 0, saved.stderr);
    const file = path.join(onlySchedule(t.dir), "schedule.json");
    const before = String(readJson(file).title);
    assert.equal(before, long.slice(0, 40) + "…");
    const started = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr);
    assert.equal(readJson(file).title, before);
  } finally {
    t.cleanup();
  }
});

test("a run that the schedule cannot record is not kept", async () => {
  const t = tempHome();
  try {
    const { runsDir, id, folder } = savedIn(t.dir, t.env);
    const file = path.join(folder, "schedule.json");
    const good = fs.readFileSync(file, "utf8");
    // The record stops being one this build reads between the run being made and the run being recorded.
    // The cause is given as it comes, and the message stays whole sentences with or without its full stop.
    for (const [broken, message] of [
      ["{}", /could not be recorded in schedule \S+: .* this build reads 1\)\. No run was made\.$/],
      [JSON.stringify({ ...readJson(file), id: "2026-12-01-another-name" }), /could not be recorded in schedule \S+: .* did not write\. Save the idea again\. No run was made\.$/],
    ] as const) {
      fs.writeFileSync(file, good);
      let runDir = "";
      const started = cmdSchedule(["start", id, "--runs-dir", runsDir], async (idea, _values, claim) => {
        claim(() => {
          const run = RunStore.create(runsDir, idea, INIT);
          runDir = run.dir;
          fs.writeFileSync(file, broken);
          return run;
        });
        return 0;
      });
      await assert.rejects(started, message);
      assert.notEqual(runDir, "");
      assert.equal(fs.existsSync(runDir), false);
      assert.equal(fs.existsSync(path.join(folder, "starting.lock")), false);
    }
  } finally {
    t.cleanup();
  }
});

test("a run whose record cannot be written is not kept, and the schedule names no run", async (ctx) => {
  const t = tempHome();
  try {
    const { runsDir, id, folder } = savedIn(t.dir, t.env);
    let runDir = "";
    const started = cmdSchedule(["start", id, "--runs-dir", runsDir], async (idea, _values, claim) => {
      claim(() => {
        const run = RunStore.create(runsDir, idea, INIT);
        runDir = run.dir;
        // A full disk, from here on: the record is written to a temp file and renamed onto schedule.json.
        const rename = fs.renameSync;
        ctx.mock.method(fs, "renameSync", (from: fs.PathLike, to: fs.PathLike) => {
          if (String(to).endsWith("schedule.json")) throw Object.assign(new Error("ENOSPC: no space left on device, rename"), { code: "ENOSPC" });
          return rename(from, to);
        });
        return run;
      });
      return 0;
    });
    await assert.rejects(started, /could not be recorded in schedule \S+: ENOSPC.*\. No run was made\.$/);
    ctx.mock.restoreAll();
    assert.notEqual(runDir, "");
    assert.equal(fs.existsSync(runDir), false);
    assert.equal(fs.existsSync(path.join(folder, "starting.lock")), false);
    assert.equal(readJson(path.join(folder, "schedule.json")).last_run, undefined);
  } finally {
    t.cleanup();
  }
});

test("a run folder that cannot be removed is named, with the reason the run was not recorded", async (ctx) => {
  const t = tempHome();
  try {
    const { runsDir, id, folder } = savedIn(t.dir, t.env);
    let runDir = "";
    const started = cmdSchedule(["start", id, "--runs-dir", runsDir], async (idea, _values, claim) => {
      claim(() => {
        const run = RunStore.create(runsDir, idea, INIT);
        runDir = run.dir;
        fs.writeFileSync(path.join(folder, "schedule.json"), "{}");
        // What Windows answers while another program holds a file in the folder.
        const rm = fs.rmSync;
        ctx.mock.method(fs, "rmSync", (target: fs.PathLike, options?: fs.RmOptions) => {
          if (String(target) === run.dir) throw Object.assign(new Error("EBUSY: resource busy or locked, rmdir"), { code: "EBUSY" });
          return rm(target, options);
        });
        return run;
      });
      return 0;
    });
    const failure = await started.then(
      () => "",
      (e: Error) => e.message,
    );
    ctx.mock.restoreAll();
    assert.notEqual(runDir, "");
    // The first failure is the reason, and the message does not say that no run was made: the folder is still there.
    assert.match(failure, /could not be recorded in schedule \S+: .* this build reads 1\)\. /);
    assert.ok(failure.endsWith(`The run folder ${runDir} could not be removed: delete it by hand.`), failure);
    assert.doesNotMatch(failure, /No run was made|EBUSY/);
    assert.equal(fs.existsSync(path.join(folder, "starting.lock")), false);
  } finally {
    t.cleanup();
  }
});

test("a save that fails partway leaves no schedule folder behind", (ctx) => {
  const t = tempHome();
  try {
    const root = schedulesDir(t.dir);
    const write = fs.writeFileSync;
    // Each file a save writes into the folder it claimed, in the order it writes them.
    for (const name of [".gitignore", "schedule.json", "idea.md"]) {
      const mocked = ctx.mock.method(fs, "writeFileSync", (file: fs.PathOrFileDescriptor, ...rest: [string, fs.WriteFileOptions?]) => {
        if (path.dirname(String(file)) !== root && path.basename(String(file)).startsWith(name)) throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" });
        return write(file, ...rest);
      });
      assert.throws(() => ScheduleStore.create(root, IDEA, { title: "meal plan" }), /ENOSPC/, name);
      mocked.mock.restore();
      assert.deepEqual(fs.readdirSync(root).filter((n) => n !== ".gitignore"), [], name);
    }
    // The name is free again: the next save gets it, not "-2".
    assert.match(path.basename(ScheduleStore.create(root, IDEA, { title: "meal plan" }).dir), /-meal-plan$/);
  } finally {
    t.cleanup();
  }
});

test("a save that fails and cannot remove its folder still reports the failure that caused it", (ctx) => {
  const t = tempHome();
  try {
    const root = schedulesDir(t.dir);
    const write = fs.writeFileSync;
    ctx.mock.method(fs, "writeFileSync", (file: fs.PathOrFileDescriptor, ...rest: [string, fs.WriteFileOptions?]) => {
      if (path.basename(String(file)).startsWith("idea.md")) throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" });
      return write(file, ...rest);
    });
    const rm = fs.rmSync;
    ctx.mock.method(fs, "rmSync", (target: fs.PathLike, options?: fs.RmOptions) => {
      if (String(target).startsWith(root)) throw Object.assign(new Error("EBUSY: resource busy or locked, rmdir"), { code: "EBUSY" });
      return rm(target, options);
    });
    assert.throws(() => ScheduleStore.create(root, IDEA, { title: "meal plan" }), /ENOSPC/);
    ctx.mock.restoreAll();
    // The half-made folder is not a schedule, so it is not listed.
    const listed = cli("bin-skill", ["schedule", "list"], { cwd: t.dir, env: t.env });
    assert.match(listed.stdout, /^No schedules in /);
  } finally {
    t.cleanup();
  }
});

test("a key in a long title is masked before the title is cut, wherever the cut falls", () => {
  const t = tempHome();
  try {
    const key = "sk-ant-api03-" + "hT4mQ9xLw2Vb7RkYc0NpZ8sJd5FgA1uE6oIiB3tKy";
    const root = schedulesDir(t.dir);
    // The title is cut at 40 characters. Each save puts the key one character later, so the cut goes through every part of it.
    for (let before = 12; before <= 38; before++) {
      const store = ScheduleStore.create(root, IDEA, { title: `${"plan ".repeat(8).slice(0, before - 1)} ${key}` });
      const meta = fs.readFileSync(path.join(store.dir, "schedule.json"), "utf8");
      // No part of the key past its public prefix is left in the file.
      assert.ok(!meta.includes(key.slice(13, 17)), `${before}: ${meta}`);
    }
  } finally {
    t.cleanup();
  }
});

test("a key in a title this tool did not write is masked before the title is cut", () => {
  const t = tempHome();
  try {
    cli("bin-skill", ["schedule", "--title", "meal plan", IDEA], { cwd: t.dir, env: t.env });
    const folder = onlySchedule(t.dir);
    const file = path.join(folder, "schedule.json");
    // Every build masks a title when it saves it, so only an edited or planted file holds a key. Here the cut at 40
    // characters goes through the key and leaves a piece too short for the masking of what is printed to know.
    const key = "sk-" + "Q7xLm2Zp9Rt4Vb8Nc3Hd6Jf1Kg5Ws0Ye";
    const piece = key.slice(3, 9);
    fs.writeFileSync(file, JSON.stringify({ ...readJson(file), title: `a plan for the whole team ${key}` }));
    const listed = cli("bin-skill", ["schedule", "list", "--json"], { cwd: t.dir, env: t.env });
    assert.equal(listed.status, 0, listed.stderr);
    assert.ok(!listed.stdout.includes(piece), listed.stdout);
    // Starting writes the record back and names the run folder by the title: neither holds a piece of the key.
    const started = cli("bin-skill", ["schedule", "start", "last"], { cwd: t.dir, env: t.env });
    assert.equal(started.status, 0, started.stderr + started.stdout);
    assert.ok(!started.stdout.toLowerCase().includes(piece.toLowerCase()), started.stdout);
    assert.ok(!fs.readFileSync(file, "utf8").includes(piece), fs.readFileSync(file, "utf8"));
    assert.equal(readJson(file).title, "a plan for the whole team sk-…[redacted]");
  } finally {
    t.cleanup();
  }
});
