import { HostRateLimiter } from "./rate-limiter";

describe("HostRateLimiter", () => {
  let randomSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    randomSpy = jest.spyOn(Math, "random");
  });

  afterEach(() => {
    randomSpy.mockRestore();
    jest.useRealTimers();
  });

  it("applies default 1000ms delay with jitter centered at 1.0", async () => {
    randomSpy.mockReturnValue(0.5);
    const limiter = new HostRateLimiter();
    let done = false;

    const promise = limiter.wait(new URL("https://example.com/a")).then(() => {
      done = true;
    });

    await jest.advanceTimersByTimeAsync(999);
    expect(done).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await promise;
    expect(done).toBe(true);
  });

  it("bounds jitter between 0.8x and 1.2x of delayMs", async () => {
    const limiter = new HostRateLimiter();

    randomSpy.mockReturnValue(0);
    let minDone = false;
    const minPromise = limiter.wait(new URL("https://min.example.com"), 500).then(() => {
      minDone = true;
    });
    await jest.advanceTimersByTimeAsync(399);
    expect(minDone).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await minPromise;
    expect(minDone).toBe(true);

    randomSpy.mockReturnValue(1);
    let maxDone = false;
    const maxPromise = limiter.wait(new URL("https://max.example.com"), 500).then(() => {
      maxDone = true;
    });
    await jest.advanceTimersByTimeAsync(599);
    expect(maxDone).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    await maxPromise;
    expect(maxDone).toBe(true);
  });

  it("serializes requests to the same host and allows different hosts concurrently", async () => {
    randomSpy.mockReturnValue(0.5);
    const limiter = new HostRateLimiter();
    const order: string[] = [];

    const first = limiter
      .wait(new URL("https://a.example.com/1"), 100)
      .then(() => order.push("a1"));
    const second = limiter
      .wait(new URL("https://a.example.com/2"), 100)
      .then(() => order.push("a2"));
    const other = limiter
      .wait(new URL("https://b.example.com/1"), 100)
      .then(() => order.push("b1"));

    await jest.advanceTimersByTimeAsync(100);
    expect(order).toEqual(["a1", "b1"]);

    await jest.advanceTimersByTimeAsync(100);
    await Promise.all([first, second, other]);
    expect(order).toEqual(["a1", "b1", "a2"]);
  });
});
