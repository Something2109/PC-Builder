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
      arguments: { use_case: "1440p gaming", budget: "25000000" },
    });
    const text = (plan.messages[0].content as { text: string }).text;
    assert.match(text, /Use case: 1440p gaming/);
    assert.match(text, /Budget in VND: 25000000/);
    assert.doesNotMatch(text, /Preferences:/);
    assert.match(text, /validate_build/);
    assert.match(text, /Split the budget/);
    assert.match(text, /price_max/);
    assert.match(text, /get_build_price on the finished list, with the budget/);
    assert.match(text, /Never invent/);
  });

  it("plan_build without a budget keeps the rules about prices", async () => {
    const plan = await session.client.getPrompt({
      name: "plan_build",
      arguments: { use_case: "office work" },
    });
    const text = (plan.messages[0].content as { text: string }).text;
    assert.doesNotMatch(text, /budget/i);
    assert.match(text, /get_build_price on the finished list\./);
    assert.match(text, /Never invent/);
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
