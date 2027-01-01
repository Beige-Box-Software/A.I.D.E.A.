// Save an ideation idea for this workspace and start that run later, on demand.
// Saving and listing call no model. Starting is a normal ideation run: the
// safety screen stays on unless this start command itself has --no-enhance.

import path from "node:path";
import { parseArgs } from "node:util";
import { MAX_PROMPT_CHARS } from "../core/board-limits.ts";
import { listSchedules, MAX_SCHEDULES, rememberRun, resolveSchedule, ScheduleStore } from "../run/schedule.ts";
import { listRuns, RunError, RunStore } from "../run/store.ts";
import { checkBoardFlags, loadRunAgents, parseOutcome, RUN_OPTIONS, runOptions } from "./commands-harness.ts";
import { loadUserConfig, parseTier, runsDirFrom, schedulesDirFrom } from "./context.ts";
import { csv, EXIT, out, printJson, readIdea, selfCommand, shellQuote, UsageError } from "./util.ts";

const SAVE_OPTIONS = {
  file: { type: "string", short: "f" },
  title: { type: "string" },
  include: { type: "string", multiple: true },
  exclude: { type: "string", multiple: true },
  tier: { type: "string" },
  "runs-dir": { type: "string" },
  json: { type: "boolean" },
} as const;

export type ScheduleStarter = (idea: string, values: Record<string, unknown>) => Promise<number>;

function schedulesDir(flag: unknown): string {
  return schedulesDirFrom(typeof flag === "string" ? flag : undefined);
}

function saveSchedule(argv: string[]): number {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: SAVE_OPTIONS });
  const idea = readIdea(positionals, values.file);
  if (idea.length > MAX_PROMPT_CHARS) throw new UsageError(`The idea is ${idea.length.toLocaleString()} characters; the limit is ${MAX_PROMPT_CHARS.toLocaleString()}.`);
  const loaded = loadUserConfig();
  const options = runOptions({ ...values, outcome: "ideation" }, true, false);
  // Saving never loads project reviewers and never skips the screen: those flags belong on start, from the person.
  options.projectAgents = false;
  options.enhance = true;
  checkBoardFlags({ ...options, projectAgents: loaded.config.projectAgents === true }, loadRunAgents({ ...options, projectAgents: false }));
  const dir = schedulesDir(values["runs-dir"]);
  if (listSchedules(dir).length >= MAX_SCHEDULES) throw new UsageError(`This workspace already holds ${MAX_SCHEDULES} schedules. Start or delete one before saving another.`);
  const store = ScheduleStore.create(dir, idea, { title: values.title, tier: parseTier(values.tier), include: csv(values.include), exclude: csv(values.exclude) });
  const { record } = store.read();
  if (values.json) {
    printJson({ status: "scheduled", id: record.id, dir: store.dir, start_command: `${selfCommand()} schedule start ${shellQuote(record.id)}` });
  } else {
    out(`Scheduled ${record.id}`);
    out(`Start it later with:\n  ${selfCommand()} schedule start ${shellQuote(record.id)}`);
  }
  return EXIT.ok;
}

function listSaved(argv: string[]): number {
  const { values } = parseArgs({ args: argv, allowPositionals: true, options: { "runs-dir": { type: "string" }, json: { type: "boolean" } } });
  const dir = schedulesDir(values["runs-dir"]);
  const schedules = listSchedules(dir);
  if (values.json) {
    printJson(schedules.map((s) => ({ id: s.id, created_at: s.created_at, title: s.title, tier: s.tier, last_run: s.last_run ?? null, dir: `${dir}/${s.id}` })));
    return EXIT.ok;
  }
  if (!schedules.length) out(`No schedules in ${dir}`);
  for (const s of schedules) out(`${s.created_at.slice(0, 16).replace("T", " ")}  ${s.tier.padEnd(8)} ${s.id}${s.last_run ? `  last ${s.last_run}` : ""}`);
  return EXIT.ok;
}

function runStillGoing(runsDir: string, runId: string): boolean {
  try {
    const status = new RunStore(path.join(runsDir, runId)).meta().status;
    return status === "in_progress" || status === "needs_answers";
  } catch {
    return false;
  }
}

async function startSaved(argv: string[], start: ScheduleStarter): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...RUN_OPTIONS, json: { type: "boolean" }, quiet: { type: "boolean", short: "q" }, out: { type: "string", short: "o" }, "synthesis-effort": { type: "string" }, concurrency: { type: "string" } },
  });
  parseOutcome(values.outcome);
  if (values.outcome && values.outcome !== "ideation") throw new UsageError("A scheduled run ends in an ideation report. Leave --outcome off, or pass --outcome ideation.");
  const dir = schedulesDir(values["runs-dir"]);
  let loaded;
  try {
    loaded = resolveSchedule(positionals[0], dir).read();
  } catch (e) {
    throw new UsageError(e instanceof Error ? e.message : String(e));
  }
  const runsDir = runsDirFrom(typeof values["runs-dir"] === "string" ? values["runs-dir"] : undefined);
  if (loaded.record.last_run && runStillGoing(runsDir, loaded.record.last_run)) {
    throw new UsageError(`Schedule ${loaded.record.id} still has run ${loaded.record.last_run} going. Finish or wait for that run before starting it again.`);
  }
  // Flags on this command win. A stored value never turns on --no-enhance or --project-agents.
  const startValues: Record<string, unknown> = {
    ...values,
    outcome: "ideation",
    title: typeof values.title === "string" ? values.title : loaded.record.title || undefined,
    tier: values.tier ?? loaded.record.tier,
    include: values.include ?? (loaded.record.include.length ? [loaded.record.include.join(",")] : undefined),
    exclude: values.exclude ?? (loaded.record.exclude.length ? [loaded.record.exclude.join(",")] : undefined),
  };
  const before = new Set(listRuns(runsDir).map((r) => r.id));
  const code = await start(loaded.idea, startValues);
  try {
    const created = listRuns(runsDir).find((r) => !before.has(r.id));
    if (created) rememberRun(resolveSchedule(loaded.record.id, dir), created.id);
  } catch (e) {
    if (!(e instanceof RunError)) throw e;
  }
  return code;
}

export async function cmdSchedule(argv: string[], start: ScheduleStarter): Promise<number> {
  const [sub, ...rest] = argv;
  if (sub === "list") return listSaved(rest);
  if (sub === "start") return startSaved(rest, start);
  if (sub === undefined) throw new UsageError('Save an idea with: schedule "<idea>", or list saved ones with: schedule list');
  // `schedule start` and `schedule list` are the subcommands; anything else is the idea to save, including a first word that is not a flag.
  return saveSchedule(argv);
}
