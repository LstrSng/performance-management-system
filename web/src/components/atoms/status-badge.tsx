import { Badge } from "@/components/ui/badge";
import {
  REVIEW_TONE_INK_CLASS,
  REVIEW_TONE_SURFACE_CLASS,
  type ReviewTone,
} from "@/constants/review-tones";

interface StatusBadgeProps {
  label: string;
  tone: ReviewTone;
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`h-auto max-w-full shrink rounded-pms-tag border-transparent whitespace-normal ${REVIEW_TONE_INK_CLASS[tone]} ${REVIEW_TONE_SURFACE_CLASS[tone]}`}
    >
      {/* The size sits on its own element: the class merger reads it as a color and drops one of the two. */}
      <span className="text-pms-label">{label}</span>
    </Badge>
  );
}
