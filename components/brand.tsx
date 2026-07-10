import { Waypoints } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className="brand"><span className="brand-mark"><Waypoints size={18} /></span>{!compact && <span>LearnSpace</span>}</div>;
}

