"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Command,
  Compass,
  FileText,
  FlaskConical,
  Focus,
  FolderKanban,
  GraduationCap,
  Grid2X2,
  Home,
  Layers3,
  LayoutDashboard,
  Library,
  ListChecks,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  MousePointer2,
  PanelRightClose,
  Plus,
  Search,
  Settings,
  Share2,
  Sparkles,
  Target,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Brand } from "./brand";
import { RoadmapVisual } from "./roadmap-visual";
import {
  projects,
  resources,
  roadmap,
  tasks as seedTasks,
} from "../lib/mock-service";
import type { RoadmapNode } from "../lib/types";
import type { SessionUser } from "./auth-gate";

type View =
  | "home"
  | "roadmap"
  | "roadmaps"
  | "tasks"
  | "resources"
  | "projects"
  | "progress"
  | "create"
  | "notes";

const primaryNav = [
  ["home", "Home", Home],
  ["roadmaps", "My roadmaps", Compass],
  ["tasks", "Tasks", ListChecks],
  ["projects", "Projects", FolderKanban],
  ["resources", "Resources", Library],
  ["notes", "Notes", FileText],
] as const;

async function workspaceWrite(payload: Record<string, unknown>) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json()) as {
    item?: Record<string, unknown>;
    error?: string;
  };
  if (!response.ok)
    throw new Error(result.error || "Unable to save this change.");
  return result;
}

function useWorkspaceItems<T extends { id: string; title: string }>(
  kind: string,
  fallback: T[],
) {
  const [initialFallback] = useState(() => fallback);
  const [items, setItems] = useState<T[]>(initialFallback);
  useEffect(() => {
    fetch("/api/workspace", { credentials: "include" })
      .then((response) => response.json())
      .then(async (payload: { grouped?: Record<string, T[]> }) => {
        const stored = payload.grouped?.[kind];
        if (stored?.length) {
          setItems(stored);
          return;
        }
        const created = await Promise.all(
          initialFallback.map(async (entry) => {
            const { id: _id, title, ...data } = entry;
            void _id;
            const result = await workspaceWrite({
              action: "create",
              kind,
              title,
              data,
            });
            return result.item as T;
          }),
        );
        setItems(created);
      })
      .catch(() => undefined);
  }, [kind, initialFallback]);
  const create = async (title: string, data: Record<string, unknown>) => {
    const result = await workspaceWrite({
      action: "create",
      kind,
      title,
      data,
    });
    if (result.item) setItems((old) => [result.item as T, ...old]);
  };
  return { items, setItems, create };
}

export function AppWorkspace({ user }: { user: SessionUser }) {
  const [view, setView] = useState<View>("home");
  const [sidebar, setSidebar] = useState(true);
  const [palette, setPalette] = useState(false);
  const [selectedNode, setSelectedNode] = useState<RoadmapNode | null>(null);
  const [taskRows, setTaskRows] = useState(seedTasks);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    fetch("/api/workspace", { credentials: "include" })
      .then((response) => response.json())
      .then(async (payload: { grouped?: Record<string, typeof seedTasks> }) => {
        const stored = payload.grouped?.task;
        if (stored?.length) {
          setTaskRows(stored);
          return;
        }
        const created = await Promise.all(
          seedTasks.map(async (task) => {
            const result = await workspaceWrite({
              action: "create",
              kind: "task",
              title: task.title,
              data: {
                type: task.type,
                due: task.due,
                done: task.done,
                node: task.node,
              },
            });
            return result.item as unknown as (typeof seedTasks)[number];
          }),
        );
        setTaskRows(created);
      })
      .catch(() => undefined);
  }, []);
  const navigate = (next: View) => {
    setView(next);
    setSelectedNode(null);
    if (window.innerWidth < 800) setSidebar(false);
  };
  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  };

  return (
    <main className="app-root">
      <aside className={`app-sidebar ${sidebar ? "open" : "closed"}`}>
        <div className="sidebar-head">
          <Brand />
          <button
            className="icon-btn"
            aria-label="Collapse navigation"
            onClick={() => setSidebar(false)}
          >
            <PanelRightClose size={17} />
          </button>
        </div>
        <button className="new-roadmap" onClick={() => navigate("create")}>
          <Plus size={17} /> New roadmap <kbd>N</kbd>
        </button>
        <nav className="side-nav" aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {primaryNav.map(([id, label, Icon]) => (
            <button
              key={id}
              className={view === id ? "active" : ""}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id === "tasks" && <em>4</em>}
            </button>
          ))}
          <span className="nav-label nav-spaced">Discover</span>
          <button onClick={() => notify("Template gallery opened")}>
            <Grid2X2 size={17} />
            <span>Templates</span>
          </button>
          <button onClick={() => notify("Nothing shared with you yet")}>
            <Share2 size={17} />
            <span>Shared with me</span>
          </button>
        </nav>
        <div className="sidebar-roadmap">
          <span className="nav-label">Pinned roadmap</span>
          <button
            className={view === "roadmap" ? "active" : ""}
            onClick={() => navigate("roadmap")}
          >
            <span className="pin-dot" />{" "}
            <span>
              Agentic AI Engineer<small>42% complete</small>
            </span>
            <MoreHorizontal size={15} />
          </button>
          <div className="mini-progress">
            <i style={{ width: "42%" }} />
          </div>
        </div>
        <div className="sidebar-foot">
          <button>
            <Settings size={17} /> Settings
          </button>
          <button
            className="profile"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/sign-in";
            }}
            title="Sign out"
          >
            <span className="avatar">
              {user.displayName.slice(0, 2).toUpperCase()}
            </span>
            <span>
              {user.displayName}
              <small>@{user.username} · Sign out</small>
            </span>
            <ChevronDown size={15} />
          </button>
        </div>
      </aside>
      <section className="app-main">
        <header className="app-topbar">
          {!sidebar && (
            <button
              className="icon-btn"
              onClick={() => setSidebar(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
          )}
          <button className="global-search" onClick={() => setPalette(true)}>
            <Search size={16} />
            <span>Search your learning space</span>
            <kbd>⌘ K</kbd>
          </button>
          <div className="top-actions">
            <span className="sync">
              <span /> All changes saved
            </span>
            <button className="icon-btn">
              <CircleHelp size={18} />
            </button>
            <button className="icon-btn">
              <MessageSquareText size={18} />
            </button>
          </div>
        </header>
        <div className={`view-shell view-${view}`}>
          {renderView(
            view,
            navigate,
            setSelectedNode,
            taskRows,
            setTaskRows,
            notify,
            user,
          )}
        </div>
      </section>
      {selectedNode && (
        <NodePanel
          node={selectedNode}
          close={() => setSelectedNode(null)}
          notify={notify}
        />
      )}
      {palette && (
        <CommandPalette close={() => setPalette(false)} navigate={navigate} />
      )}
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </main>
  );
}

function renderView(
  view: View,
  navigate: (v: View) => void,
  setSelectedNode: (n: RoadmapNode) => void,
  taskRows: typeof seedTasks,
  setTaskRows: React.Dispatch<React.SetStateAction<typeof seedTasks>>,
  notify: (s: string) => void,
  user: SessionUser,
) {
  if (view === "roadmap")
    return (
      <RoadmapView
        setSelectedNode={setSelectedNode}
        notify={notify}
        navigate={navigate}
      />
    );
  if (view === "create") return <CreateView navigate={navigate} />;
  if (view === "tasks")
    return <TasksView rows={taskRows} setRows={setTaskRows} />;
  if (view === "resources") return <ResourcesView />;
  if (view === "projects") return <ProjectsView />;
  if (view === "roadmaps") return <RoadmapsView navigate={navigate} />;
  if (view === "progress") return <ProgressView />;
  if (view === "notes") return <NotesView />;
  return (
    <Dashboard
      navigate={navigate}
      setSelectedNode={setSelectedNode}
      taskRows={taskRows}
      user={user}
    />
  );
}

function PageHeading({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow?: string;
  title: string;
  copy: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{copy}</p>
      </div>
      {action}
    </div>
  );
}

function Dashboard({
  navigate,
  setSelectedNode,
  taskRows,
  user,
}: {
  navigate: (v: View) => void;
  setSelectedNode: (n: RoadmapNode) => void;
  taskRows: typeof seedTasks;
  user: SessionUser;
}) {
  const toolNode = roadmap.nodes.find((n) => n.id === "tools")!;
  return (
    <div className="dashboard page-pad">
      <PageHeading
        eyebrow="Friday, July 10"
        title={`Good morning, ${user.displayName}`}
        copy="One focused session can move your roadmap forward."
        action={
          <button className="button ghost">
            <CalendarDays size={16} /> Plan this week
          </button>
        }
      />
      <section className="continue-card">
        <div className="continue-art">
          <span className="pulse-ring">
            <Target size={24} />
          </span>
          <div className="path-line">
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="continue-content">
          <span className="card-kicker">
            <Sparkles size={14} /> Smart next step
          </span>
          <h2>Turn tool calls into dependable actions</h2>
          <p>
            Finish the structured outputs guide, then build a weather tool with
            argument validation.
          </p>
          <div className="continue-meta">
            <span>
              <BookOpen size={15} /> Tool calling
            </span>
            <span>
              <Clock3 size={15} /> 35–45 min
            </span>
            <span className="ready">Prerequisites ready</span>
          </div>
        </div>
        <div className="continue-action">
          <div className="progress-ring">
            <span>64%</span>
          </div>
          <button
            className="button primary"
            onClick={() => {
              navigate("roadmap");
              setTimeout(() => setSelectedNode(toolNode), 0);
            }}
          >
            Start focus session <Focus size={16} />
          </button>
        </div>
      </section>
      <div className="dashboard-grid">
        <section className="dash-section active-roadmaps">
          <div className="section-title">
            <div>
              <h2>Active roadmaps</h2>
              <p>Pick up where you left off</p>
            </div>
            <button onClick={() => navigate("roadmaps")}>View all</button>
          </div>
          <div
            className="roadmap-card featured"
            onClick={() => navigate("roadmap")}
          >
            <div className="roadmap-card-top">
              <span className="roadmap-symbol">
                <GraduationCap size={20} />
              </span>
              <span className="chip">In progress</span>
            </div>
            <h3>Agentic AI Engineer</h3>
            <p>22 of 48 topics completed</p>
            <div className="bar">
              <i style={{ width: "42%" }} />
            </div>
            <div className="card-foot">
              <span>42%</span>
              <span>Last opened 2h ago</span>
            </div>
          </div>
          <div className="roadmap-card">
            <div className="roadmap-card-top">
              <span className="roadmap-symbol mint">
                <Layers3 size={20} />
              </span>
              <span className="chip muted">Exploring</span>
            </div>
            <h3>Product design systems</h3>
            <p>5 of 31 topics completed</p>
            <div className="bar">
              <i style={{ width: "16%" }} />
            </div>
            <div className="card-foot">
              <span>16%</span>
              <span>Last opened Tuesday</span>
            </div>
          </div>
        </section>
        <section className="dash-section task-panel">
          <div className="section-title">
            <div>
              <h2>Up next</h2>
              <p>Tasks connected to your path</p>
            </div>
            <button onClick={() => navigate("tasks")}>All tasks</button>
          </div>
          <div className="task-list">
            {taskRows
              .filter((t) => !t.done)
              .slice(0, 3)
              .map((task) => (
                <div className="task-row" key={task.id}>
                  <span className={`task-type type-${task.type.toLowerCase()}`}>
                    {task.type[0]}
                  </span>
                  <div>
                    <strong>{task.title}</strong>
                    <small>
                      {task.node} · {task.due}
                    </small>
                  </div>
                  <button aria-label={`Complete ${task.title}`}>
                    <span />
                  </button>
                </div>
              ))}
          </div>
          <button className="quick-add">
            <Plus size={15} /> Add a learning task
          </button>
        </section>
        <section className="dash-section project-panel">
          <div className="section-title">
            <div>
              <h2>Project checkpoint</h2>
              <p>Apply what you’re learning</p>
            </div>
            <button onClick={() => navigate("projects")}>Open</button>
          </div>
          <div className="project-mini">
            <span className="project-icon">
              <FolderKanban size={20} />
            </span>
            <div>
              <h3>Build a research agent</h3>
              <p>6 of 9 required skills ready</p>
            </div>
            <strong>72%</strong>
          </div>
          <div className="skill-dots">
            {[1, 1, 1, 1, 1, 1, 0, 0, 0].map((v, i) => (
              <i className={v ? "ready" : ""} key={i} />
            ))}
          </div>
          <p className="hint">
            <Sparkles size={14} /> Tool calling unlocks your next project
            milestone.
          </p>
        </section>
        <section className="dash-section insight-panel">
          <span className="insight-icon">
            <Target size={19} />
          </span>
          <div>
            <span className="card-kicker">A gentle nudge</span>
            <h3>Practice before another tutorial</h3>
            <p>
              You’ve saved three resources on tool calling. The weather-tool
              exercise will likely teach you more now.
            </p>
            <button onClick={() => navigate("tasks")}>Open exercise →</button>
          </div>
        </section>
      </div>
    </div>
  );
}

function RoadmapView({
  setSelectedNode,
  notify,
  navigate,
}: {
  setSelectedNode: (n: RoadmapNode) => void;
  notify: (s: string) => void;
  navigate: (v: View) => void;
}) {
  const [tab, setTab] = useState("Canvas");
  const addCustomNode = async () => {
    const title = window.prompt("Name this custom roadmap node")?.trim();
    if (!title) return;
    await workspaceWrite({
      action: "create",
      kind: "custom-node",
      title,
      data: { roadmapId: roadmap.id, status: "not-started" },
    });
    notify(`Added “${title}” to your roadmap`);
  };
  const saveVersion = async () => {
    await workspaceWrite({
      action: "version",
      roadmapId: roadmap.id,
      label: "Manual canvas save",
      snapshot: roadmap,
    });
    notify("Roadmap version saved");
  };
  return (
    <div className="roadmap-page">
      <div className="roadmap-head">
        <div className="crumbs">
          My roadmaps <span>/</span> Agentic AI Engineer
        </div>
        <div className="roadmap-title">
          <div>
            <h1>{roadmap.title}</h1>
            <span>
              <span className="online-dot" /> Saved just now
            </span>
          </div>
          <div className="roadmap-head-actions">
            <button
              className="button ghost"
              onClick={() => notify("Share link copied")}
            >
              <Share2 size={16} /> Share
            </button>
            <button
              className="button primary"
              onClick={() =>
                setSelectedNode(roadmap.nodes.find((n) => n.id === "tools")!)
              }
            >
              <Focus size={16} /> Continue learning
            </button>
            <button
              className="icon-btn"
              onClick={saveVersion}
              title="Save roadmap version"
            >
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>
        <div className="roadmap-tabs">
          {[
            "Canvas",
            "Outline",
            "Progress",
            "Resources",
            "Projects",
            "Activity",
          ].map((item) => (
            <button
              className={tab === item ? "active" : ""}
              onClick={() => {
                setTab(item);
                if (item === "Progress") navigate("progress");
              }}
              key={item}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="canvas-wrap">
        <div className="canvas-toolbar">
          <button className="active" title="Select">
            <MousePointer2 size={17} />
          </button>
          <button title="Add node" onClick={addCustomNode}>
            <Plus size={17} />
          </button>
          <span />
          <button title="Zoom in">
            <ZoomIn size={17} />
          </button>
          <button title="Zoom out">
            <ZoomOut size={17} />
          </button>
          <button title="Reset zoom">
            <span className="zoom-label">82%</span>
          </button>
          <span />
          <button title="Focus mode">
            <Focus size={17} />
          </button>
        </div>
        <RoadmapVisual onSelect={setSelectedNode} />
        <div className="canvas-status">
          <span>
            <i className="done" /> Completed
          </span>
          <span>
            <i className="active" /> In progress
          </span>
          <span>
            <i /> Not started
          </span>
        </div>
        <div className="minimap">
          <div className="mini-map-lines" />
          <span />
        </div>
        <button className="canvas-add" onClick={addCustomNode}>
          <Plus size={18} /> Add node
        </button>
      </div>
    </div>
  );
}

function NodePanel({
  node,
  close,
  notify,
}: {
  node: RoadmapNode;
  close: () => void;
  notify: (s: string) => void;
}) {
  const [tab, setTab] = useState("Overview");
  return (
    <aside className="node-panel">
      <div className="node-panel-head">
        <div>
          <span className="chip current">Current focus</span>
          <h2>{node.title}</h2>
          <p>{node.subtitle}</p>
        </div>
        <button className="icon-btn" onClick={close} aria-label="Close node">
          <X size={19} />
        </button>
      </div>
      <div className="node-panel-progress">
        <div>
          <span>Learning progress</span>
          <strong>{node.progress}%</strong>
        </div>
        <div className="bar">
          <i style={{ width: `${node.progress}%` }} />
        </div>
      </div>
      <div className="node-tabs">
        {["Overview", "Resources", "Tasks", "Notes"].map((item) => (
          <button
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
            key={item}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="node-panel-body">
        {tab === "Overview" && (
          <>
            <section>
              <span className="panel-label">Why this matters</span>
              <p>
                {node.description ||
                  "This topic gives you the concepts and practical patterns needed for the next branch of your roadmap."}
              </p>
            </section>
            <section>
              <span className="panel-label">Learning objectives</span>
              <ul className="objective-list">
                <li>
                  <Check size={14} /> Define typed tool schemas and arguments
                </li>
                <li>
                  <Check size={14} /> Validate and execute tool calls safely
                </li>
                <li>
                  <Check size={14} /> Handle failures and return structured
                  results
                </li>
              </ul>
            </section>
            <section className="prereq">
              <span className="panel-label">Prerequisites</span>
              <div>
                <span>
                  <Check size={13} />
                </span>
                <p>
                  <strong>LLM foundations</strong>
                  <small>Completed</small>
                </p>
              </div>
              <div>
                <span>
                  <Check size={13} />
                </span>
                <p>
                  <strong>API fundamentals</strong>
                  <small>Completed</small>
                </p>
              </div>
            </section>
            <button
              className="button primary wide"
              onClick={() => notify("Focus session started")}
            >
              Start 35-minute focus session <Focus size={16} />
            </button>
          </>
        )}
        {tab === "Resources" && (
          <div className="panel-resource-list">
            {resources.map((r) => (
              <article key={r.id}>
                <span className="resource-type">
                  <BookOpen size={16} />
                </span>
                <div>
                  <span className="card-kicker">{r.tag}</span>
                  <h3>{r.title}</h3>
                  <p>
                    {r.source} · {r.duration}
                  </p>
                </div>
                <button>
                  <MoreHorizontal size={16} />
                </button>
              </article>
            ))}
          </div>
        )}
        {tab === "Tasks" && (
          <div className="panel-task-list">
            {seedTasks.slice(0, 3).map((t) => (
              <label key={t.id}>
                <input type="checkbox" />
                <span />
                <div>
                  <strong>{t.title}</strong>
                  <small>
                    {t.type} · {t.due}
                  </small>
                </div>
              </label>
            ))}
            <button className="button ghost wide">
              <Plus size={16} /> Add task
            </button>
          </div>
        )}
        {tab === "Notes" && (
          <>
            <div className="note-toolbar">
              <button>
                <strong>B</strong>
              </button>
              <button>
                <em>I</em>
              </button>
              <button>• List</button>
              <button>&lt;/&gt;</button>
            </div>
            <div
              className="note-editor"
              contentEditable
              suppressContentEditableWarning
            >
              <h3>Tool calling notes</h3>
              <p>
                A tool schema is a contract. Validate inputs before execution
                and keep model-facing errors concise.
              </p>
              <p>Key failure modes:</p>
              <ul>
                <li>Invalid or missing arguments</li>
                <li>Tool timeout or unavailable dependency</li>
                <li>Unexpected response shape</li>
              </ul>
            </div>
            <span className="autosave-note">Saved locally</span>
          </>
        )}
      </div>
    </aside>
  );
}

function CreateView({ navigate }: { navigate: (v: View) => void }) {
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generated, setGenerated] = useState<{
    title: string;
    description: string;
    sections: Array<{ title: string; topics: string[] }>;
    projects: string[];
  } | null>(null);
  const proceed = async () => {
    if (step === 2) {
      setGenerating(true);
      setGenerationError("");
      setStep(3);
      try {
        const response = await fetch("/api/roadmaps/generate", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            goal,
            level: "Some experience",
            style: "Balanced",
            weeklyHours: "5-8 hours",
          }),
        });
        const payload = (await response.json()) as {
          roadmap?: typeof generated;
          error?: string;
        };
        if (!response.ok || !payload.roadmap)
          throw new Error(payload.error || "Roadmap generation failed.");
        setGenerated(payload.roadmap);
        setGenerating(false);
        setStep(4);
      } catch (reason) {
        setGenerating(false);
        setGenerationError(
          reason instanceof Error
            ? reason.message
            : "Roadmap generation failed.",
        );
      }
    } else setStep(step + 1);
  };
  return (
    <div className="create-page page-pad">
      <div className="create-progress">
        {[1, 2, 3, 4].map((n) => (
          <span className={step >= n ? "active" : ""} key={n}>
            <i>{step > n ? <Check size={13} /> : n}</i>
            {["Goal", "Personalize", "Generate", "Review"][n - 1]}
          </span>
        ))}
      </div>
      {step === 1 && (
        <div className="create-card">
          <span className="creation-icon">
            <Sparkles size={24} />
          </span>
          <span className="eyebrow">Build your learning path</span>
          <h1>What do you want to learn?</h1>
          <p>
            Start broad or be specific. You’ll be able to shape every part of
            your roadmap before saving it.
          </p>
          <label>
            Your learning goal
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Become an agentic AI engineer and build reliable production agents"
            />
          </label>
          <div className="suggestions">
            {[
              "Learn machine learning",
              "Become a full-stack developer",
              "Master product design systems",
            ].map((s) => (
              <button onClick={() => setGoal(s)} key={s}>
                {s}
              </button>
            ))}
          </div>
          <button
            className="button primary create-next"
            disabled={!goal.trim()}
            onClick={proceed}
          >
            Shape my roadmap →
          </button>
        </div>
      )}
      {step === 2 && (
        <div className="create-card personalize">
          <span className="eyebrow">A path that fits you</span>
          <h1>How should we shape it?</h1>
          <p>
            Choose a few preferences now. You can change these later without
            losing your progress.
          </p>
          <div className="choice-group">
            <label>Current level</label>
            <div className="choice-row">
              {["New to this", "Some experience", "Advanced"].map((s, i) => (
                <button className={i === 1 ? "selected" : ""} key={s}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="choice-group">
            <label>Learning style</label>
            <div className="choice-row">
              {["Balanced", "Project-first", "Theory-first"].map((s, i) => (
                <button className={i === 0 ? "selected" : ""} key={s}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="choice-group">
            <label>Time each week</label>
            <div className="choice-row">
              {["2–4 hours", "5–8 hours", "9+ hours"].map((s, i) => (
                <button className={i === 1 ? "selected" : ""} key={s}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <button className="button primary create-next" onClick={proceed}>
            Generate roadmap <Sparkles size={16} />
          </button>
        </div>
      )}
      {step === 3 && (
        <div className="create-card generating">
          <div className="gen-orbit">
            <Sparkles size={25} />
            <i />
            <i />
            <i />
          </div>
          <h1>Building your learning path</h1>
          <p>We’re turning “{goal}” into a structured, editable roadmap.</p>
          <div className="generation-list">
            {[
              "Understanding your goal",
              "Mapping prerequisites",
              "Adding practice and projects",
              "Checking the learning order",
            ].map((s, i) => (
              <div
                className={i < 3 ? "done" : generating ? "active" : "done"}
                key={s}
              >
                <span>
                  {i < 3 ? <Check size={14} /> : <Sparkles size={14} />}
                </span>
                <p>
                  <strong>{s}</strong>
                  <small>
                    {
                      [
                        "Goal interpreted",
                        "Foundational skills identified",
                        "Practical checkpoints added",
                        "Validating connections",
                      ][i]
                    }
                  </small>
                </p>
              </div>
            ))}
          </div>
          {generationError && (
            <div className="auth-error" role="alert">
              {generationError}
              <button
                className="button ghost wide"
                onClick={() => {
                  setStep(2);
                  setGenerationError("");
                }}
              >
                Review and try again
              </button>
            </div>
          )}
        </div>
      )}
      {step === 4 && (
        <div className="review-card">
          <div>
            <span className="eyebrow">Your roadmap is ready</span>
            <h1>{generated?.title || goal || "Agentic AI Engineer"}</h1>
            <p>
              {generated?.description ||
                "Your structured roadmap is ready to review and edit on the canvas."}
            </p>
            <div className="review-stats">
              <span>
                <strong>
                  {generated?.sections.reduce(
                    (total, section) => total + section.topics.length,
                    0,
                  ) || 48}
                </strong>{" "}
                topics
              </span>
              <span>
                <strong>{generated?.projects.length || 4}</strong> projects
              </span>
              <span>
                <strong>{generated?.sections.length || 6}</strong> sections
              </span>
            </div>
            <button
              className="button primary"
              onClick={() => navigate("roadmap")}
            >
              Open my roadmap →
            </button>
          </div>
          <RoadmapVisual compact />
        </div>
      )}
    </div>
  );
}

function TasksView({
  rows,
  setRows,
}: {
  rows: typeof seedTasks;
  setRows: React.Dispatch<React.SetStateAction<typeof seedTasks>>;
}) {
  const toggle = async (task: (typeof seedTasks)[number]) => {
    const done = !task.done;
    setRows((old) =>
      old.map((item) => (item.id === task.id ? { ...item, done } : item)),
    );
    try {
      await workspaceWrite({ action: "update", id: task.id, data: { done } });
    } catch {
      setRows((old) =>
        old.map((item) =>
          item.id === task.id ? { ...item, done: !done } : item,
        ),
      );
    }
  };
  const addTask = async () => {
    const title = window
      .prompt("What learning task do you want to add?")
      ?.trim();
    if (!title) return;
    const result = await workspaceWrite({
      action: "create",
      kind: "task",
      title,
      data: {
        type: "Practice",
        due: "This week",
        done: false,
        node: "Agentic AI Engineer",
      },
    });
    if (result.item)
      setRows((old) => [
        result.item as unknown as (typeof seedTasks)[number],
        ...old,
      ]);
  };
  return (
    <div className="page-pad collection-page">
      <PageHeading
        title="Learning tasks"
        copy="Turn every topic into something concrete you can finish."
        action={
          <button className="button primary" onClick={addTask}>
            <Plus size={16} /> Add task
          </button>
        }
      />
      <div className="filter-row">
        <button className="active">All</button>
        <button>Today</button>
        <button>This week</button>
        <button>Completed</button>
        <span />
        <button>
          <Archive size={15} /> Group by roadmap
        </button>
      </div>
      <div className="collection-card">
        <div className="collection-head">
          <span>Task</span>
          <span>Type</span>
          <span>Roadmap topic</span>
          <span>Due</span>
        </div>
        {rows.map((r) => (
          <div className={`collection-row ${r.done ? "done" : ""}`} key={r.id}>
            <button className="task-check" onClick={() => toggle(r)}>
              {r.done && <Check size={14} />}
            </button>
            <strong>{r.title}</strong>
            <span className="chip">{r.type}</span>
            <span>{r.node}</span>
            <span>{r.due}</span>
            <button>
              <MoreHorizontal size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResourcesView() {
  const fallback = [
    ...resources,
    {
      ...resources[1],
      id: "r4",
      title: "Agent evaluation: a practical guide",
      source: "Anthropic Engineering",
      tag: "Advanced",
      status: "Saved",
    },
  ];
  const { items, create } = useWorkspaceItems("resource", fallback);
  const addResource = async () => {
    const title = window.prompt("Resource title")?.trim();
    if (!title) return;
    const source = window.prompt("Source or URL")?.trim() || "Personal link";
    await create(title, {
      source,
      type: "article",
      duration: "Self-paced",
      status: "Saved",
      tag: "User added",
    });
  };
  return (
    <div className="page-pad collection-page">
      <PageHeading
        title="Resource library"
        copy="Everything worth learning from, connected back to your roadmap."
        action={
          <button className="button primary" onClick={addResource}>
            <Plus size={16} /> Add resource
          </button>
        }
      />
      <div className="filter-row">
        <button className="active">All resources</button>
        <button>In progress</button>
        <button>Saved</button>
        <button>Completed</button>
        <span />
        <button>
          <Layers3 size={15} /> Agentic AI Engineer
        </button>
      </div>
      <div className="resource-grid">
        {items.map((r, i) => (
          <article className="resource-card" key={r.id}>
            <div className={`resource-cover cover-${i}`}>
              <span>{r.type}</span>
              <BookOpen size={25} />
            </div>
            <div>
              <span className="card-kicker">{r.tag}</span>
              <h3>{r.title}</h3>
              <p>{r.source}</p>
              <div className="resource-meta">
                <span>{r.duration}</span>
                <span>{r.status}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ProjectsView() {
  const { items, create } = useWorkspaceItems("project", projects);
  const addProject = async () => {
    const title = window.prompt("What do you want to build?")?.trim();
    if (!title) return;
    const description =
      window.prompt("Describe the project outcome")?.trim() ||
      "A practical learning project.";
    await create(title, {
      description,
      progress: 0,
      readiness: 25,
      milestone: "Define the first milestone",
    });
  };
  return (
    <div className="page-pad collection-page">
      <PageHeading
        title="Projects"
        copy="Use connected skills to build evidence—not just consume more content."
        action={
          <button className="button primary" onClick={addProject}>
            <Plus size={16} /> New project
          </button>
        }
      />
      <div className="project-grid">
        {items.map((p, i) => (
          <article className="project-card" key={p.id}>
            <div className={`project-banner banner-${i}`}>
              <FolderKanban size={26} />
              <span>{p.progress}% built</span>
            </div>
            <div className="project-card-body">
              <span className="card-kicker">Portfolio checkpoint</span>
              <h2>{p.title}</h2>
              <p>{p.description}</p>
              <div className="readiness">
                <div>
                  <span>Skill readiness</span>
                  <strong>{p.readiness}%</strong>
                </div>
                <div className="bar">
                  <i style={{ width: `${p.readiness}%` }} />
                </div>
              </div>
              <div className="next-milestone">
                <Target size={16} />
                <div>
                  <small>Next milestone</small>
                  <strong>{p.milestone}</strong>
                </div>
              </div>
              <button className="button ghost wide">Open project →</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function RoadmapsView({ navigate }: { navigate: (v: View) => void }) {
  const cards = [
    ["Agentic AI Engineer", 42, "22 of 48 topics", "indigo"],
    ["Product design systems", 16, "5 of 31 topics", "mint"],
    ["Public speaking", 8, "2 of 24 topics", "orange"],
  ] as const;
  return (
    <div className="page-pad collection-page">
      <PageHeading
        title="My roadmaps"
        copy="Every goal has a path. Keep yours clear, editable, and moving."
        action={
          <button className="button primary" onClick={() => navigate("create")}>
            <Plus size={16} /> New roadmap
          </button>
        }
      />
      <div className="roadmaps-grid">
        {cards.map(([name, p, meta, color], i) => (
          <article
            className="big-roadmap-card"
            onClick={() => i === 0 && navigate("roadmap")}
            key={name}
          >
            <div className={`roadmap-pattern ${color}`}>
              <Compass size={28} />
              <span>{p}%</span>
            </div>
            <div>
              <span className="chip">
                {i === 0 ? "In progress" : "Exploring"}
              </span>
              <h2>{name}</h2>
              <p>{meta}</p>
              <div className="bar">
                <i style={{ width: `${p}%` }} />
              </div>
              <div className="card-foot">
                <span>Updated {i === 0 ? "today" : "this week"}</span>
                <button>
                  <MoreHorizontal size={16} />
                </button>
              </div>
            </div>
          </article>
        ))}
        <button className="new-roadmap-card" onClick={() => navigate("create")}>
          <span>
            <Plus size={22} />
          </span>
          <strong>Build another path</strong>
          <small>Start with a goal or a template</small>
        </button>
      </div>
    </div>
  );
}

function ProgressView() {
  const branches = [
    ["Programming foundations", 80],
    ["LLM foundations", 68],
    ["Agent workflows", 32],
    ["RAG systems", 12],
    ["Deployment", 0],
  ];
  return (
    <div className="page-pad collection-page">
      <PageHeading
        eyebrow="Agentic AI Engineer"
        title="Progress that means something"
        copy="See what you understand, what you’ve applied, and where to focus next."
      />
      <div className="progress-layout">
        <section className="progress-hero">
          <div className="big-ring">
            <span>
              <strong>42%</strong>overall
            </span>
          </div>
          <div>
            <span className="card-kicker">Roadmap progress</span>
            <h2>22 of 48 required topics complete</h2>
            <p>
              You’re strongest in foundations. Agent workflows are the clearest
              next branch.
            </p>
            <button className="button primary">Continue tool calling →</button>
          </div>
        </section>
        <section className="branch-card">
          <div className="section-title">
            <div>
              <h2>Branch progress</h2>
              <p>Required topics only</p>
            </div>
          </div>
          {branches.map(([name, p]) => (
            <div className="branch-row" key={name}>
              <div>
                <span>{name}</span>
                <strong>{p}%</strong>
              </div>
              <div className="bar">
                <i style={{ width: `${p}%` }} />
              </div>
            </div>
          ))}
        </section>
        <section className="progress-stat">
          <span className="stat-icon">
            <FlaskConical size={20} />
          </span>
          <strong>6</strong>
          <span>practical exercises</span>
          <small>2 completed this week</small>
        </section>
        <section className="progress-stat">
          <span className="stat-icon mint">
            <BookOpen size={20} />
          </span>
          <strong>14</strong>
          <span>resources completed</span>
          <small>62% practice-to-content ratio</small>
        </section>
        <section className="risk-card">
          <Target size={20} />
          <div>
            <span className="card-kicker">Knowledge risk</span>
            <h3>Revisit asynchronous Python</h3>
            <p>
              Your agent-state branch depends on it, and confidence was last
              marked “low.”
            </p>
          </div>
          <button className="button ghost">Review topic</button>
        </section>
      </div>
    </div>
  );
}

function NotesView() {
  const fallbackNotes = [
    {
      id: "note-1",
      title: "Tool calling notes",
      roadmap: "Agentic AI Engineer",
      content:
        "A tool is a typed contract. Validate inputs before execution and keep errors concise.",
    },
    {
      id: "note-2",
      title: "RAG architecture summary",
      roadmap: "Agentic AI Engineer",
      content:
        "Retrieval quality depends on chunking, embeddings, ranking, and evaluation.",
    },
    {
      id: "note-3",
      title: "Design token decisions",
      roadmap: "Product design systems",
      content: "Tokens should encode intent rather than raw visual values.",
    },
  ];
  const { items, setItems, create } = useWorkspaceItems("note", fallbackNotes);
  const [activeId, setActiveId] = useState(fallbackNotes[0].id);
  const active = items.find((note) => note.id === activeId) || items[0];
  const addNote = async () => {
    const title = window.prompt("Note title")?.trim();
    if (!title) return;
    await create(title, {
      roadmap: "Agentic AI Engineer",
      content: "Start writing…",
    });
  };
  const saveNote = async (content: string) => {
    if (!active) return;
    setItems((old) =>
      old.map((note) => (note.id === active.id ? { ...note, content } : note)),
    );
    await workspaceWrite({
      action: "update",
      id: active.id,
      data: { content },
    });
  };
  return (
    <div className="page-pad notes-page">
      <PageHeading
        title="Connected notes"
        copy="Capture what matters and keep it attached to the concepts that gave it meaning."
        action={
          <button className="button primary" onClick={addNote}>
            <Plus size={16} /> New note
          </button>
        }
      />
      <div className="notes-layout">
        <aside>
          {items.map((note) => (
            <button
              className={note.id === active?.id ? "active" : ""}
              onClick={() => setActiveId(note.id)}
              key={note.id}
            >
              <FileText size={16} />
              <span>
                {note.title}
                <small>{note.roadmap}</small>
              </span>
            </button>
          ))}
          <div hidden>
            <button className="active">
              <FileText size={16} />
              <span>
                Tool calling notes<small>Agentic AI Engineer</small>
              </span>
            </button>
            <button>
              <FileText size={16} />
              <span>
                RAG architecture summary<small>Agentic AI Engineer</small>
              </span>
            </button>
            <button>
              <FileText size={16} />
              <span>
                Design token decisions<small>Product design systems</small>
              </span>
            </button>
          </div>
        </aside>
        <article className="note-document">
          <span className="chip">Linked to Tool calling</span>
          <h1>{active?.title || "Tool calling notes"}</h1>
          <p className="note-date">Last edited today · Autosaved</p>
          <h2>A tool is a typed contract</h2>
          <p
            contentEditable
            suppressContentEditableWarning
            onBlur={(event) => saveNote(event.currentTarget.innerText)}
          >
            {active?.content || "Start writing your note…"}
          </p>
          <blockquote>Never treat model output as trusted input.</blockquote>
          <h2>Failure handling checklist</h2>
          <ul>
            <li>Validate every argument against a strict schema</li>
            <li>Use bounded timeouts around external calls</li>
            <li>Return concise, actionable errors to the model</li>
            <li>Log enough context to reproduce a failure</li>
          </ul>
        </article>
      </div>
    </div>
  );
}

function CommandPalette({
  close,
  navigate,
}: {
  close: () => void;
  navigate: (v: View) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    Array<{ id: string; kind: string; title: string }>
  >([]);
  useEffect(() => {
    if (!query.trim()) return;
    const timer = window.setTimeout(() => {
      fetch(`/api/workspace?q=${encodeURIComponent(query)}`, {
        credentials: "include",
      })
        .then((response) => response.json())
        .then(
          (payload: {
            items?: Array<{ id: string; kind: string; title: string }>;
          }) => setResults(payload.items || []),
        )
        .catch(() => setResults([]));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query]);
  const actions: [
    [string, View, typeof Home],
    ...Array<[string, View, typeof Home]>,
  ] = [
    ["Open dashboard", "home", LayoutDashboard],
    ["Open Agentic AI roadmap", "roadmap", Compass],
    ["Create a new roadmap", "create", Plus],
    ["View learning tasks", "tasks", ListChecks],
    ["Search resources", "resources", Search],
  ];
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="command-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="command-input">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search or type a command…"
          />
          <kbd>ESC</kbd>
        </div>
        <span className="command-label">
          {query ? "Workspace results" : "Quick actions"}
        </span>
        {query &&
          results.map((result) => (
            <button
              key={result.id}
              onClick={() => {
                const target: View =
                  result.kind === "task"
                    ? "tasks"
                    : result.kind === "resource"
                      ? "resources"
                      : result.kind === "project"
                        ? "projects"
                        : "notes";
                navigate(target);
                close();
              }}
            >
              <Search size={17} />
              <span>
                {result.title}
                <small>{result.kind}</small>
              </span>
              <kbd>↵</kbd>
            </button>
          ))}
        {!query &&
          actions.map(([label, v, Icon]) => (
            <button
              key={label}
              onClick={() => {
                navigate(v);
                close();
              }}
            >
              <Icon size={17} />
              <span>{label}</span>
              <kbd>↵</kbd>
            </button>
          ))}
        <div className="command-foot">
          <span>
            <kbd>↑↓</kbd> Navigate
          </span>
          <span>
            <kbd>↵</kbd> Open
          </span>
          <span>
            <Command size={13} />K to toggle
          </span>
        </div>
      </div>
    </div>
  );
}
