import { RowWrapper } from "@/ui/Layout/FlexWrapper";

export function NotificationBar({
  message,
  remove,
  alert,
}: Readonly<{
  message: string;
  remove: () => void;
  alert: boolean;
}>) {
  return (
    <RowWrapper
      className={`rounded-xl p-2 justify-between font-bold text-on-accent ${
        alert ? "bg-danger-solid" : "bg-success-solid"
      }`}
    >
      <p>{message}</p>
      <button type="button" onClick={() => remove()}>
        X
      </button>
    </RowWrapper>
  );
}
