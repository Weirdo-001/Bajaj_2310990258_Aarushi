// ── CREDENTIALS ──────────────────────────────────────────────────────────────
const USER_ID             = 'aarushisharma_25032005';
const EMAIL_ID            = 'aarushi0258.be23@chitkara.edu.in';
const COLLEGE_ROLL_NUMBER = '2310990258';
// ─────────────────────────────────────────────────────────────────────────────

const VALID_REGEX = /^[A-Z]->[A-Z]$/;

function buildSubtree(node, childMap, visited) {
  visited.add(node);
  const result = {};
  let maxChildDepth = 0;
  for (const child of (childMap[node] || [])) {
    if (!visited.has(child)) {
      const { subtree, depth } = buildSubtree(child, childMap, visited);
      result[child] = subtree;
      if (depth > maxChildDepth) maxChildDepth = depth;
    }
  }
  return { subtree: result, depth: maxChildDepth + 1 };
}

function groupCycleNodes(nodes, childMap) {
  // Union-Find to group connected cycle nodes
  const parent = {};
  nodes.forEach(n => (parent[n] = n));

  function find(x) {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }
  function union(a, b) {
    const pa = find(a), pb = find(b);
    if (pa === pb) return;
    if (pa < pb) parent[pb] = pa;
    else parent[pa] = pb;
  }

  const nodeSet = new Set(nodes);
  for (const p of nodes) {
    for (const c of (childMap[p] || [])) {
      if (nodeSet.has(c)) union(p, c);
    }
  }

  const groups = {};
  for (const n of nodes) {
    const root = find(n);
    if (!groups[root]) groups[root] = [];
    groups[root].push(n);
  }
  return Object.values(groups);
}

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method === 'GET') {
    return res.status(200).json({ operation_code: 1 });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { data } = req.body || {};
  if (!Array.isArray(data)) {
    return res.status(400).json({ error: '"data" must be an array' });
  }

  // ── STEP 1: Validate & deduplicate ────────────────────────────────────────
  const invalid_entries = [];
  const duplicate_edges = [];
  const seenEdges    = new Set();
  const seenDups     = new Set();
  const valid_edges  = [];

  for (const raw of data) {
    const entry = (typeof raw === 'string' ? raw : String(raw)).trim();

    // Invalid: bad format OR self-loop
    if (!VALID_REGEX.test(entry) || entry[0] === entry[3]) {
      invalid_entries.push(entry);
      continue;
    }

    // Duplicate
    if (seenEdges.has(entry)) {
      if (!seenDups.has(entry)) {
        duplicate_edges.push(entry);
        seenDups.add(entry);
      }
      continue;
    }

    seenEdges.add(entry);
    valid_edges.push(entry);
  }

  // ── STEP 2: Build adjacency (first-parent wins) ───────────────────────────
  const childMap   = {}; // parent  → [children] (in insertion order)
  const childOf    = {}; // child   → parent
  const allNodes   = new Set();
  const childrenInValidEdges = new Set(); // ALL valid-edge children (for root detection)

  for (const edge of valid_edges) {
    const [p, c] = edge.split('->');
    allNodes.add(p);
    allNodes.add(c);
    childrenInValidEdges.add(c);

    if (!childMap[p]) childMap[p] = [];

    if (childOf[c] === undefined) {        // first parent wins
      childOf[c] = p;
      childMap[p].push(c);
    }
    // else silently discard (multi-parent rule)
  }

  // ── STEP 3: Find roots & classify ─────────────────────────────────────────
  // Order roots by first appearance in valid_edges
  const orderedRoots = [];
  const rootSeen = new Set();
  for (const edge of valid_edges) {
    const [p] = edge.split('->');
    if (!childrenInValidEdges.has(p) && !rootSeen.has(p)) {
      orderedRoots.push(p);
      rootSeen.add(p);
    }
  }

  // ── STEP 4: Build tree hierarchies ────────────────────────────────────────
  const hierarchies = [];
  const visited = new Set();

  for (const root of orderedRoots) {
    const { subtree, depth } = buildSubtree(root, childMap, visited);
    hierarchies.push({ root, tree: { [root]: subtree }, depth });
  }

  // ── STEP 5: Handle pure cycle groups ──────────────────────────────────────
  const cycleNodes = [...allNodes].filter(n => !visited.has(n));

  if (cycleNodes.length > 0) {
    const groups = groupCycleNodes(cycleNodes, childMap);

    // Order cycle groups by first appearance of any member in valid_edges
    const firstSeen = {};
    valid_edges.forEach((edge, idx) => {
      const [p, c] = edge.split('->');
      if (firstSeen[p] === undefined) firstSeen[p] = idx;
      if (firstSeen[c] === undefined) firstSeen[c] = idx;
    });

    groups.sort((a, b) => {
      const minA = Math.min(...a.map(n => firstSeen[n] ?? Infinity));
      const minB = Math.min(...b.map(n => firstSeen[n] ?? Infinity));
      return minA - minB;
    });

    for (const group of groups) {
      group.sort();
      const root = group[0]; // lex-smallest
      hierarchies.push({ root, tree: {}, has_cycle: true });
    }
  }

  // ── STEP 6: Re-order: interleave trees & cycles by first-appearance ────────
  // Already in correct order (roots ordered by first appearance, cycles inserted after)
  // But we need to interleave cycles in their correct positions
  // Re-sort ALL hierarchies by first-appearance index
  const firstSeenFinal = {};
  valid_edges.forEach((edge, idx) => {
    const [p, c] = edge.split('->');
    if (firstSeenFinal[p] === undefined) firstSeenFinal[p] = idx;
    if (firstSeenFinal[c] === undefined) firstSeenFinal[c] = idx;
  });

  hierarchies.sort((a, b) => {
    const ia = firstSeenFinal[a.root] ?? Infinity;
    const ib = firstSeenFinal[b.root] ?? Infinity;
    return ia - ib;
  });

  // ── STEP 7: Summary ───────────────────────────────────────────────────────
  const trees  = hierarchies.filter(h => !h.has_cycle);
  const cycles = hierarchies.filter(h =>  h.has_cycle);

  let largest_tree_root = '';
  let maxDepth = 0;
  for (const t of trees) {
    if (t.depth > maxDepth || (t.depth === maxDepth && t.root < largest_tree_root)) {
      maxDepth = t.depth;
      largest_tree_root = t.root;
    }
  }

  const summary = {
    total_trees:       trees.length,
    total_cycles:      cycles.length,
    largest_tree_root: largest_tree_root,
  };

  return res.status(200).json({
    user_id:              USER_ID,
    email_id:             EMAIL_ID,
    college_roll_number:  COLLEGE_ROLL_NUMBER,
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary,
  });
}
