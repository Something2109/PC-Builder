import { crawlInTurn, nextRun, readSchedule, startSchedule } from "./schedule";

const SELLERS = ["gearvn", "hacom"];
const HOUR = 60 * 60 * 1000;
const at = (text: string) => Date.parse(text);

describe("readSchedule", () => {
  it("is off until a time is given", () => {
    for (const CRAWL_TIME of [undefined, "", " "]) {
      expect(readSchedule({ CRAWL_TIME, CRAWL_SHOPS: "hacom" }, SELLERS)).toEqual({ shops: [] });
    }
  });

  it("crawls every shop, or the chosen ones", () => {
    expect(readSchedule({ CRAWL_TIME: "03:30" }, SELLERS)).toEqual({
      time: 3.5 * HOUR,
      shops: SELLERS,
    });
    expect(readSchedule({ CRAWL_TIME: "3:30", CRAWL_SHOPS: " hacom, hacom," }, SELLERS)).toEqual({
      time: 3.5 * HOUR,
      shops: ["hacom"],
    });
  });

  it("stays off after a mistake, and says which", () => {
    for (const CRAWL_TIME of ["24:00", "3h30", "0330", "* * * * *"]) {
      const { time, error } = readSchedule({ CRAWL_TIME }, SELLERS);
      expect(time).toBeUndefined();
      expect(error).toContain(CRAWL_TIME);
    }
    expect(readSchedule({ CRAWL_TIME: "03:30", CRAWL_SHOPS: "hacom,nope" }, SELLERS)).toEqual({
      shops: [],
      error: expect.stringContaining("nope"),
    });
  });
});

it("finds the next time in Vietnam", () => {
  const time = 3.5 * HOUR;
  // 03:30 in Vietnam is 20:30 UTC of the day before.
  expect(nextRun(time, at("2026-12-26T20:00:00Z"))).toBe(at("2026-12-26T20:30:00Z"));
  expect(nextRun(time, at("2026-12-26T20:30:00Z"))).toBe(at("2026-12-27T20:30:00Z"));
  expect(nextRun(time, at("2026-12-26T23:00:00Z"))).toBe(at("2026-12-27T20:30:00Z"));
  expect(nextRun(0, at("2026-12-26T16:59:59Z"))).toBe(at("2026-12-26T17:00:00Z"));
});

it("crawls one shop at a time, also after a failure", async () => {
  jest.spyOn(console, "error").mockImplementation();
  const events: string[] = [];
  await crawlInTurn(["a", "b", "c"], async (name) => {
    events.push(`+${name}`);
    await Promise.resolve();
    if (name === "b") throw new Error("down");
    events.push(`-${name}`);
  });
  expect(events).toEqual(["+a", "-a", "+b", "+c", "-c"]);
});

describe("startSchedule", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at("2026-12-26T20:00:00Z") });
    for (const method of ["log", "warn", "error"] as const) {
      jest.spyOn(console, method).mockImplementation();
    }
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("runs once a day", async () => {
    const run = jest.fn().mockResolvedValue(undefined);
    const { status } = startSchedule({ time: 3.5 * HOUR, shops: SELLERS }, run);
    expect(status()).toMatchObject({ next: "2026-12-26T20:30:00.000Z", running: false });

    await jest.advanceTimersByTimeAsync(HOUR);
    expect(run).toHaveBeenCalledWith(SELLERS);
    expect(run).toHaveBeenCalledTimes(1);
    expect(status().next).toBe("2026-12-27T20:30:00.000Z");

    await jest.advanceTimersByTimeAsync(48 * HOUR);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("goes on the day after a failure", async () => {
    const run = jest.fn().mockRejectedValue(new Error("down"));
    startSchedule({ time: 3.5 * HOUR, shops: SELLERS }, run);

    await jest.advanceTimersByTimeAsync(25 * HOUR);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("skips a day while the last run goes on", async () => {
    let finish = () => {};
    const run = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const { status } = startSchedule({ time: 3.5 * HOUR, shops: SELLERS }, run);

    await jest.advanceTimersByTimeAsync(25 * HOUR);
    expect(run).toHaveBeenCalledTimes(1);
    expect(status().running).toBe(true);

    finish();
    await jest.advanceTimersByTimeAsync(24 * HOUR);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("does nothing when it is off", async () => {
    const run = jest.fn();
    const { status } = startSchedule({ shops: [] }, run);

    await jest.advanceTimersByTimeAsync(72 * HOUR);
    expect(run).not.toHaveBeenCalled();
    expect(status()).toEqual({ next: null, shops: [], running: false, error: undefined });
  });
});
