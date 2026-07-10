import {
  createSession,
  hashPassword,
  seedDemoUser,
} from "../../../../lib/server/auth";
import { ensureDatabase } from "../../../../lib/server/database";

export async function POST(request: Request) {
  try {
    await seedDemoUser();
    const { username, email, displayName, password } =
      (await request.json()) as Record<string, string>;
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username || ""))
      return Response.json(
        { error: "Username must be 3–24 letters, numbers, or underscores." },
        { status: 400 },
      );
    if (!email?.includes("@"))
      return Response.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    if (!displayName?.trim())
      return Response.json({ error: "Enter your name." }, { status: 400 });
    if (!password || password.length < 8)
      return Response.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 },
      );
    const db = await ensureDatabase();
    const id = crypto.randomUUID();
    try {
      await db
        .prepare(
          "INSERT INTO users (id, username, email, display_name, password_hash) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(
          id,
          username.toLowerCase(),
          email.toLowerCase(),
          displayName.trim(),
          await hashPassword(password),
        )
        .run();
    } catch {
      return Response.json(
        { error: "That username or email is already in use." },
        { status: 409 },
      );
    }
    const session = await createSession(id);
    return Response.json(
      {
        user: {
          id,
          username: username.toLowerCase(),
          email: email.toLowerCase(),
          displayName: displayName.trim(),
        },
      },
      { status: 201, headers: { "Set-Cookie": session.cookie } },
    );
  } catch {
    return Response.json(
      { error: "Account creation is temporarily unavailable." },
      { status: 500 },
    );
  }
}
