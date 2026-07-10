"use client";

import { useMemo, useState } from "react";
import { BookOpen, Check, Diamond, FlaskConical, FolderKanban, Play, Sparkles, Star } from "lucide-react";
import { roadmap } from "../lib/mock-service";
import type { NodeKind, RoadmapNode } from "../lib/types";

const icons: Record<NodeKind, typeof BookOpen> = {
  section: FolderKanban, topic: BookOpen, project: FlaskConical, milestone: Star,
  assessment: Diamond, resource: Play, custom: Sparkles,
};

export function RoadmapVisual({ compact = false, onSelect }: { compact?: boolean; onSelect?: (node: RoadmapNode) => void }) {
  const [selected, setSelected] = useState("tools");
  const nodes = compact ? roadmap.nodes.filter((n) => ["s1", "python", "api", "llm", "s2", "tools", "state", "project"].includes(n.id)) : roadmap.nodes;
  const edges = useMemo(() => roadmap.edges.filter((e) => nodes.some((n) => n.id === e.source) && nodes.some((n) => n.id === e.target)), [nodes]);
  const nodeMap = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);
  const width = compact ? 1350 : 2070;

  return <div className={`roadmap-stage ${compact ? "roadmap-compact" : ""}`}>
    <div className="roadmap-world" style={{ width }}>
      <svg className="roadmap-edges" viewBox={`0 0 ${width} 320`} aria-hidden="true">
        <defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
        {edges.map((edge) => { const a = nodeMap[edge.source]; const b = nodeMap[edge.target]; if (!a || !b) return null; return <path key={edge.id} d={`M ${a.x + 190} ${a.y + 53} C ${a.x + 225} ${a.y + 53}, ${b.x - 35} ${b.y + 53}, ${b.x} ${b.y + 53}`} markerEnd="url(#arrow)" />; })}
      </svg>
      {nodes.map((node) => {
        const Icon = icons[node.kind];
        return <button key={node.id} className={`map-node type-${node.kind} state-${node.status} ${selected === node.id ? "selected" : ""}`} style={{ left: node.x, top: node.y }} onClick={() => { setSelected(node.id); onSelect?.(node); }}>
          <span className="node-icon">{node.status === "completed" ? <Check size={15} /> : <Icon size={15} />}</span>
          <span className="node-copy"><strong>{node.title}</strong><small>{node.subtitle}</small></span>
          {node.progress > 0 && node.kind !== "section" && <span className="node-progress" style={{ "--p": `${node.progress}%` } as React.CSSProperties}>{node.progress}%</span>}
          {node.duration && <span className="node-duration">{node.duration}</span>}
        </button>;
      })}
    </div>
  </div>;
}

