import { currentUser } from "../../../lib/server/auth";
import { ensureDatabase } from "../../../lib/server/database";

const allowedKinds = new Set([
  "task",
  "note",
  "project",
  "resource",
  "custom-node",
  "evidence",
]);

async function requireUser(request: Request) {
  const user = await currentUser(request);
  if (!user) return null;
  return user;
}

function parseRow(row: Record<string, unknown>) {
  let data = {};
  try {
    data = JSON.parse(String(row.data_json || "{}"));
  } catch {
    data = {};
  }
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    ...data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const db = await ensureDatabase();
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim().toLowerCase();
  const result = q
    ? await db
        .prepare(
          "SELECT * FROM workspace_items WHERE user_id = ? AND (lower(title) LIKE ? OR lower(data_json) LIKE ?) ORDER BY updated_at DESC LIMIT 50",
        )
        .bind(user.id, `%${q}%`, `%${q}%`)
        .all()
    : await db
        .prepare(
          "SELECT * FROM workspace_items WHERE user_id = ? ORDER BY updated_at DESC LIMIT 250",
        )
        .bind(user.id)
        .all();
  const items = (result.results as Array<Record<string, unknown>>).map(
    parseRow,
  );
  return Response.json({
    items,
    grouped: Object.groupBy(items, (item) => String(item.kind)),
  });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: "Not signed in" }, { status: 401 });
  const payload = (await request.json()) as {
    action?: string;
    id?: string;
    kind?: string;
    title?: string;
    data?: Record<string, unknown>;
    roadmapId?: string;
    label?: string;
    snapshot?: unknown;
  };
  const db = await ensureDatabase();
  if (payload.action === "create") {
    if (
      !payload.kind ||
      !allowedKinds.has(payload.kind) ||
      !payload.title?.trim()
    )
      return Response.json(
        { error: "Invalid workspace item" },
        { status: 400 },
      );
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db
      .prepare(
        "INSERT INTO workspace_items (id, user_id, kind, title, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(
        id,
        user.id,
        payload.kind,
        payload.title.trim(),
        JSON.stringify(payload.data || {}),
        now,
        now,
      )
      .run();
    return Response.json(
      {
        item: {
          id,
          kind: payload.kind,
          title: payload.title.trim(),
          ...(payload.data || {}),
          createdAt: now,
          updatedAt: now,
        },
      },
      { status: 201 },
    );
  }
  if (payload.action === "update") {
    if (!payload.id)
      return Response.json({ error: "id is required" }, { status: 400 });
    const current = await db
      .prepare("SELECT * FROM workspace_items WHERE id = ? AND user_id = ?")
      .bind(payload.id, user.id)
      .first<Record<string, unknown>>();
    if (!current)
      return Response.json({ error: "Item not found" }, { status: 404 });
    const merged = {
      ...(JSON.parse(String(current.data_json || "{}")) as Record<
        string,
        unknown
      >),
      ...(payload.data || {}),
    };
    const now = new Date().toISOString();
    await db
      .prepare(
        "UPDATE workspace_items SET title = ?, data_json = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      )
      .bind(
        payload.title?.trim() || current.title,
        JSON.stringify(merged),
        now,
        payload.id,
        user.id,
      )
      .run();
    return Response.json({
      item: {
        id: payload.id,
        kind: current.kind,
        title: payload.title?.trim() || current.title,
        ...merged,
        updatedAt: now,
      },
    });
  }
  if (payload.action === "delete") {
    await db
      .prepare("DELETE FROM workspace_items WHERE id = ? AND user_id = ?")
      .bind(payload.id, user.id)
      .run();
    return Response.json({ ok: true });
  }
  if (payload.action === "version") {
    const id = crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO roadmap_versions (id, user_id, roadmap_id, label, snapshot_json) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(
        id,
        user.id,
        payload.roadmapId || "agentic-ai",
        payload.label || "Manual save",
        JSON.stringify(payload.snapshot || {}),
      )
      .run();
    return Response.json(
      { version: { id, label: payload.label || "Manual save" } },
      { status: 201 },
    );
  }
  return Response.json({ error: "Unsupported action" }, { status: 400 });
}
