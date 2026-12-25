/** The topics which have a page of their own, as /guide. */
export const Topics = ["introduction", "guide"] as const;

export function isTopic(value: string): value is (typeof Topics)[number] {
  return (Topics as readonly string[]).includes(value);
}
