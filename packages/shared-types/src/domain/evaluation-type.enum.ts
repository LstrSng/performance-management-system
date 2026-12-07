import { z } from "zod";

/**
 * What a cycle evaluates for one participant. Not stored: the API derives it from the
 * template versions that the cycle froze, or from the cycle weights before they exist.
 */
export const EVALUATION_TYPES = ["goals", "behavioral", "both"] as const;

export const evaluationTypeSchema = z.enum(EVALUATION_TYPES);
export type EvaluationType = z.infer<typeof evaluationTypeSchema>;
