// A schedule is a folder: the idea to run later, and a small JSON record of
// its title and the run it last started. Starting it creates a normal ideation run.
// The folder is untrusted input, like a run folder: links are refused, fields
// are rebuilt, and a stored value never turns the safety screen off, loads
// a project's reviewers, or chooses the tier or the reviewers. Those are the
// flags of the command that starts the run.

import fs from "node:fs";
import path from "node:path";
import { isRedactionSafe, redact } from "../core/redact.ts";
import { madeHere, newRunId, oneLine, RUN_ID_RE, RunError, RunStore } from "./store.ts";

export const SCHEDULE_FORMAT_VERSION = 1;
/**
 * A small local cap, so a loop cannot queue unbounded later runs.
 * shortcut: counted before the folder is claimed, so saves started together can pass it by a few; count after claimFolder if the cap must be exact.
 */
export const MAX_SCHEDULES = 50;

export interface ScheduleRecord {
  version: number;
  id: string;
  created_at: string;
  title: string;
  /** The run this schedule last started. The run folder of that name is read only to see whether it is still going. */
  last_run?: string;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const IGNORE_ALL = "# AIDEA: a schedule holds an idea to run later. Delete this file to commit it.\n*\n";
const MAX_SAME_NAME = 500;
const LOCK_FILE = "starting.lock";
const TITLE_MAX = 40;

/**
 * A title is one short line, made the same way when it is saved and when it is read, so the record a start writes back
 * is the one it read. It is masked before it is cut: a key that the cut went through would be too short for the
 * masking to know, and a schedule.json that this tool did not write can hold one.
 */
function shortTitle(value: unknown): string {
  return typeof value === "string" ? oneLine(redact(value), TITLE_MAX) : "";
}

function writeIgnoreFile(file: string): void {
  try {
    fs.writeFileSync(file, IGNORE_ALL, { encoding: "utf8", flag: "wx" });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
  }
}

function claimFolder(root: string, wanted: string): string {
  for (let n = 1; n <= MAX_SAME_NAME; n++) {
    const id = n === 1 ? wanted : `${wanted}-${n}`;
    if (!RUN_ID_RE.test(id) || !isRedactionSafe(id)) continue;
    try {
      fs.mkdirSync(path.join(root, id), { recursive: false });
      return id;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }
  }
  throw new RunError(`${root} already holds ${MAX_SAME_NAME} schedules named ${wanted}. Save it with another --title, or clear old schedules.`);
}

export class ScheduleStore {
  readonly dir: string;
  private readonly files: RunStore;

  constructor(dir: string) {
    this.dir = path.resolve(dir);
    this.files = new RunStore(this.dir);
  }

  read(): { record: ScheduleRecord; idea: string } {
    const raw = this.files.readJson<Record<string, unknown>>("schedule.json");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new RunError(`${this.dir} is not an AIDEA schedule (no schedule.json)`);
    if (raw.version !== SCHEDULE_FORMAT_VERSION) {
      const theirs = typeof raw.version === "number" && Number.isFinite(raw.version) ? String(raw.version) : "unknown";
      throw new RunError(`${this.dir} was made by a different version of AIDEA (format ${theirs}, this build reads ${SCHEDULE_FORMAT_VERSION})`);
    }
    const notOurs = (): never => {
      throw new RunError(`${this.dir} holds a schedule.json this tool did not write. Save the idea again.`);
    };
    if (typeof raw.id !== "string" || !RUN_ID_RE.test(raw.id) || raw.id !== path.basename(this.dir)) notOurs();
    if (typeof raw.created_at !== "string" || !ISO_RE.test(raw.created_at) || !Number.isFinite(Date.parse(raw.created_at))) notOurs();
    const idea = (this.files.readText("idea.md") ?? "").trim();
    if (!idea) throw new RunError(`${this.dir} has no idea to run.`);
    const record: ScheduleRecord = {
      version: SCHEDULE_FORMAT_VERSION,
      id: raw.id as string,
      created_at: raw.created_at as string,
      title: shortTitle(raw.title),
      // Joined into a path and printed: only an id that key masking leaves alone, as every id this tool makes is.
      ...(typeof raw.last_run === "string" && RUN_ID_RE.test(raw.last_run) && isRedactionSafe(raw.last_run) ? { last_run: raw.last_run } : {}),
    };
    return { record, idea };
  }

  writeRecord(record: ScheduleRecord): void {
    this.files.writeJson("schedule.json", record);
  }

  /**
   * Makes this schedule's next run and records it, as one step that one command at a time is in: `create` can
   * look at the schedule and refuse, and no second start gets between that look and the record. The lock file is
   * written before the run exists, so a folder that cannot be written is refused with no run made.
   * shortcut: a command killed inside this step leaves the lock file, and the refusal says to delete it; add stale-lock handling if that comes up.
   */
  startRun(create: () => RunStore): RunStore {
    const lock = this.files.path(LOCK_FILE);
    try {
      fs.writeFileSync(lock, "", { flag: "wx" });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "EEXIST") {
        throw new RunError(`Another command is starting schedule ${path.basename(this.dir)} right now. If none is, delete ${lock} and start it again.`);
      }
      throw new RunError(`The schedule folder ${this.dir} cannot be written (${(err as Error).message}), so the run could not be recorded in it. No run was made.`);
    }
    try {
      const run = create();
      try {
        this.writeRecord({ ...this.read().record, last_run: path.basename(run.dir) });
      } catch (err) {
        // The schedule would not know this run, and a second start would make another. Nothing has run in it yet:
        // it is the folder `create` made a moment ago, so it is removed and the command fails with no run made.
        // A folder that cannot be removed is named in place of that, with the failure that came first.
        const cause = (err as Error).message;
        let left = "No run was made.";
        try {
          fs.rmSync(run.dir, { recursive: true, force: true });
        } catch {
          left = `The run folder ${run.dir} could not be removed: delete it by hand.`;
        }
        throw new RunError(`The run could not be recorded in schedule ${path.basename(this.dir)}: ${cause}${/[.!?]$/.test(cause) ? "" : "."} ${left}`);
      }
      return run;
    } finally {
      fs.rmSync(lock, { force: true });
    }
  }

  static create(schedulesDir: string, idea: string, init: { title?: string }): ScheduleStore {
    const root = path.resolve(schedulesDir);
    // Checked where the folder is made, so every caller gets the cap, and before anything is written.
    if (listSchedules(root).length >= MAX_SCHEDULES) throw new RunError(`${root} already holds ${MAX_SCHEDULES} schedules. Delete one of its folders before saving another.`);
    fs.mkdirSync(root, { recursive: true });
    writeIgnoreFile(path.join(root, ".gitignore"));
    const id = claimFolder(root, newRunId(idea, new Date(), init.title ?? ""));
    const store = new ScheduleStore(path.join(root, id));
    const record: ScheduleRecord = {
      version: SCHEDULE_FORMAT_VERSION,
      id,
      created_at: new Date().toISOString(),
      title: shortTitle(init.title),
    };
    try {
      writeIgnoreFile(path.join(store.dir, ".gitignore"));
      store.writeRecord(record);
      store.files.writeText("idea.md", idea.trim() + "\n");
    } catch (err) {
      // A folder with half a schedule in it would keep this name and push the next save to "-2". It was made empty a moment ago, by this command.
      try {
        fs.rmSync(store.dir, { recursive: true, force: true });
      } catch {
        // The failure that stopped the save is the one to report.
      }
      throw err;
    }
    return store;
  }
}

export function listSchedules(schedulesDir: string): ScheduleRecord[] {
  let names: string[];
  try {
    names = fs.readdirSync(schedulesDir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
  const out: ScheduleRecord[] = [];
  for (const name of names) {
    try {
      const { record } = new ScheduleStore(path.join(schedulesDir, name)).read();
      if (record.id === name) out.push(record);
    } catch {
      /* not a schedule folder, another format, or a link (refused) */
    }
  }
  return out.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id));
}

/** The folder as the file system names it, so one folder reached by two spellings compares equal. */
function realPath(p: string): string {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

export function resolveSchedule(ref: string | undefined, schedulesDir: string): ScheduleStore {
  if (!ref) throw new RunError("Name the schedule: its id (schedule list), or last.");
  if (ref === "last" || ref === "latest") {
    // Like "last" for a run: the date is a value inside the folder, so one dated ahead of its own file is passed over.
    const all = listSchedules(schedulesDir);
    const latest = all.find((s) => madeHere(s.created_at, path.join(schedulesDir, s.id, "schedule.json")));
    if (!latest) {
      throw new RunError(all.length ? `None of the ${all.length} schedule(s) in ${schedulesDir} can be "last": each is dated in the future or later than its own file (a copied or cloned schedule folder). Name the schedule by its id (schedule list).` : `No schedules in ${schedulesDir}`);
    }
    return new ScheduleStore(path.join(schedulesDir, latest.id));
  }
  // Only a schedule in this command's schedules folder is started: its last run is looked up in this command's runs
  // folder, which is the wrong place for a schedule folder from anywhere else. A folder inside the schedules folder
  // is named by its id, so a folder of that name in the working folder never stands in for it.
  const direct = path.resolve(ref);
  const id = realPath(path.dirname(direct)) === realPath(schedulesDir) ? path.basename(direct) : ref;
  if (!id.includes("/") && !id.includes("\\") && fs.existsSync(path.join(schedulesDir, id, "schedule.json"))) {
    return new ScheduleStore(path.join(schedulesDir, id));
  }
  const matches = listSchedules(schedulesDir).filter((s) => s.id.startsWith(id));
  if (matches.length === 1 && matches[0]) return new ScheduleStore(path.join(schedulesDir, matches[0].id));
  if (matches.length > 1) throw new RunError(`"${id}" matches ${matches.length} schedules; give more of the id.`);
  throw new RunError(`No schedule "${oneLine(ref, 200)}" in ${schedulesDir}. A schedule is started where it was saved: from its own workspace, or with the --runs-dir it was saved with.`);
}
