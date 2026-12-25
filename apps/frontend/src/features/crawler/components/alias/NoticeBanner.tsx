import { Notice } from "@/hooks/useNotice";

export function NoticeBanner({ notice }: { notice: Notice | null }) {
  if (!notice) return null;

  const color =
    notice.type === "success"
      ? "text-success bg-success/20 border-success/50"
      : "text-danger bg-danger/20 border-danger/50";

  return (
    <div role="status" className={`text-xs border p-3 rounded-lg ${color}`}>
      {notice.message}
    </div>
  );
}
