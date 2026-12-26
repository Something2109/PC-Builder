import { MAX_REFUSALS, RefusalGuard, RefusedError } from "./refusal-guard";
import { FetchError, isRetryableError } from "./retry";

const HOST = "shop.example";
const refuse = (status: number, retryAfterMs?: number) => () =>
  Promise.reject(new FetchError("no", status, retryAfterMs));

describe("RefusalGuard", () => {
  let guard: RefusalGuard;
  const send = (answer: () => Promise<unknown>, host = HOST) =>
    guard.watch(host, answer).catch((error) => error);
  beforeEach(() => (guard = new RefusalGuard()));

  it("stops after some refusals in a row, for this website only", async () => {
    for (let i = 1; i < MAX_REFUSALS; i++) {
      expect(await send(refuse(i % 2 ? 403 : 429))).toBeInstanceOf(FetchError);
    }
    expect(() => guard.check(HOST)).not.toThrow();

    const last = await send(refuse(403));
    expect(last).toBeInstanceOf(RefusedError);
    expect(isRetryableError(last)).toBe(false);
    expect(() => guard.check(HOST)).toThrow(`${HOST} refused ${MAX_REFUSALS} requests`);
    expect(() => guard.check("other.example")).not.toThrow();
    expect(() => guard.checkAll()).toThrow(RefusedError);
  });

  it("starts again after an answer, and does not count the other errors", async () => {
    for (let i = 0; i < 3 * MAX_REFUSALS; i++) {
      await send(refuse(404));
      await send(i % 3 ? refuse(403) : async () => "page");
    }
    expect(() => guard.checkAll()).not.toThrow();
  });

  it("stops at once when the website asks to wait for long", async () => {
    await send(refuse(429, 30_000));
    expect(() => guard.check(HOST)).not.toThrow();
    await send(refuse(429, 3_600_000));
    expect(() => guard.check(HOST)).toThrow("asked to wait 60 minutes");
  });
});
