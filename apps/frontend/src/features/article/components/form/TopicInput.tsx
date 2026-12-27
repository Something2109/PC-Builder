import { Topics } from "@/utils/topics";

import { ChoiceGroup } from "./ChoiceGroup";

const OPTIONS = Topics.map((topic) => ({ value: topic, label: topic }));

/** Choose the topics whose page lists the article. Only those topics have a page. */
export function TopicInput({
  value,
  onChange,
}: Readonly<{ value: string[]; onChange: (topics: string[]) => void }>) {
  return <ChoiceGroup label="Topic" options={OPTIONS} value={value} onChange={onChange} />;
}
