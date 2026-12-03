/**
 * JSON backups of everything Meetboxd keeps on this device (profile, swipes,
 * matches, messages, filters), so a demo profile survives a browser reset or
 * moves to another machine. Parsing is strict about shape and forgiving about
 * age: older backups without newer fields (watchlist, city filter) still load.
 */
import { DEFAULT_FILTERS, type Film, type Profile, type Snapshot } from "./types";

export const BACKUP_FORMAT = "meetboxd-backup";
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: Snapshot;
}

export class BackupError extends Error {
  constructor(public readonly code: "not-json" | "not-a-backup" | "newer-version" | "invalid-profile") {
    super(code);
    this.name = "BackupError";
  }
}

export function createBackup(snapshot: Snapshot, now = new Date()): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now.toISOString(), data: snapshot };
}

export function serializeBackup(snapshot: Snapshot, now = new Date()): string {
  return JSON.stringify(createBackup(snapshot, now), null, 2);
}

export function backupFilename(profile: Profile | null, now = new Date()): string {
  return `meetboxd-${profile?.username || "backup"}-${now.toISOString().slice(0, 10)}.json`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isFilm = (v: unknown): v is Film => isObj(v) && typeof v.id === "string" && typeof v.title === "string" && typeof v.year === "number";
const films = (v: unknown): Film[] => (Array.isArray(v) ? v.filter(isFilm) : []);
const arr = <T,>(v: unknown, ok: (x: unknown) => x is T): T[] => (Array.isArray(v) ? v.filter(ok) : []);

function validProfile(p: unknown): Profile {
  if (!isObj(p) || typeof p.id !== "string" || typeof p.displayName !== "string" || typeof p.username !== "string") throw new BackupError("invalid-profile");
  const favorites = films(p.favorites);
  if (favorites.length < 1) throw new BackupError("invalid-profile");
  return {
    ...(p as unknown as Profile),
    favorites,
    topFive: p.topFive ? films(p.topFive) : undefined,
    watchlist: p.watchlist ? films(p.watchlist) : undefined,
    directors: arr(p.directors, (x): x is string => typeof x === "string"),
    genres: (Array.isArray(p.genres) ? p.genres : []) as Profile["genres"],
  };
}

/** Parse and validate a backup file's text. Throws `BackupError`. */
export function parseBackup(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError("not-json");
  }
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT || !isObj(raw.data)) throw new BackupError("not-a-backup");
  if (typeof raw.version !== "number" || raw.version > BACKUP_VERSION) throw new BackupError("newer-version");
  const d = raw.data;
  const hasId = (x: unknown): x is { id: string } => isObj(x) && typeof x.id === "string";
  return {
    profile: d.profile ? validProfile(d.profile) : null,
    swipes: arr(d.swipes, (x): x is Snapshot["swipes"][number] => isObj(x) && typeof x.profileId === "string" && typeof x.action === "string"),
    matches: arr(d.matches, (x): x is Snapshot["matches"][number] => hasId(x) && typeof (x as Record<string, unknown>).profileId === "string"),
    messages: arr(d.messages, (x): x is Snapshot["messages"][number] => hasId(x) && typeof (x as Record<string, unknown>).matchId === "string"),
    filters: { ...DEFAULT_FILTERS, ...(isObj(d.filters) ? (d.filters as Partial<Snapshot["filters"]>) : {}) },
  };
}
