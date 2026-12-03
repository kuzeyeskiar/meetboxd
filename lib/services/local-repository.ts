import { SEED_PROFILES } from "@/data/profiles";
import { DEFAULT_FILTERS, type Filters, type Match, type Message, type Profile, type Snapshot, type Swipe } from "../types";
import { newId } from "../utils";
import type { MeetboxdRepository } from "./repository";
import { seedLikesBack } from "./demo-engine";

const KEY = "meetboxd:state:v1";

const empty = (): Snapshot => ({ profile: null, swipes: [], matches: [], messages: [], filters: DEFAULT_FILTERS });

/** localStorage-backed repository. Works instantly, no setup required. */
export class LocalRepository implements MeetboxdRepository {
  readonly kind = "local" as const;
  readonly simulated = true;
  private state: Snapshot = empty();

  private read(): Snapshot {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      const parsed = JSON.parse(raw) as Partial<Snapshot>;
      return {
        profile: parsed.profile ?? null,
        swipes: parsed.swipes ?? [],
        matches: parsed.matches ?? [],
        messages: parsed.messages ?? [],
        filters: { ...DEFAULT_FILTERS, ...parsed.filters },
      };
    } catch {
      return empty();
    }
  }

  private write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      /* quota exceeded or private mode — state still lives in memory */
    }
  }

  async load(): Promise<Snapshot> {
    this.state = this.read();
    return structuredClone(this.state);
  }

  async listCandidates(): Promise<Profile[]> {
    return SEED_PROFILES;
  }

  async saveProfile(profile: Profile): Promise<Profile> {
    this.state.profile = profile;
    this.write();
    return profile;
  }

  async recordSwipe(swipe: Swipe, { me, them, score }: { me: Profile; them: Profile; score: number }): Promise<Match | null> {
    this.state.swipes = [...this.state.swipes.filter((s) => s.profileId !== swipe.profileId), swipe];
    let match: Match | null = null;
    const already = this.state.matches.find((m) => m.profileId === them.id);
    if (!already && seedLikesBack(me, them, swipe.action, score)) {
      match = { id: newId(), profileId: them.id, createdAt: swipe.at, score, via: swipe.action, lastReadAt: swipe.at };
      this.state.matches = [...this.state.matches, match];
    }
    this.write();
    return match;
  }

  async sendMessage(message: Message): Promise<void> {
    this.state.messages = [...this.state.messages, message];
    this.write();
  }

  async updateInvite(messageId: string, invite: NonNullable<Message["invite"]>): Promise<void> {
    this.state.messages = this.state.messages.map((m) => (m.id === messageId ? { ...m, invite } : m));
    this.write();
  }

  async unmatch(matchId: string): Promise<void> {
    this.state.matches = this.state.matches.filter((m) => m.id !== matchId);
    this.state.messages = this.state.messages.filter((m) => m.matchId !== matchId);
    this.write();
  }

  async markRead(matchId: string, at: string): Promise<void> {
    this.state.matches = this.state.matches.map((m) => (m.id === matchId ? { ...m, lastReadAt: at } : m));
    this.write();
  }

  async saveFilters(filters: Filters): Promise<void> {
    this.state.filters = filters;
    this.write();
  }

  async undoSwipe(profileId: string): Promise<void> {
    this.state.swipes = this.state.swipes.filter((s) => s.profileId !== profileId);
    this.write();
  }

  async resetSwipes(scope: "all" | "passes"): Promise<void> {
    this.state.swipes = scope === "all" ? [] : this.state.swipes.filter((s) => s.action !== "pass");
    this.write();
  }

  async restore(snapshot: Snapshot): Promise<Snapshot> {
    this.state = structuredClone(snapshot);
    this.write();
    return structuredClone(this.state);
  }

  async clearAll(): Promise<void> {
    this.state = empty();
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
}
