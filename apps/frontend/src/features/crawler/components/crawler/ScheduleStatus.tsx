import { useCrawlSchedule } from "../../hooks/useCrawlerControl";

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  dateStyle: "medium",
  timeStyle: "short",
});

/** Tells when the shops are crawled by themselves. The settings are the ones of the crawler. */
export default function ScheduleStatus() {
  const { data } = useCrawlSchedule();
  if (!data) return null;

  if (data.error) {
    return <p className="text-sm text-danger">The daily crawl is off. {data.error}</p>;
  }
  if (!data.next) {
    return (
      <p className="text-sm text-muted">The daily crawl is off. Set CRAWL_TIME to turn it on.</p>
    );
  }
  return (
    <p className="text-sm text-muted">
      {data.running ? "The daily crawl is running. Next one" : "Next daily crawl"}:{" "}
      {timeFormat.format(new Date(data.next))} in Vietnam ({data.shops.join(", ")})
    </p>
  );
}
