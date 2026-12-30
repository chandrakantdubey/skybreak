import { z } from "zod";
import type { RunStats } from "../scoring/types";
import { isValidInitials, normalizeInitials } from "./initials";

const stats = z.object({
  flick: z.object({
    spawned: z.number(),
    hits: z.number(),
    clicks: z.number(),
    hitTimesMs: z.array(z.number()).max(500),
  }),
  track: z.object({ onTargetMs: z.number(), totalMs: z.number() }),
  react: z.object({
    reactionTimesMs: z.array(z.number()).max(500),
    falseStarts: z.number(),
  }),
});

const submission = z.object({
  initials: z
    .string()
    .transform(normalizeInitials)
    .refine(isValidInitials, "invalid initials"),
  stats,
});

export interface Submission {
  initials: string;
  stats: RunStats;
}

export type ParseResult = { ok: true; value: Submission } | { ok: false; reason: string };

export function parseSubmission(input: unknown): ParseResult {
  const result = submission.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  const issue = result.error.issues[0];
  return { ok: false, reason: issue ? `${issue.path.join(".")}: ${issue.message}` : "invalid" };
}
