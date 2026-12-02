const SCALE = ["1 Never", "2 Rarely", "3 Sometimes", "4 Often", "5 Always"];

/** The five steps of a rating scale question, in order. */
export function BehavioralScaleStrip() {
  return (
    <ol
      aria-label="Rating scale"
      className="flex flex-wrap justify-between gap-2 rounded-pms-control bg-muted/30 px-3 py-2 text-pms-label text-muted-foreground"
    >
      {SCALE.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
  );
}
