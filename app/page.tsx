"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  Compass,
  FileText,
  Focus,
  FolderKanban,
  GitBranch,
  Layers3,
  ListChecks,
  Menu,
  Play,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { Brand } from "../components/brand";
import { RoadmapVisual } from "../components/roadmap-visual";

export default function LandingPage() {
  const [mobile, setMobile] = useState(false);
  return (
    <main className="landing">
      <header className="marketing-nav">
        <Link href="/">
          <Brand />
        </Link>
        <nav className={mobile ? "open" : ""}>
          <a href="#how">How it works</a>
          <a href="#features">Product</a>
          <a href="#templates">Templates</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="nav-cta">
          <Link href="/sign-in" className="text-link">
            Sign in
          </Link>
          <Link href="/app" className="button primary">
            Build your roadmap <ArrowRight size={15} />
          </Link>
        </div>
        <button
          className="mobile-menu"
          onClick={() => setMobile(!mobile)}
          aria-label="Toggle menu"
        >
          {mobile ? <X /> : <Menu />}
        </button>
      </header>
      <section className="hero marketing-container">
        <div className="hero-copy">
          <span className="hero-pill">
            <Sparkles size={14} /> Your learning goal, mapped into action
          </span>
          <h1>
            Turn any learning goal into a path you can <em>actually follow.</em>
          </h1>
          <p>
            LearnSpace transforms a vague ambition into an editable visual
            roadmap—with clear prerequisites, practical projects, hand-picked
            resources, and one smart next step.
          </p>
          <div className="hero-actions">
            <Link href="/app" className="button primary large">
              Build your first roadmap <ArrowRight size={17} />
            </Link>
            <a href="#preview" className="button ghost large">
              <Play size={16} /> Explore a sample path
            </a>
          </div>
          <div className="hero-trust">
            <span>
              <Check size={14} /> Every suggestion is editable
            </span>
            <span>
              <Check size={14} /> Your notes stay connected
            </span>
            <span>
              <Check size={14} /> Built for active learning
            </span>
          </div>
        </div>
        <div className="hero-side-note">
          <span>FROM GOAL TO GRAPH</span>
          <p>
            “Become an agentic
            <br />
            AI engineer”
          </p>
          <i />
          <strong>
            48 connected topics
            <br />4 project checkpoints
          </strong>
        </div>
      </section>
      <section className="hero-product marketing-container" id="preview">
        <div className="product-window">
          <div className="window-bar">
            <Brand />
            <div className="fake-search">
              <Search size={14} /> Search your learning space <kbd>⌘ K</kbd>
            </div>
            <span className="fake-avatar">MO</span>
          </div>
          <div className="window-body">
            <aside>
              <span className="fake-active">
                <Compass size={15} /> Roadmap
              </span>
              <span>
                <Layers3 size={15} /> Outline
              </span>
              <span>
                <Target size={15} /> Progress
              </span>
              <span>
                <BookOpen size={15} /> Resources
              </span>
              <span>
                <FolderKanban size={15} /> Projects
              </span>
            </aside>
            <div className="preview-main">
              <div className="preview-head">
                <div>
                  <small>YOUR ROADMAP</small>
                  <strong>Agentic AI Engineer</strong>
                </div>
                <span>42% complete</span>
              </div>
              <RoadmapVisual compact />
            </div>
            <div className="preview-panel">
              <span className="chip current">Current focus</span>
              <h3>Tool calling</h3>
              <p>
                Connect models to typed functions and execute actions safely.
              </p>
              <span className="panel-label">NEXT ACTION</span>
              <div className="preview-resource">
                <Play size={16} />
                <div>
                  <strong>Build a weather tool</strong>
                  <small>Practical exercise · 35 min</small>
                </div>
              </div>
              <Link href="/app" className="button primary wide">
                Start focus session
              </Link>
            </div>
          </div>
        </div>
        <div className="float-card float-left">
          <span>
            <GitBranch size={17} />
          </span>
          <p>
            <strong>Prerequisites mapped</strong>
            <small>Know what to learn first</small>
          </p>
        </div>
        <div className="float-card float-right">
          <span>
            <Target size={17} />
          </span>
          <p>
            <strong>One clear next step</strong>
            <small>Less planning, more learning</small>
          </p>
        </div>
      </section>
      <section className="value-strip">
        <div className="marketing-container">
          <span>Build your path</span>
          <i />
          <span>Learn with context</span>
          <i />
          <span>Practise what matters</span>
          <i />
          <span>Prove what you know</span>
        </div>
      </section>
      <section className="problem marketing-container">
        <div className="section-intro">
          <span className="eyebrow">The real learning problem</span>
          <h2>You don’t need another list of tutorials.</h2>
          <p>
            You need to know what comes first, how ideas connect, and when it’s
            time to stop watching and start building.
          </p>
        </div>
        <div className="problem-grid">
          <article className="problem-old">
            <span>WITHOUT A PATH</span>
            <div className="messy-cards">
              <i>12 saved playlists</i>
              <i>Where do I start?</i>
              <i>Another beginner course</i>
              <i>No practice yet</i>
              <i>Topic overload</i>
            </div>
            <h3>More content. Less clarity.</h3>
            <p>Resources pile up while progress stays hard to see.</p>
          </article>
          <article className="problem-new">
            <span>WITH LEARNSPACE</span>
            <div className="mini-path">
              <i className="done">
                <Check size={13} />
              </i>
              <em />
              <i className="done">
                <Check size={13} />
              </i>
              <em />
              <i className="current">
                <Target size={13} />
              </i>
              <em />
              <i>
                <FolderKanban size={13} />
              </i>
            </div>
            <h3>A sequence you can trust—and change.</h3>
            <p>
              See prerequisites, practise at the right moment, and shape the
              path around your goal.
            </p>
          </article>
        </div>
      </section>
      <section className="how-section" id="how">
        <div className="marketing-container">
          <div className="section-intro centered">
            <span className="eyebrow">How it works</span>
            <h2>From “I want to learn” to “I know what’s next.”</h2>
          </div>
          <div className="steps">
            <article>
              <span>01</span>
              <div className="step-icon">
                <Target />
              </div>
              <h3>Describe your goal</h3>
              <p>
                Tell LearnSpace what you want to become, build, or understand.
              </p>
            </article>
            <article>
              <span>02</span>
              <div className="step-icon">
                <GitBranch />
              </div>
              <h3>Shape the roadmap</h3>
              <p>
                Review the learning order, adjust the depth, and make every
                branch yours.
              </p>
            </article>
            <article>
              <span>03</span>
              <div className="step-icon">
                <Focus />
              </div>
              <h3>Learn one step at a time</h3>
              <p>
                Open a node, use the right resource, practise, and capture
                evidence.
              </p>
            </article>
            <article>
              <span>04</span>
              <div className="step-icon">
                <BrainCircuit />
              </div>
              <h3>Keep the path current</h3>
              <p>
                Expand a topic, replace a resource, or update one branch without
                losing progress.
              </p>
            </article>
          </div>
        </div>
      </section>
      <section className="feature-story marketing-container" id="features">
        <div className="story-copy">
          <span className="eyebrow">The roadmap is the workspace</span>
          <h2>See the whole path. Focus on one useful step.</h2>
          <p>
            Unlike a static checklist, every topic lives inside a graph of
            prerequisites, projects, and optional branches. Zoom out to
            understand the journey; zoom in when it’s time to work.
          </p>
          <ul>
            <li>
              <Check /> Move, add, remove, and reconnect nodes
            </li>
            <li>
              <Check /> Switch between roadmap and skill-tree views
            </li>
            <li>
              <Check /> Hide optional branches with Focus Mode
            </li>
            <li>
              <Check /> Preserve your work across roadmap updates
            </li>
          </ul>
          <Link href="/app" className="story-link">
            Explore the canvas <ArrowRight size={16} />
          </Link>
        </div>
        <div className="story-visual canvas-story">
          <RoadmapVisual compact />
        </div>
      </section>
      <section className="node-story">
        <div className="marketing-container">
          <div className="node-mock">
            <div className="node-mock-head">
              <span className="chip current">Current focus</span>
              <h3>Vector databases</h3>
              <p>Retrieval systems · 45% complete</p>
            </div>
            <div className="node-mock-tabs">
              <span className="active">Overview</span>
              <span>Resources</span>
              <span>Tasks</span>
              <span>Notes</span>
            </div>
            <div className="node-mock-body">
              <span className="panel-label">LEARNING OBJECTIVES</span>
              <p>
                Store embeddings, perform similarity search, and explain how
                vector search differs from keyword search.
              </p>
              <span className="panel-label">RECOMMENDED RESOURCE</span>
              <div className="preview-resource">
                <Play />
                <div>
                  <strong>Vector search from first principles</strong>
                  <small>Hands-on tutorial · 38 min</small>
                </div>
              </div>
              <span className="panel-label">PRACTICE</span>
              <label>
                <i />
                <span>Build semantic search over five documents</span>
              </label>
            </div>
          </div>
          <div className="story-copy">
            <span className="eyebrow">Everything stays connected</span>
            <h2>A focused workspace for every concept.</h2>
            <p>
              Open any roadmap node to understand why it matters, what you
              should be able to do, and which action will move you forward.
            </p>
            <div className="feature-mini-grid">
              <span>
                <BookOpen /> Ranked learning resources
              </span>
              <span>
                <ListChecks /> Topic-linked tasks
              </span>
              <span>
                <FileText /> Notes with context
              </span>
              <span>
                <FolderKanban /> Projects and evidence
              </span>
            </div>
          </div>
        </div>
      </section>
      <section className="smart-section marketing-container">
        <div className="section-intro centered">
          <span className="eyebrow">Active learning by design</span>
          <h2>LearnSpace knows when the next tutorial isn’t the answer.</h2>
          <p>
            Gentle signals help you notice passive-learning patterns and move
            from watching to doing—without blocking or judging you.
          </p>
        </div>
        <div className="smart-cards">
          <article className="next-card">
            <div className="card-kicker">
              <Sparkles /> SMART NEXT STEP
            </div>
            <h3>Continue with tool calling</h3>
            <p>
              Watch the practical tutorial, then complete the first
              function-execution exercise.
            </p>
            <div>
              <span>
                <Clock3Icon /> 35–45 min
              </span>
              <span className="ready">Prerequisites ready</span>
            </div>
            <button className="button primary">Start next step</button>
          </article>
          <article className="nudge-card">
            <div className="nudge-icon">
              <Target />
            </div>
            <div>
              <div className="card-kicker">A GENTLE NUDGE</div>
              <h3>You’ve watched enough on RAG architecture.</h3>
              <p>
                Another overview may not add much. Try the document-search
                exercise next.
              </p>
              <button>
                Open the exercise <ArrowRight />
              </button>
            </div>
          </article>
        </div>
      </section>
      <section className="templates-section" id="templates">
        <div className="marketing-container">
          <div className="section-intro">
            <span className="eyebrow">Start with a proven shape</span>
            <h2>Choose a goal. Make the path yours.</h2>
            <p>
              Clone a template, change the tools, expand a branch, or remove
              anything you don’t need.
            </p>
          </div>
          <div className="template-grid">
            {[
              ["Agentic AI Engineer", "48 topics · 4 projects", "indigo"],
              ["Machine Learning Engineer", "52 topics · 5 projects", "mint"],
              ["Full-Stack Developer", "46 topics · 4 projects", "blue"],
              ["Cybersecurity Foundations", "41 topics · 6 labs", "orange"],
            ].map(([name, meta, color]) => (
              <article key={name}>
                <div className={`template-art ${color}`}>
                  <Compass />
                </div>
                <span className="chip">Template</span>
                <h3>{name}</h3>
                <p>{meta}</p>
                <button>
                  Preview roadmap <ArrowRight />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="comparison marketing-container">
        <div className="section-intro centered">
          <span className="eyebrow">Built for the learning journey</span>
          <h2>More structure than notes. More freedom than a course.</h2>
        </div>
        <div className="comparison-table">
          <div className="comparison-head">
            <span>Capability</span>
            <span>Static roadmap</span>
            <span>Generic notes app</span>
            <span className="learnspace-col">
              <Brand />
            </span>
          </div>
          {[
            ["Editable learning graph", "—", "—", "✓"],
            ["Prerequisite-aware order", "Partial", "—", "✓"],
            ["Resources, notes, and tasks in context", "—", "Partial", "✓"],
            ["Project-based checkpoints", "—", "Partial", "✓"],
            ["Smart next-step guidance", "—", "—", "✓"],
            ["You stay in control", "✓", "✓", "✓"],
          ].map((row) => (
            <div className="comparison-row" key={row[0]}>
              {row.map((c, i) => (
                <span className={i === 3 ? "learnspace-col" : ""} key={i}>
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section className="faq marketing-container" id="faq">
        <div className="section-intro">
          <span className="eyebrow">Questions, answered</span>
          <h2>Built for curious people who want a clearer path.</h2>
        </div>
        <div className="faq-list">
          {[
            [
              "Can I edit a generated roadmap?",
              "Yes. Every node, connection, resource, and branch is yours to change. Suggestions are reviewed before they alter your saved roadmap.",
            ],
            [
              "Is LearnSpace a course platform?",
              "No. LearnSpace organizes your path and connects the resources, practice, notes, and projects you choose—it does not lock you into one course.",
            ],
            [
              "What happens when my goal changes?",
              "Update one branch, expand a topic, or restore an earlier version. Your completed work and personal notes stay preserved.",
            ],
            [
              "Can I use it for non-technical skills?",
              "Yes. The same roadmap structure works for goals like public speaking, digital art, music production, design, and more.",
            ],
          ].map(([q, a], i) => (
            <details open={i === 0} key={q}>
              <summary>
                {q}
                <ChevronDown />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="final-cta">
        <div>
          <span className="eyebrow">
            Your goal deserves more than a bookmark folder
          </span>
          <h2>Build a learning path you can actually follow.</h2>
          <p>
            Start with one goal. Shape the roadmap. Take the next useful step.
          </p>
          <Link href="/app" className="button light large">
            Build your first roadmap <ArrowRight />
          </Link>
        </div>
      </section>
      <footer>
        <div className="marketing-container">
          <Brand />
          <p>Choose a skill. Build your path. Learn it your way.</p>
          <nav>
            <a href="#features">Product</a>
            <a href="#templates">Templates</a>
            <a href="#faq">FAQ</a>
            <Link href="/sign-in">Sign in</Link>
          </nav>
          <span>© 2026 LearnSpace</span>
        </div>
      </footer>
    </main>
  );
}

function Clock3Icon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
