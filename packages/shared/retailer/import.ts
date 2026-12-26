import { CsvRow, readCsv } from "../csv";
import { Name as Products } from "../part/product";
import { RetailImportItem, RetailImportItemSchema } from "./Product";

export type ImportError = { line: number; message: string };
export type ImportFile = { items: RetailImportItem[]; errors: ImportError[] };

/** The most rows one file can have. */
export const MAX_IMPORT_ROWS = 5000;

/** Less than this is a price written in thousands. */
const MIN_PRICE = 10_000;

type Column = "product" | "name" | "price" | "link" | "available";

// Every name is written as toKey gives it.
const COLUMNS: Record<Column, string[]> = {
  product: ["product", "type", "category", "loai", "loai linh kien", "danh muc"],
  name: ["name", "product name", "ten", "ten san pham"],
  price: ["price", "gia", "gia ban"],
  link: ["link", "url", "duong dan"],
  available: ["available", "availability", "in stock", "con hang", "tinh trang"],
};
const REQUIRED: Column[] = ["product", "name", "price", "link"];

const PRODUCTS: Partial<Record<Products, string[]>> = {
  [Products.CPU]: ["bo vi xu ly", "vi xu ly"],
  [Products.GRAPHIC_CARD]: ["vga", "card man hinh", "card do hoa"],
  [Products.MAIN]: ["main", "motherboard", "bo mach chu"],
  [Products.RAM]: ["bo nho", "bo nho ram"],
  [Products.SSD]: ["o cung ssd"],
  [Products.HDD]: ["o cung hdd"],
  [Products.PSU]: ["nguon", "nguon may tinh", "power supply"],
  [Products.CASE]: ["vo case", "vo may tinh", "thung may"],
  [Products.COOLER]: ["tan nhiet khi", "air cooler"],
  [Products.AIO]: ["tan nhiet nuoc", "tan nhiet nuoc aio"],
  [Products.FAN]: ["quat", "quat tan nhiet"],
  [Products.ACCESSORY]: ["phu kien"],
};

const YES = ["1", "true", "yes", "x", "co", "con", "con hang", "in stock", "available"];
const NO = ["0", "false", "no", "khong", "het", "het hang", "out of stock"];

/** `Loại linh kiện` and `loai_linh_kien` are the same. */
const toKey = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const PRODUCT_BY_KEY = new Map(
  Object.values(Products).flatMap((product) =>
    [toKey(product), ...(PRODUCTS[product] ?? [])].map((key) => [key, product] as const)
  )
);

/** `3.290.000 ₫`, `3,290,000` or `3290000`; undefined for anything else. */
function toPrice(text: string): number | undefined {
  const value = text.replace(/₫|đ|vnd|vnđ|\s/gi, "");
  if (/^\d+$/.test(value)) return Number(value);
  if (/^\d{1,3}(\.\d{3})+$|^\d{1,3}(,\d{3})+$/.test(value)) {
    return Number(value.replace(/[.,]/g, ""));
  }
  return undefined;
}

/** Excel writes the separator of the language of the computer. */
function findSeparator(content: string): string {
  const [header] = content.split("\n", 1);
  const count = (separator: string) => header.split(separator).length;

  return [",", ";", "\t"].reduce((best, next) => (count(next) > count(best) ? next : best));
}

/** Read a list of prices. The rows with a mistake are left out, and told. */
export function readImportFile(content: string): ImportFile {
  const [header, ...rows] = readCsv(content, findSeparator(content));
  if (!header) return { items: [], errors: [{ line: 1, message: "The file is empty." }] };

  const keys = header.cells.map(toKey);
  const columns = Object.fromEntries(
    Object.entries(COLUMNS).map(([column, names]) => [
      column,
      keys.findIndex((key) => names.includes(key)),
    ])
  ) as Record<Column, number>;

  const missing = REQUIRED.filter((column) => columns[column] < 0);
  if (missing.length) {
    const message = `Missing column: ${missing.join(", ")}.`;
    return { items: [], errors: [{ line: header.line, message }] };
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    const message = `The file has ${rows.length} rows, more than ${MAX_IMPORT_ROWS}.`;
    return { items: [], errors: [{ line: header.line, message }] };
  }

  const file: ImportFile = { items: [], errors: [] };
  const lines = new Map<string, number>();
  for (const row of rows) {
    const { item, message } = readRow(row, columns);
    const first = item && lines.get(item.link);

    if (!item) file.errors.push({ line: row.line, message });
    else if (first) {
      file.errors.push({ line: row.line, message: `Same link as line ${first}.` });
    } else {
      lines.set(item.link, row.line);
      file.items.push(item);
    }
  }
  return file;
}

function readRow(
  { cells }: CsvRow,
  columns: Record<Column, number>
): { item: RetailImportItem; message?: undefined } | { item?: undefined; message: string } {
  const cell = (column: Column) => cells[columns[column]]?.trim() ?? "";

  const product = PRODUCT_BY_KEY.get(toKey(cell("product")));
  if (!product) return { message: `Unknown product "${cell("product")}".` };

  if (!cell("price")) return { message: "The price is missing." };
  const price = toPrice(cell("price"));
  if (price === undefined) return { message: `The price "${cell("price")}" is not a number.` };
  if (price < MIN_PRICE) {
    return { message: `The price "${cell("price")}" is too low: write all of it, in dong.` };
  }

  const available = toKey(cell("available"));
  if (available && !YES.includes(available) && !NO.includes(available)) {
    return { message: `Write yes or no instead of "${cell("available")}".` };
  }

  const { data, error } = RetailImportItemSchema.safeParse({
    product,
    price,
    name: cell("name"),
    link: cell("link"),
    availability: !NO.includes(available),
  });
  return data ? { item: data } : { message: error.issues[0].message };
}
