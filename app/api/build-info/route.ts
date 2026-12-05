/* When the live site was built. Prerendered at `next build` (force-static), so
   the value only changes with a new deploy: the Studio's "Site bijwerken"
   button polls it to know when a requested deploy is live. */
export const dynamic = "force-static";

const builtAt = new Date().toISOString();

export function GET() {
  return Response.json({ builtAt, commit: process.env.COMMIT_REF?.slice(0, 7) ?? null });
}
