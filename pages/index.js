import { useState } from 'react';
import Head from 'next/head';

const DEFAULT_INPUT = `A->B, A->C, B->D, C->E, E->F, X->Y, Y->Z, Z->X, P->Q, Q->R, G->H, G->H, G->I, hello, 1->2, A->`;

function TreeNode({ label, children, depth = 0 }) {
  const hasChildren = children && Object.keys(children).length > 0;
  return (
    <div className="tree-item">
      <div className="tree-row">
        {depth > 0 && <span className="tree-branch" />}
        <span className="tree-dot" />
        <span className="tree-label">{label}</span>
      </div>
      {hasChildren && (
        <div className="tree-children">
          {Object.entries(children).map(([k, v]) => (
            <TreeNode key={k} label={k} children={v} depth={depth + 1} />
          ))}
        </div>
      )}
      <style jsx>{`
        .tree-item { position: relative; }
        .tree-row { display: flex; align-items: center; gap: 6px; padding: 3px 0; }
        .tree-branch {
          width: 16px; height: 1px;
          background: #d1d5db;
          flex-shrink: 0;
        }
        .tree-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          background: #6366f1;
          flex-shrink: 0;
        }
        .tree-label { font-size: 0.85rem; font-weight: 600; color: #1e1b4b; font-family: 'JetBrains Mono', monospace; }
        .tree-children { padding-left: 22px; border-left: 1px dashed #e0e7ff; margin-left: 3px; }
      `}</style>
    </div>
  );
}

function renderTree(treeObj) {
  return Object.entries(treeObj).map(([key, val]) => (
    <TreeNode key={key} label={key} children={val} depth={0} />
  ));
}

export default function Home() {
  const [input, setInput]     = useState(DEFAULT_INPUT);
  const [result, setResult]   = useState(null);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setResult(null); setLoading(true);
    const data = input.split(/[\n,]+/).map(s => s.trim()).filter(Boolean);
    try {
      const res = await fetch('/api/bfhl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data }),
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      setResult(await res.json());
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Head>
        <title>BFHL · Hierarchy Analyser</title>
        <meta name="description" content="Chitkara Full Stack Engineering Challenge — POST /bfhl" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
      </Head>

      <div className="page">
        {/* ── NAV ── */}
        <nav className="nav">
          <span className="nav-logo">◈ BFHL</span>
          <span className="nav-tag">Chitkara 2026 · Round 1</span>
        </nav>

        {/* ── HERO ── */}
        <section className="hero">
          <div className="hero-pill">Full Stack Challenge</div>
          <h1 className="hero-title">Hierarchy<br /><em>Analyser</em></h1>
          <p className="hero-sub">Parse node strings, detect trees & cycles, explore structure.</p>
        </section>

        {/* ── INPUT CARD ── */}
        <div className="wrap">
          <form className="input-card" onSubmit={handleSubmit}>
            <div className="input-header">
              <span className="input-label">Node Input</span>
              <span className="input-hint">comma or newline separated</span>
            </div>
            <textarea
              className="textarea"
              rows={4}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="A->B, A->C, B->D ..."
            />
            <button type="submit" className="btn" disabled={loading}>
              {loading
                ? <><span className="spinner" /> Analysing…</>
                : <><span className="btn-icon">→</span> Analyse</>}
            </button>
          </form>

          {error && (
            <div className="alert">
              <span className="alert-icon">⚠</span>
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="results">

              {/* ── STATS ROW ── */}
              <div className="stats-row">
                <div className="stat-box">
                  <span className="stat-num green">{result.summary.total_trees}</span>
                  <span className="stat-lbl">Trees</span>
                </div>
                <div className="stat-box">
                  <span className="stat-num amber">{result.summary.total_cycles}</span>
                  <span className="stat-lbl">Cycles</span>
                </div>
                <div className="stat-box">
                  <span className="stat-num indigo">{result.summary.largest_tree_root || '—'}</span>
                  <span className="stat-lbl">Largest Root</span>
                </div>
                <div className="stat-box full">
                  <span className="stat-num sm">{result.user_id}</span>
                  <span className="stat-lbl">{result.email_id} · {result.college_roll_number}</span>
                </div>
              </div>

              {/* ── FLAGS ── */}
              {(result.invalid_entries.length > 0 || result.duplicate_edges.length > 0) && (
                <div className="flags-card">
                  {result.invalid_entries.length > 0 && (
                    <div className="flag-row">
                      <span className="flag-title">Invalid</span>
                      <div className="pills">
                        {result.invalid_entries.map((e,i) => (
                          <span key={i} className="pill pill-red">{e || '(empty)'}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.duplicate_edges.length > 0 && (
                    <div className="flag-row">
                      <span className="flag-title">Duplicates</span>
                      <div className="pills">
                        {result.duplicate_edges.map((e,i) => (
                          <span key={i} className="pill pill-amber">{e}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── HIERARCHIES ── */}
              <div className="section-head">
                <span className="section-title">Hierarchies</span>
                <span className="section-count">{result.hierarchies.length} groups</span>
              </div>
              <div className="hier-grid">
                {result.hierarchies.map((h, i) => (
                  <div key={i} className={`hier-card ${h.has_cycle ? 'is-cycle' : 'is-tree'}`}>
                    <div className="hier-top">
                      <div className="hier-root">
                        <span className="hier-root-letter">{h.root}</span>
                        <span className="hier-root-label">root</span>
                      </div>
                      {h.has_cycle
                        ? <span className="badge badge-cycle">⟳ Cycle</span>
                        : <span className="badge badge-tree">depth {h.depth}</span>}
                    </div>
                    {!h.has_cycle && h.tree && Object.keys(h.tree).length > 0 && (
                      <div className="tree-view">{renderTree(h.tree)}</div>
                    )}
                    {h.has_cycle && (
                      <p className="cycle-msg">All nodes in this group form a cycle — no tree structure.</p>
                    )}
                  </div>
                ))}
              </div>

              {/* ── RAW JSON ── */}
              <details className="raw-block">
                <summary>View raw JSON</summary>
                <pre>{JSON.stringify(result, null, 2)}</pre>
              </details>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #f4f3ff;
          font-family: 'Inter', sans-serif;
          color: #1e1b4b;
          min-height: 100vh;
        }

        /* NAV */
        .nav {
          display: flex; justify-content: space-between; align-items: center;
          padding: 14px 24px;
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
          position: sticky; top: 0; z-index: 10;
        }
        .nav-logo { font-weight: 800; font-size: 1rem; color: #6366f1; letter-spacing: -0.5px; }
        .nav-tag  { font-size: 0.75rem; color: #9ca3af; font-weight: 500; }

        /* HERO */
        .hero {
          text-align: center;
          display: flex; flex-direction: column; align-items: center;
          padding: 52px 20px 36px;
          background: linear-gradient(160deg, #eef2ff 0%, #f4f3ff 60%, #fdf4ff 100%);
          border-bottom: 1px solid #e0e7ff;
        }
        .hero-pill {
          display: inline-block;
          background: #e0e7ff; color: #4f46e5;
          font-size: 0.72rem; font-weight: 700; letter-spacing: 1px; text-transform: uppercase;
          padding: 4px 14px; border-radius: 99px; margin-bottom: 16px;
        }
        .hero-title {
          font-size: clamp(2rem, 5vw, 3.6rem);
          font-weight: 800; line-height: 1.1;
          color: #1e1b4b; letter-spacing: -1.5px;
          text-align: center;
        }
        .hero-title em {
          font-style: normal;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }
        .hero-sub { margin-top: 12px; color: #6b7280; font-size: 0.95rem; text-align: center; max-width: 400px; }

        /* WRAP — centred column */
        .wrap {
          width: 100%;
          max-width: 780px;
          margin: 0 auto;
          padding: 28px 16px 80px;
        }

        /* INPUT CARD */
        .input-card {
          background: #fff;
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 2px 8px rgba(99,102,241,.08), 0 12px 36px rgba(99,102,241,.06);
          border: 1px solid #e0e7ff;
          margin-bottom: 18px;
        }
        .input-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; flex-wrap: wrap; gap: 4px; }
        .input-label  { font-weight: 700; font-size: 0.9rem; color: #1e1b4b; }
        .input-hint   { font-size: 0.74rem; color: #9ca3af; }

        .textarea {
          width: 100%; border: 1.5px solid #e0e7ff; border-radius: 10px;
          padding: 12px 14px; font-family: 'JetBrains Mono', monospace;
          font-size: 0.82rem; color: #1e1b4b; background: #fafafa;
          resize: vertical; outline: none; transition: border-color .2s;
          line-height: 1.7;
        }
        .textarea:focus { border-color: #6366f1; background: #fff; }

        .btn {
          margin-top: 14px; width: 100%; padding: 13px 20px;
          background: #6366f1; color: #fff;
          border: none; border-radius: 10px;
          font-size: 0.95rem; font-weight: 700; cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          transition: background .2s, transform .15s, box-shadow .2s;
          box-shadow: 0 4px 14px rgba(99,102,241,.35);
        }
        .btn:hover:not(:disabled) { background: #4f46e5; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(99,102,241,.45); }
        .btn:disabled { opacity: .6; cursor: not-allowed; transform: none; }
        .btn-icon { font-size: 1.1rem; }

        .spinner {
          width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.3);
          border-top-color: #fff; border-radius: 50%;
          animation: spin .7s linear infinite; display: inline-block; flex-shrink: 0;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ALERT */
        .alert {
          background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
          border-radius: 10px; padding: 14px 18px;
          display: flex; align-items: center; gap: 10px;
          font-size: 0.88rem; font-weight: 500; margin-bottom: 18px;
        }
        .alert-icon { font-size: 1.1rem; flex-shrink: 0; }

        /* STATS ROW */
        .stats-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr) 2fr;
          gap: 10px; margin-bottom: 14px;
        }
        @media (max-width: 640px) {
          .stats-row { grid-template-columns: 1fr 1fr; }
          .full { grid-column: 1 / -1; }
        }

        .stat-box {
          background: #fff; border-radius: 12px;
          padding: 14px 16px;
          border: 1px solid #e0e7ff;
          box-shadow: 0 1px 3px rgba(0,0,0,.04);
          display: flex; flex-direction: column; gap: 4px;
        }
        .full { justify-content: center; }
        .stat-num { font-size: 1.5rem; font-weight: 800; letter-spacing: -1px; line-height: 1; }
        .stat-num.sm { font-size: 0.85rem; letter-spacing: -0.2px; font-family: 'JetBrains Mono', monospace; word-break: break-all; }
        .stat-num.green  { color: #16a34a; }
        .stat-num.amber  { color: #d97706; }
        .stat-num.indigo { color: #6366f1; }
        .stat-lbl { font-size: 0.7rem; color: #9ca3af; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; }

        /* FLAGS */
        .flags-card {
          background: #fff; border-radius: 12px;
          padding: 16px 18px;
          border: 1px solid #e0e7ff;
          margin-bottom: 14px;
          display: flex; flex-direction: column; gap: 10px;
        }
        .flag-row { display: flex; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
        .flag-title { min-width: 76px; font-size: 0.72rem; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: .5px; padding-top: 4px; flex-shrink: 0; }
        .pills { display: flex; flex-wrap: wrap; gap: 6px; }
        .pill { padding: 3px 10px; border-radius: 6px; font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; font-weight: 600; }
        .pill-red    { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
        .pill-amber  { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }

        /* SECTION HEADER */
        .section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
        .section-title { font-size: 0.88rem; font-weight: 700; color: #1e1b4b; }
        .section-count { font-size: 0.74rem; color: #9ca3af; font-weight: 600; }

        /* HIER GRID */
        .hier-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 10px; margin-bottom: 16px;
        }
        @media (max-width: 480px) { .hier-grid { grid-template-columns: 1fr; } }

        .hier-card {
          background: #fff; border-radius: 14px;
          padding: 16px; border: 1.5px solid #e0e7ff;
          box-shadow: 0 1px 4px rgba(0,0,0,.04);
          transition: transform .2s, box-shadow .2s;
        }
        .hier-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(99,102,241,.1); }
        .hier-card.is-tree  { border-color: #d1fae5; }
        .hier-card.is-cycle { border-color: #fee2e2; }

        .hier-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; gap: 8px; }
        .hier-root { display: flex; align-items: center; gap: 8px; }
        .hier-root-letter {
          width: 34px; height: 34px; flex-shrink: 0;
          background: linear-gradient(135deg, #6366f1, #a855f7);
          color: #fff; border-radius: 9px;
          font-size: 1rem; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
          font-family: 'JetBrains Mono', monospace;
        }
        .is-cycle .hier-root-letter { background: linear-gradient(135deg, #f87171, #fb923c); }
        .hier-root-label { font-size: 0.68rem; color: #9ca3af; font-weight: 600; text-transform: uppercase; }

        .badge { border-radius: 99px; padding: 3px 10px; font-size: 0.7rem; font-weight: 700; white-space: nowrap; }
        .badge-tree  { background: #d1fae5; color: #065f46; }
        .badge-cycle { background: #fee2e2; color: #991b1b; }

        .tree-view { border-top: 1px solid #f3f4f6; padding-top: 10px; }
        .cycle-msg { font-size: 0.78rem; color: #9ca3af; font-style: italic; line-height: 1.5; border-top: 1px solid #fef2f2; padding-top: 10px; }

        /* RAW JSON */
        .raw-block { background: #fff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 14px 18px; }
        .raw-block summary { font-size: 0.82rem; font-weight: 600; color: #6366f1; cursor: pointer; user-select: none; }
        .raw-block pre { margin-top: 12px; font-family: 'JetBrains Mono', monospace; font-size: 0.74rem; color: #374151; background: #f9fafb; border-radius: 8px; padding: 14px; overflow-x: auto; white-space: pre-wrap; word-break: break-all; line-height: 1.7; }

        /* results spacing */
        .results { display: flex; flex-direction: column; gap: 0; }
      `}</style>
    </>
  );
}
