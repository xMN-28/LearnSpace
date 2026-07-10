import { currentUser } from "../../../../lib/server/auth";
import { ensureDatabase, openAIKey } from "../../../../lib/server/database";

const MODEL = "gpt-5.4-nano";
const roadmapSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "description", "sections", "projects"],
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    sections: {
      type: "array",
      minItems: 3,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "topics"],
        properties: {
          title: { type: "string" },
          topics: {
            type: "array",
            minItems: 2,
            maxItems: 7,
            items: { type: "string" },
          },
        },
      },
    },
    projects: {
      type: "array",
      minItems: 1,
      maxItems: 4,
      items: { type: "string" },
    },
  },
};

export async function POST(request: Request) {
  const user = await currentUser(request);
  if (!user)
    return Response.json(
      { error: "Sign in to generate a roadmap." },
      { status: 401 },
    );
  const {
    goal,
    level = "Some experience",
    style = "Balanced",
    weeklyHours = "5–8 hours",
  } = (await request.json()) as Record<string, string>;
  if (!goal?.trim() || goal.trim().length < 5)
    return Response.json(
      { error: "Describe a learning goal in at least five characters." },
      { status: 400 },
    );
  const key = openAIKey();
  if (!key)
    return Response.json(
      { error: "Roadmap generation is not configured on this server." },
      { status: 503 },
    );

  try {
    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        input: [
          {
            role: "developer",
            content:
              "Design a concise, practical learning roadmap. Put prerequisites first, avoid filler, include project checkpoints, and return only the requested structured data.",
          },
          {
            role: "user",
            content: `Goal: ${goal.trim()}\nCurrent level: ${level}\nLearning style: ${style}\nWeekly time: ${weeklyHours}`,
          },
        ],
        text: {
          format: {
            type: "json_schema",
            name: "learning_roadmap",
            strict: true,
            schema: roadmapSchema,
          },
        },
        reasoning: { effort: "low" },
        max_output_tokens: 2200,
      }),
    });
    if (!apiResponse.ok)
      throw new Error(`Provider request failed: ${apiResponse.status}`);
    const result = (await apiResponse.json()) as {
      output_text?: string;
      output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
    };
    const text =
      result.output_text ||
      result.output
        ?.flatMap((item) => item.content || [])
        .find((item) => item.type === "output_text")?.text;
    if (!text) throw new Error("Provider returned no structured output");
    const graph = JSON.parse(text) as {
      title: string;
      description: string;
      sections: Array<{ title: string; topics: string[] }>;
      projects: string[];
    };
    if (
      !graph.sections?.length ||
      graph.sections.some((section) => !section.topics?.length)
    )
      throw new Error("Generated graph failed validation");
    const id = crypto.randomUUID();
    await (await ensureDatabase())
      .prepare(
        "INSERT INTO generated_roadmaps (id, user_id, goal, title, graph_json, model) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(id, user.id, goal.trim(), graph.title, JSON.stringify(graph), MODEL)
      .run();
    return Response.json({ roadmap: { id, ...graph }, model: MODEL });
  } catch {
    return Response.json(
      {
        error:
          "We couldn’t generate this roadmap right now. Your goal is safe—please try again.",
      },
      { status: 502 },
    );
  }
}
