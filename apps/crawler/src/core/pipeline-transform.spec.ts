import { PipelineTransform } from "./pipeline-transform";

const collectStream = (stream: PipelineTransform<any, any>, inputs: unknown[]) =>
  new Promise<unknown[]>((resolve, reject) => {
    const out: unknown[] = [];
    stream.on("data", (chunk) => out.push(chunk));
    stream.on("end", () => resolve(out));
    stream.on("error", reject);
    for (const input of inputs) stream.write(input);
    stream.end();
  });

describe("PipelineTransform", () => {
  it("forwards single results and flattens array results", async () => {
    const single = new PipelineTransform<number, number>(async (n) => n * 2);
    expect(await collectStream(single, [1, 2, 3])).toEqual([2, 4, 6]);

    const expanded = new PipelineTransform<number, number[]>(async (n) => [n, n * 10]);
    expect(await collectStream(expanded, [1, 2])).toEqual([1, 10, 2, 20]);
  });

  it("drops incoming error objects without calling processFn", async () => {
    const processFn = jest.fn(async (n: number) => n + 1);
    const stream = new PipelineTransform(processFn);

    const out = await collectStream(stream, [1, { error: new Error("upstream") }, 2]);
    expect(out).toEqual([2, 3]);
    expect(processFn).toHaveBeenCalledTimes(2);
  });

  it("wraps thrown errors, normalizes non-Errors and invokes onError hook", async () => {
    const hook = jest.fn();
    const stream = new PipelineTransform<string, string>(
      async (item) => {
        if (item === "boom") throw new Error("failed");
        if (item === "str") throw "string failure";
        return item;
      },
      { onError: hook }
    );

    const out = (await collectStream(stream, ["ok", "boom", "str"])) as Array<
      string | { info: string; error: Error }
    >;

    expect(out[0]).toBe("ok");
    expect(out[1]).toMatchObject({ info: "boom", error: { message: "failed" } });
    expect((out[1] as { error: Error }).error).toBeInstanceOf(Error);
    expect(out[2]).toMatchObject({ info: "str", error: { message: "string failure" } });
    expect((out[2] as { error: Error }).error).toBeInstanceOf(Error);
    expect(hook).toHaveBeenCalledTimes(2);
  });

  it("runs up to concurrency items in parallel and waits in _flush until all finish", async () => {
    let active = 0;
    let maxActive = 0;
    const resolvers: (() => void)[] = [];

    const stream = new PipelineTransform<number, number>(
      async (n) => {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise<void>((resolve) => resolvers.push(resolve));
        active--;
        return n;
      },
      { concurrency: 2 }
    );

    const done = collectStream(stream, [1, 2, 3]);
    await new Promise((resolve) => setImmediate(resolve));
    expect(maxActive).toBe(2);
    expect(resolvers).toHaveLength(2);

    resolvers.shift()!();
    await new Promise((resolve) => setImmediate(resolve));
    expect(resolvers).toHaveLength(2);

    resolvers.shift()!();
    resolvers.shift()!();

    expect(await done).toEqual([1, 2, 3]);
  });
});
