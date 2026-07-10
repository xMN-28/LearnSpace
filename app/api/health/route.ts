import { ensureDatabase, openAIKey } from "../../../lib/server/database";

export async function GET() {
  try {
    const db = await ensureDatabase();
    await db.prepare("SELECT 1 AS ok").first();
    return Response.json({
      status: "healthy",
      database: "ready",
      ai: openAIKey() ? "configured" : "missing",
    });
  } catch {
    return Response.json(
      {
        status: "degraded",
        database: "unavailable",
        ai: openAIKey() ? "configured" : "missing",
      },
      { status: 503 },
    );
  }
}
