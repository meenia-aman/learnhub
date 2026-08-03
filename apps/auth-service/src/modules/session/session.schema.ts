import z from "zod";

/**
 * Validating the id as a UUID is a safety measure as well as input hygiene: Prisma drops
 * `undefined` values out of a where clause instead of rejecting them, so a malformed id
 * that reached the repository could widen a single-session revoke into a revoke-everything.
 */
export const SessionIdParamsSchema = z.object({
  sessionId: z.uuid({ message: "sessionId must be a valid uuid" }),
});

export type SessionIdParamsSchemaType = z.infer<typeof SessionIdParamsSchema>;
