import {
  createSession,
  seedDemoUser,
  verifyPassword,
} from "../../../../lib/server/auth";
import { ensureDatabase } from "../../../../lib/server/database";

export async function POST(request: Request) {
  try {
    await seedDemoUser();
    const { identifier, password } = (await request.json()) as {
      identifier?: string;
      password?: string;
    };
    if (!identifier?.trim() || !password)
      return Response.json(
        { error: "Enter your username and password." },
        { status: 400 },
      );
    const user = await (await ensureDatabase())
      .prepare(
        "SELECT id, username, email, display_name AS displayName, password_hash AS passwordHash FROM users WHERE lower(username) = lower(?) OR lower(email) = lower(?)",
      )
      .bind(identifier.trim(), identifier.trim())
      .first<{
        id: string;
        username: string;
        email: string;
        displayName: string;
        passwordHash: string;
      }>();
    if (!user || !(await verifyPassword(password, user.passwordHash)))
      return Response.json(
        { error: "That username or password is incorrect." },
        { status: 401 },
      );
    const session = await createSession(user.id);
    return Response.json(
      {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
        },
      },
      { headers: { "Set-Cookie": session.cookie } },
    );
  } catch {
    return Response.json(
      { error: "Sign in is temporarily unavailable." },
      { status: 500 },
    );
  }
}
