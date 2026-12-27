import { mergeClass } from "@/ui/mergeClass";

/** The cover of an article: an uploaded picture, or a preset, which is a CSS gradient. */
export function Cover({
  cover,
  alt,
  className,
}: Readonly<{ cover: string; alt: string; className?: string }>) {
  const style = mergeClass("w-full h-full object-cover", className);

  return cover.startsWith("linear-gradient") ? (
    <div className={style} style={{ backgroundImage: cover }} />
  ) : (
    <img src={cover} alt={alt} className={style} />
  );
}
