import type { CrawlSchedule } from "@pc-builder/shared/crawler";

const DAY = 24 * 60 * 60 * 1000;
/** The time is the one of Vietnam, where the shops are. It has no summer time. */
const VIETNAM_OFFSET = 7 * 60 * 60 * 1000;

export type ScheduleConfig = {
  /** In ms from midnight. Undefined when the schedule is off. */
  time?: number;
  shops: string[];
  error?: string;
};

/**
 * Read `CRAWL_TIME` (`03:30`, off when empty) and `CRAWL_SHOPS` (`hacom,gearvn`, all when empty).
 * A mistake turns the schedule off instead of crawling something else.
 */
export function readSchedule(
  env: Record<string, string | undefined>,
  sellers: string[]
): ScheduleConfig {
  const text = env.CRAWL_TIME?.trim();
  const shops = [...new Set((env.CRAWL_SHOPS ?? "").split(",").map((name) => name.trim()))].filter(
    Boolean
  );
  if (!text) return { shops: [] };

  const [, hours, minutes] = text.match(/^([01]?\d|2[0-3]):([0-5]\d)$/) ?? [];
  if (!hours) return { shops: [], error: `CRAWL_TIME is not a time such as 03:30: ${text}` };

  const unknown = shops.filter((name) => !sellers.includes(name));
  if (unknown.length) {
    const known = sellers.join(", ");
    return { shops: [], error: `CRAWL_SHOPS has unknown shops: ${unknown.join(", ")} (${known})` };
  }

  const time = (Number(hours) * 60 + Number(minutes)) * 60 * 1000;
  return { time, shops: shops.length ? shops : sellers };
}

/** The next moment it is this time in Vietnam, after now. */
export function nextRun(time: number, now: number): number {
  const midnight = Math.floor((now + VIETNAM_OFFSET) / DAY) * DAY - VIETNAM_OFFSET;
  const today = midnight + time;
  return today > now ? today : today + DAY;
}

/** Crawl one shop after the other. The failure of one does not stop the next ones. */
export async function crawlInTurn(shops: string[], crawl: (name: string) => Promise<void>) {
  for (const name of shops) {
    try {
      await crawl(name);
    } catch (error) {
      console.error(`[Schedule] '${name}' could not be crawled:`, error);
    }
  }
}

/** Run every day at the time of the config. A day is skipped while the last run goes on. */
export function startSchedule(
  { time, shops, error }: ScheduleConfig,
  run: (shops: string[]) => Promise<void>
) {
  let next: number | undefined;
  let running = false;

  const plan = (after: number) => {
    if (time === undefined) return;
    next = nextRun(time, after);
    setTimeout(tick, next - Date.now()).unref();
  };

  const tick = () => {
    const planned = next!;
    // A timer can be a little early, which must not run the same day twice.
    plan(Math.max(planned, Date.now()));
    if (running) return console.warn("[Schedule] The last run is not finished: skipped");

    running = true;
    console.log(`[Schedule] Crawling ${shops.join(", ")}`);
    void run(shops)
      .catch((failure) => console.error("[Schedule] The run failed:", failure))
      .finally(() => (running = false));
  };

  if (error) console.error(`[Schedule] Off: ${error}`);
  plan(Date.now());
  if (next) console.log(`[Schedule] ${shops.join(", ")} on ${new Date(next).toISOString()}`);

  return {
    status: (): CrawlSchedule => ({
      next: next === undefined ? null : new Date(next).toISOString(),
      ...{ shops, running, error },
    }),
  };
}
