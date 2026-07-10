import { currentUser } from "../../../lib/server/auth";
import { ensureDatabase } from "../../../lib/server/database";
export async function GET(request: Request) {
  const user = await currentUser(request);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const rows = await (await ensureDatabase())
    .prepare(
      "SELECT id, roadmap_id AS roadmapId, label, created_at AS createdAt FROM roadmap_versions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
    )
    .bind(user.id)
    .all();
  return Response.json({ versions: rows.results });
}
