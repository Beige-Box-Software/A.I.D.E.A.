// A schedule is a folder: the idea to run later, and a small JSON record of
// the flags the person typed. Starting it creates a normal ideation run.
// The folder is untrusted input, like a run folder: links are refused, fields
// are rebuilt, and a stored value never turns the safety screen off or loads
// a project's reviewers.

import fs from "node:fs";
import path from "node:path";
import { isTierChoice, type TierChoice } from "../core/board.ts";
import { isRedactionSafe } from "../core/redact.ts";
import { AGENT_ID, idList, newRunId, oneLine, refuseLinksBelow, RUN_ID_RE, RunError, RunStore } from "./store.ts";

export const SCHEDULE_FORMAT_VERSION = 1;
/** A small local cap, so a loop cannot queue unbounded later runs. */
export const MAX_SCHEDULES = 50;

export interface ScheduleRecord {
  version: number;
  id: string;
  created_at: string;
  title: string;
  tier: TierChoice;
  include: string[];
  exclude: string[];
  /** The run this schedule last started. A label: the run folder is read only to see whether it is still going. */
  last_run?: string;
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const IGNORE_ALL = "# AIDEA: a schedule holds an idea to run later. Delete this file to commit it.\n*\n";
const MAX_SAME_NAME = 500;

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
      title: typeof raw.title === "string" ? oneLine(raw.title, 40) : "",
      // A planted tier is ignored: standard is the default, and a tier never turns the safety screen off.
      tier: isTierChoice(raw.tier) ? raw.tier : "standard",
      include: idList(raw.include),
      exclude: idList(raw.exclude),
      ...(typeof raw.last_run === "string" && RUN_ID_RE.test(raw.last_run) ? { last_run: raw.last_run } : {}),
    };
    return { record, idea };
  }

  writeRecord(record: ScheduleRecord): void {
    this.files.writeJson("schedule.json", record);
  }

  static create(schedulesDir: string, idea: string, init: { title?: string; tier: TierChoice; include: string[]; exclude: string[] }): ScheduleStore {
    const root = path.resolve(schedulesDir);
    fs.mkdirSync(root, { recursive: true });
    writeIgnoreFile(path.join(root, ".gitignore"));
    const id = claimFolder(root, newRunId(idea, new Date(), init.title ?? ""));
    const store = new ScheduleStore(path.join(root, id));
    writeIgnoreFile(path.join(store.dir, ".gitignore"));
    const record: ScheduleRecord = {
      version: SCHEDULE_FORMAT_VERSION,
      id,
      created_at: new Date().toISOString(),
      title: init.title?.trim() ?? "",
      tier: init.tier,
      include: init.include.filter((x) => AGENT_ID.test(x)),
      exclude: init.exclude.filter((x) => AGENT_ID.test(x)),
    };
    store.writeRecord(record);
    store.files.writeText("idea.md", idea.trim() + "\n");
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

export function resolveSchedule(ref: string | undefined, schedulesDir: string): ScheduleStore {
  if (!ref) throw new RunError("Name the schedule: its folder, its id, or last.");
  if (ref === "last" || ref === "latest") {
    const latest = listSchedules(schedulesDir)[0];
    if (!latest) throw new RunError(`No schedules in ${schedulesDir}`);
    return new ScheduleStore(path.join(schedulesDir, latest.id));
  }
  const direct = path.resolve(ref);
  if (fs.existsSync(path.join(direct, "schedule.json"))) return new ScheduleStore(direct);
  if (!ref.includes("/") && !ref.includes("\\") && fs.existsSync(path.join(schedulesDir, ref, "schedule.json"))) {
    return new ScheduleStore(path.join(schedulesDir, ref));
  }
  const matches = listSchedules(schedulesDir).filter((s) => s.id.startsWith(ref));
  if (matches.length === 1 && matches[0]) return new ScheduleStore(path.join(schedulesDir, matches[0].id));
  if (matches.length > 1) throw new RunError(`"${ref}" matches ${matches.length} schedules; give more of the id.`);
  throw new RunError(`No schedule found at ${direct} or in ${schedulesDir}`);
}

export function refuseScheduleLinks(cwd: string, schedulesDir: string): void {
  refuseLinksBelow(cwd, schedulesDir);
}

/** Marks the run this schedule just started, so a second start can see that the first is still going. */
export function rememberRun(store: ScheduleStore, runId: string): void {
  const { record } = store.read();
  store.writeRecord({ ...record, last_run: runId });
}
