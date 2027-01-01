import { ProcessWriter } from "./ipc-writer";

describe("ProcessWriter", () => {
  const originalSend = process.send;

  afterEach(() => {
    if (originalSend === undefined) {
      delete process.send;
    } else {
      process.send = originalSend;
    }
  });

  it("forwards written objects to process.send when present", async () => {
    const send = jest.fn(
      (
        _message: unknown,
        _sendHandle: unknown,
        _options: unknown,
        callback?: (error: Error | null) => void
      ) => {
        callback?.(null);
        return true;
      }
    );
    process.send = send;

    const writer = new ProcessWriter();
    const payload = { type: "item", value: 42 };

    await new Promise<void>((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
      writer.write(payload);
      writer.end();
    });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(payload, undefined, undefined, expect.any(Function));
  });

  it("completes writes without throwing when process.send is undefined", async () => {
    delete process.send;
    const writer = new ProcessWriter();

    await expect(
      new Promise<void>((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
        writer.write({ type: "item" });
        writer.end();
      })
    ).resolves.toBeUndefined();
  });
});
