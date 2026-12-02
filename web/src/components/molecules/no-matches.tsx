import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";

/** The empty state of a list that a search or a filter emptied: it says so, and offers the way back. */
export function NoMatches({ message, onClear }: { message: string; onClear: () => void }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{message}</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button type="button" variant="outline" className="min-h-pms-touch rounded-pms-control" onClick={onClear}>
          Clear Filters
        </Button>
      </EmptyContent>
    </Empty>
  );
}
