import { readImportFile } from "@pc-builder/shared/retailer/import";

const HEADER = "product,name,price,link,available";
const read = (...rows: string[]) => readImportFile([HEADER, ...rows].join("\n"));
const error = (row: string) => read(row).errors[0]?.message;

describe("readImportFile", () => {
  it("reads a list", () => {
    expect(read('cpu,"Intel Core i5-12400F, box",3290000,https://shop.example/a,no')).toEqual({
      items: [
        {
          product: "cpu",
          name: "Intel Core i5-12400F, box",
          price: 3290000,
          link: "https://shop.example/a",
          availability: false,
        },
      ],
      errors: [],
    });
  });

  it("reads a file of a Vietnamese Excel", () => {
    const { items, errors } = readImportFile(
      "\ufeffTên sản phẩm;Loại linh kiện;Giá bán;Đường dẫn;Tình trạng\r\n" +
        "RTX 4070;Card màn hình;16.990.000 ₫;https://shop.example/a;Còn hàng\r\n" +
        "RM850e;Nguồn;2.900.000đ;https://shop.example/b;Hết hàng\r\n"
    );

    expect(errors).toEqual([]);
    expect(items).toMatchObject([
      { product: "graphic_card", price: 16990000, availability: true },
      { product: "psu", price: 2900000, availability: false },
    ]);
  });

  it("takes a product as available when the list does not say", () => {
    const { items } = readImportFile("product,name,price,link\nram,A,900000,https://a.example/");

    expect(items[0].availability).toBe(true);
  });

  it("keeps the good rows, and tells the line of the others", () => {
    const { items, errors } = read(
      'cpu,"two\nlines",1000000,https://a.example/1,',
      "cpu,A,free,https://a.example/2,",
      "",
      "cpu,B,1000000,https://a.example/1,"
    );

    expect(items).toHaveLength(1);
    expect(errors).toEqual([
      { line: 4, message: 'The price "free" is not a number.' },
      { line: 6, message: "Same link as line 2." },
    ]);
  });

  it.each([
    ["an unknown product", "keyboard,A,1000000,https://a.example/,", "Unknown product"],
    ["no name", "cpu, ,1000000,https://a.example/,", "name is missing"],
    ["no price", "cpu,A,,https://a.example/,", "price is missing"],
    ["a price in thousands", "cpu,A,3.290,https://a.example/,", "too low"],
    ["a price with mixed separators", 'cpu,A,"3.290,000",https://a.example/,', "not a number"],
    ["a price that does not fit", "cpu,A,99999999999,https://a.example/,", "too high"],
    ["no link", "cpu,A,1000000,,", "https://"],
    ["a link that runs code", "cpu,A,1000000,javascript:alert(1),", "https://"],
    ["an unclear stock", "cpu,A,1000000,https://a.example/,maybe", "yes or no"],
  ])("refuses %s", (_, row, message) => {
    expect(error(row)).toContain(message);
  });

  it.each([
    ["an empty file", "", "empty"],
    ["missing columns", "name,price\nA,1", "Missing column: product, link"],
  ])("refuses %s", (_, content, message) => {
    expect(readImportFile(content)).toMatchObject({
      items: [],
      errors: [{ line: 1, message: expect.stringContaining(message) }],
    });
  });
});
