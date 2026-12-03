import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { PipActionResult } from "@/features/pip/services/pip-actions";

/** Why the API refused, with every blocker of a gate (start, close) as its own line. */
export function ResultAlert({ result }: { result: PipActionResult | null }) {
  if (!result?.message) return null;
  return (
    <Alert variant="destructive" role="alert">
      <AlertTitle>{result.message}</AlertTitle>
      {result.blockers.length > 0 && (
        <AlertDescription>
          <ul className="list-disc ps-5">
            {result.blockers.map((blocker, index) => (
              <li key={`${index}-${blocker}`}>{blocker}</li>
            ))}
          </ul>
        </AlertDescription>
      )}
    </Alert>
  );
}
