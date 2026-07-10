import type { LearningResource, LearningTask, Project, Roadmap } from "./types";

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export const roadmap: Roadmap = {
  id: "agentic-ai",
  title: "Agentic AI Engineer",
  description: "A practical path from Python foundations to dependable multi-agent systems.",
  progress: 42,
  nodes: [
    { id: "s1", title: "01 · Foundations", subtitle: "4 of 5 topics", kind: "section", status: "learning", x: 42, y: 76, progress: 80 },
    { id: "python", title: "Python for AI", subtitle: "Core language patterns", kind: "topic", status: "completed", x: 310, y: 28, progress: 100, duration: "6h" },
    { id: "api", title: "API fundamentals", subtitle: "HTTP, JSON & auth", kind: "topic", status: "completed", x: 310, y: 143, progress: 100, duration: "4h" },
    { id: "llm", title: "LLM foundations", subtitle: "Tokens, context & prompting", kind: "topic", status: "completed", x: 568, y: 82, progress: 100, duration: "7h" },
    { id: "s2", title: "02 · Agent workflows", subtitle: "2 of 6 topics", kind: "section", status: "learning", x: 820, y: 76, progress: 32 },
    { id: "tools", title: "Tool calling", subtitle: "Current focus · 3 tasks", kind: "topic", status: "practising", x: 1065, y: 10, progress: 64, duration: "5h", description: "Connect models to typed functions, validate arguments, execute safely, and return structured results." },
    { id: "state", title: "Agent state", subtitle: "Memory & checkpoints", kind: "topic", status: "learning", x: 1065, y: 138, progress: 28, duration: "6h" },
    { id: "rag", title: "RAG systems", subtitle: "Retrieval & grounding", kind: "topic", status: "not-started", x: 1328, y: 15, progress: 0, duration: "10h" },
    { id: "eval", title: "Agent evaluation", subtitle: "Traces, rubrics & tests", kind: "assessment", status: "not-started", x: 1328, y: 143, progress: 0, duration: "4h" },
    { id: "project", title: "Build a research agent", subtitle: "Project checkpoint", kind: "project", status: "not-started", x: 1590, y: 78, progress: 12, duration: "2–3 weeks" },
    { id: "ship", title: "Ship a reliable agent", subtitle: "Portfolio milestone", kind: "milestone", status: "not-started", x: 1850, y: 78, progress: 0 },
  ],
  edges: [
    { id: "e1", source: "s1", target: "python" }, { id: "e2", source: "s1", target: "api" },
    { id: "e3", source: "python", target: "llm" }, { id: "e4", source: "api", target: "llm" },
    { id: "e5", source: "llm", target: "s2" }, { id: "e6", source: "s2", target: "tools" },
    { id: "e7", source: "s2", target: "state" }, { id: "e8", source: "tools", target: "rag" },
    { id: "e9", source: "state", target: "eval" }, { id: "e10", source: "rag", target: "project" },
    { id: "e11", source: "eval", target: "project" }, { id: "e12", source: "project", target: "ship" },
  ],
};

export const resources: LearningResource[] = [
  { id: "r1", title: "Function calling with structured outputs", source: "OpenAI Cookbook", type: "docs", duration: "18 min", status: "In progress", tag: "Best overall" },
  { id: "r2", title: "Build a tool-using agent from scratch", source: "DeepLearning.AI", type: "video", duration: "42 min", status: "Saved", tag: "Hands-on" },
  { id: "r3", title: "Tool execution patterns and failure modes", source: "LearnSpace Guide", type: "article", duration: "12 min", status: "Recommended", tag: "Practical" },
];

export const tasks: LearningTask[] = [
  { id: "t1", title: "Finish the structured outputs guide", type: "Read", due: "Today", done: false, node: "Tool calling" },
  { id: "t2", title: "Implement a weather tool with validation", type: "Practice", due: "Today", done: false, node: "Tool calling" },
  { id: "t3", title: "Write down three failure modes", type: "Review", due: "Tomorrow", done: false, node: "Tool calling" },
  { id: "t4", title: "HTTP request exercise", type: "Practice", due: "Completed", done: true, node: "API fundamentals" },
];

export const projects: Project[] = [
  { id: "p1", title: "Build a research agent", description: "Search, retrieve, synthesize, and cite reliable sources.", progress: 18, readiness: 72, milestone: "Connect the first tool" },
  { id: "p2", title: "Personal knowledge assistant", description: "Ground answers in a private document collection.", progress: 0, readiness: 44, milestone: "Waiting on RAG systems" },
];

export const learnSpaceService = {
  async getRoadmap() { await delay(); return roadmap; },
  async getResources() { await delay(); return resources; },
  async getTasks() { await delay(); return tasks; },
  async generateRoadmap(goal: string) { await delay(700); return { ...roadmap, title: goal || roadmap.title }; },
};
