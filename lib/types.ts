export type NodeStatus = "not-started" | "learning" | "practising" | "applied" | "completed" | "review";
export type NodeKind = "section" | "topic" | "project" | "milestone" | "assessment" | "resource" | "custom";

export interface RoadmapNode {
  id: string;
  title: string;
  subtitle: string;
  kind: NodeKind;
  status: NodeStatus;
  x: number;
  y: number;
  progress: number;
  duration?: string;
  optional?: boolean;
  description?: string;
}

export interface RoadmapEdge { id: string; source: string; target: string; optional?: boolean }
export interface Roadmap { id: string; title: string; description: string; progress: number; nodes: RoadmapNode[]; edges: RoadmapEdge[] }
export interface LearningResource { id: string; title: string; source: string; type: "video" | "docs" | "course" | "article"; duration: string; status: string; tag: string }
export interface LearningTask { id: string; title: string; type: "Watch" | "Read" | "Practice" | "Build" | "Review"; due: string; done: boolean; node: string }
export interface Project { id: string; title: string; description: string; progress: number; readiness: number; milestone: string }

