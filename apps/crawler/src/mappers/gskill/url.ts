import { RecordReader } from "../core/reader";

/**
 * The parts of `https://www.gskill.com/product/<category>/<series id>/<id>/<slug>[-EOL]`.
 * The records have no name: the slug holds the part number or the model.
 */
export function readUrl(record: RecordReader) {
  const url = record.text("url");
  const match = url?.match(/\/product\/(\d+)\/(\d+)\/\d+\/([^/?#]+)$/);
  if (!match) return undefined;
  return { url, categoryId: match[1], seriesId: match[2], slug: match[3].replace(/-EOL$/, "") };
}
