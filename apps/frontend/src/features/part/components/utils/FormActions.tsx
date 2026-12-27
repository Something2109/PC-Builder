import { Button } from "@/ui/Button";
import { RowWrapper } from "@/ui/Layout/FlexWrapper";

/** The buttons of a form about an information. There is nothing to delete without `onDelete`. */
export function FormActions({ pending, onDelete }: { pending: boolean; onDelete?: () => void }) {
  if (pending) return <p className="button border-0">Saving...</p>;

  return (
    <RowWrapper>
      {onDelete && (
        <Button type="button" onClick={onDelete}>
          Delete
        </Button>
      )}
      <Button type="submit" className="w-full">
        Save
      </Button>
    </RowWrapper>
  );
}
