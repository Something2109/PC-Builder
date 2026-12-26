import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { connectClient, contextFor } from "./helpers";

describe("prompts", () => {
  let session: Awaited<ReturnType<typeof connectClient>>;

  before(async () => {
    session = await connectClient(contextFor("http://127.0.0.1:9/api"));
  });

  after(async () => {
    await session.close();
  });

  it("offers plan_build and review_build", async () => {
    const { prompts } = await session.client.listPrompts();
    assert.deepEqual(prompts.map((prompt) => prompt.name).sort(), ["plan_build", "review_build"]);
  });

  it("plan_build includes only the arguments given", async () => {
    const plan = await session.client.getPrompt({
      name: "plan_build",
      arguments: { use_case: "1440p gaming", budget: "1500 USD" },
    });
    const text = (plan.messages[0].content as { text: string }).text;
    assert.match(text, /Use case: 1440p gaming/);
    assert.match(text, /Budget: 1500 USD/);
    assert.doesNotMatch(text, /Preferences:/);
    assert.match(text, /validate_build/);
  });

  it("review_build includes the parts", async () => {
    const review = await session.client.getPrompt({
      name: "review_build",
      arguments: { parts: "Ryzen 7 7800X3D, B650 Tomahawk" },
    });
    const text = (review.messages[0].content as { text: string }).text;
    assert.match(text, /Ryzen 7 7800X3D, B650 Tomahawk/);
  });
});
