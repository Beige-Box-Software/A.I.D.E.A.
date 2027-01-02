// Save an ideation idea for this workspace and start that run later, on demand.
// Saving and listing call no model. Starting is a normal ideation run: the
// safety screen stays on unless this start command itself has --no-enhance.

import path from "node:path";
import { parseArgs, type ParseArgsConfig } from "node:util";
import { MAX_PROMPT_CHARS } from "../core/board-limits.ts";
import { listSchedules, resolveSchedule, ScheduleStore } from "../run/schedule.ts";
import { oneLine, RunError, RunStore } from "../run/store.ts";
import { envSetting } from "../storage/paths.ts";
import { parseOutcome, RUN_OPTIONS } from "./commands-harness.ts";
import { runsDirFrom, schedulesDirFrom } from "./context.ts";
import { EXIT, out, printJson, readIdea, selfCommand, shellQuote, UsageError } from "./util.ts";

// No tier and no reviewer flags: the person chooses those on the command that starts the run, and a value
// stored in the schedule folder could be anyone's.
const SAVE_OPTIONS = {
  file: { type: "string", short: "f" },
  title: { type: "string" },
  "runs-dir": { type: "string" },
  json: { type: "boolean" },
} as const;

// The flags of start and run, without --file: the idea is the saved one.
const { file: _file, ...START_OPTIONS } = RUN_OPTIONS;

/** The flags an edition's own start command has beyond START_OPTIONS: the full CLI's output flags, none in the skill. */
export type StartOptions = NonNullable<ParseArgsConfig["options"]>;

/** Starts a run from the saved idea. It makes the run's folder through `claim`, which may refuse, and which records the run in the schedule before any step of the run. */
export type ScheduleStarter = (idea: string, values: Record<string, unknown>, claim: (create: () => RunStore) => RunStore) => Promise<number>;

function schedulesDir(flag: unknown): string {
  return schedulesDirFrom(typeof flag === "string" ? flag : undefined);
}

function saveSchedule(argv: string[]): number {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: SAVE_OPTIONS });
  // A subcommand written after a flag (schedule --json list) is not an idea to save.
  if (positionals[0] === "list" || positionals[0] === "start") throw new UsageError(`Write "schedule ${positionals[0]}" first, and its flags after it.`);
  // The idea is one quoted argument, so a second word means a mistyped command (schedule show <id>), not an idea to save.
  if (!values.file && positionals.length > 1) {
    throw new UsageError(`Unknown schedule command "${oneLine(positionals[0], 40)}". Use list or start, or give the idea as one quoted argument or with --file.`);
  }
  const idea = readIdea(positionals, values.file);
  const store = ScheduleStore.create(schedulesDir(values["runs-dir"]), idea, { title: values.title });
  const { record } = store.read();
  // The schedule sits with the runs folder this command was given, by the flag or the variable, so the printed command
  // names that folder too, in full: it then works in a shell without the variable and from another folder.
  const named = values["runs-dir"] ?? envSetting("RUNS_DIR");
  const startCommand = `${selfCommand()} schedule start ${shellQuote(record.id)}${named ? ` --runs-dir ${shellQuote(path.resolve(named))}` : ""}`;
  if (values.json) {
    printJson({ status: "scheduled", id: record.id, dir: store.dir, start_command: startCommand });
  } else {
    out(`Scheduled ${record.id}`);
    out(`Start it later with:\n  ${startCommand}`);
  }
  return EXIT.ok;
}

function listSaved(argv: string[]): number {
  const { values } = parseArgs({ args: argv, allowPositionals: true, options: { "runs-dir": { type: "string" }, json: { type: "boolean" } } });
  const dir = schedulesDir(values["runs-dir"]);
  const schedules = listSchedules(dir);
  if (values.json) {
    printJson(schedules.map((s) => ({ id: s.id, created_at: s.created_at, title: s.title, last_run: s.last_run ?? null, dir: `${dir}/${s.id}` })));
    return EXIT.ok;
  }
  if (!schedules.length) out(`No schedules in ${dir}`);
  for (const s of schedules) out(`${s.created_at.slice(0, 16).replace("T", " ")}  ${s.id}${s.last_run ? `  last ${s.last_run}` : ""}`);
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

async function startSaved(argv: string[], start: ScheduleStarter, editionOptions: StartOptions): Promise<number> {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { ...editionOptions, ...START_OPTIONS } });
  if (positionals.length > 1) throw new UsageError(`schedule start takes one schedule; "${oneLine(positionals[1], 40)}" is one word too many.`);
  parseOutcome(values.outcome);
  if (values.outcome && values.outcome !== "ideation") throw new UsageError("A scheduled run ends in an ideation report. Leave --outcome off, or pass --outcome ideation.");
  const dir = schedulesDir(values["runs-dir"]);
  let store;
  try {
    store = resolveSchedule(positionals[0], dir);
  } catch (e) {
    // No schedule by that name is a mistyped command, as it is for a run. A schedule folder that is refused (a link, another build's file) is not.
    if (e instanceof RunError) throw new UsageError(e.message);
    throw e;
  }
  const loaded = store.read();
  // The file may have been edited since it was saved: the limit that run and start put on an idea holds here too, before a run exists.
  if (loaded.idea.length > MAX_PROMPT_CHARS) {
    throw new RunError(`The idea saved in schedule ${loaded.record.id} is ${loaded.idea.length.toLocaleString()} characters; the limit is ${MAX_PROMPT_CHARS.toLocaleString()}. Save a shorter idea.`);
  }
  let runsDir: string;
  try {
    runsDir = runsDirFrom(typeof values["runs-dir"] === "string" ? values["runs-dir"] : undefined);
  } catch (e) {
    // Only the default runs folder is refused, as a link. That refusal offers --runs-dir, and the schedules of a named
    // runs folder are the ones inside it, so following it would not find this schedule.
    if (e instanceof RunError) throw new RunError(`${e.message} Schedule ${loaded.record.id} was saved in this workspace, so a named runs folder does not hold it: remove the link to start it.`);
    throw e;
  }
  const refuseWhileGoing = (lastRun: string | undefined): void => {
    if (lastRun && runStillGoing(runsDir, lastRun)) {
      throw new UsageError(`Schedule ${loaded.record.id} still has run ${lastRun} going. Finish that run (next or resume), or delete its folder, before starting the schedule again.`);
    }
  };
  // Refused here before the starter does anything, such as running a key command, and again when the run is made.
  refuseWhileGoing(loaded.record.last_run);
  // The folder supplies the idea and a title for the run's folder, nothing else: --no-enhance, --project-agents, the tier
  // and the reviewers are this command's own flags, as they are for start.
  const startValues: Record<string, unknown> = { ...values, outcome: "ideation", title: typeof values.title === "string" ? values.title : loaded.record.title || undefined };
  // The run is made and recorded inside the schedule's own step, which one command at a time is in. Another start may
  // have made its run since the check above, so the record is read again there: two starts never both go on.
  return start(loaded.idea, startValues, (create) =>
    store.startRun(() => {
      refuseWhileGoing(store.read().record.last_run);
      return create();
    }),
  );
}

export async function cmdSchedule(argv: string[], start: ScheduleStarter, startOptions: StartOptions = {}): Promise<number> {
  const [sub, ...rest] = argv;
  if (sub === "list") return listSaved(rest);
  if (sub === "start") return startSaved(rest, start, startOptions);
  if (sub === undefined) throw new UsageError('Save an idea with: schedule "<idea>", or list saved ones with: schedule list');
  // `schedule start` and `schedule list` are the subcommands; anything else is the idea to save, as one argument.
  return saveSchedule(argv);
}
