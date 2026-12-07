/** The small label over a question: its number in its section. */
export function QuestionChip({ number }: { number: number }) {
  return (
    <span className="w-fit rounded-pms-tag border border-border bg-muted px-2 py-1 text-pms-label font-semibold tracking-[0.08em] text-(color:--pms-subtitle) uppercase">
      {`Question ${number}`}
    </span>
  );
}
