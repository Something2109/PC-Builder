import {
  ArticleDtoSchema,
  Blocks,
  Content,
  ContentName,
  createBlock,
  isContainer,
} from "@pc-builder/shared/article";

const dto = (content: unknown) => ({ title: "Title", standfirst: "", content });
const issues = (content: unknown) =>
  ArticleDtoSchema.safeParse(dto(content)).error?.issues.map(({ path, message }) => ({
    path: path.join("."),
    message,
  }));

const text = (id: string) => ({ id, type: ContentName.Paragraph, content: id });
const section = (id: string, ...content: unknown[]) => ({
  id,
  type: ContentName.Section,
  title: id,
  content,
});

describe("the blocks of an article", () => {
  it.each(Object.values(ContentName))("declares %s, and accepts a new one", (type) => {
    const block = createBlock(type);

    expect(ArticleDtoSchema.parse(dto([block])).content).toEqual([block]);
    expect(block).toMatchObject({ type, ...Blocks[type].empty });
  });

  it("knows which ones hold others", () => {
    expect(Object.values(ContentName).filter(isContainer).sort()).toEqual([
      ContentName.List,
      ContentName.Section,
    ]);
  });

  it("does not share the content of two new blocks", () => {
    const [first, second] = [createBlock(ContentName.Section), createBlock(ContentName.Section)];
    (first as Extract<Content, { title: string }>).content.push(createBlock(ContentName.Image));

    expect(second).toMatchObject({ content: [] });
    expect(first.id).not.toBe(second.id);
  });

  it("gives a list without a symbol the default one", () => {
    const list = { ...createBlock(ContentName.List), symbol: "" };

    expect(ArticleDtoSchema.parse(dto([list])).content).toMatchObject([{ symbol: "•" }]);
  });

  it("tells which block is wrong, at any depth", () => {
    const wrong = section("a", text("b"), section("c", { ...text("d"), content: 5 }));
    expect(issues([wrong])).toEqual([
      { path: "content.0.content.1.content.0.content", message: expect.stringMatching(/string/) },
    ]);

    expect(issues([section("a", { id: "b", type: "video" })])).toEqual([
      { path: "content.0.content.0.type", message: expect.any(String) },
    ]);
  });

  it("refuses two blocks with one id, at any depth", () => {
    expect(issues([text("a"), section("b", section("c", text("a")))])).toEqual([
      { path: "content.1.content.0.content.0.id", message: 'Two blocks have the id "a"' },
    ]);
    expect(issues([text("a"), section("b", text("c"))])).toBeUndefined();
  });
});
