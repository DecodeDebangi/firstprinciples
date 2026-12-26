import type { PatternSheet } from "./types";

const USES = "Uses the DSU class from the first template (find and union).";

export const unionFind: PatternSheet = {
  topic: "Union-find",
  start: {
    medium: "0547-number-of-provinces",
    hard: "0827-making-a-large-island",
  },
  terms: [
    { term: "Disjoint sets", meaning: "Groups that never share an item. Union-find keeps track of which group each item is in while groups merge." },
    { term: "Root (representative)", meaning: "Each group is a tree of parent links; the item at the top, its own parent, names the group. Two items are in the same group when they have the same root." },
    { term: "find(x)", meaning: "Follow parent links up from x to its root." },
    { term: "union(a, b)", meaning: "Merge a's group and b's group by hanging one root under the other. It returns false when they were already one group." },
    { term: "Path compression", meaning: "While finding a root, point the nodes passed straight at (or closer to) it, so later finds are short." },
    { term: "Union by size", meaning: "Hang the smaller tree under the bigger one, so trees stay shallow." },
    { term: "Weighted link", meaning: "A parent link that also stores a number, such as x / parent(x). Combining the numbers along a path gives x's relation to its root." },
    { term: "α(n)", meaning: "The inverse Ackermann function: with both tricks, each operation costs O(α(n)), which is at most 4 for any real input. Treat it as O(1)." },
  ],
  patterns: [
    {
      id: "components",
      name: "The DSU and counting groups",
      clues: "\"number of connected components\", \"provinces\", \"friend circles\", \"are a and b connected?\", edges arriving one at a time",
      how: "Start with every item in its own group, so there are n groups. Each union that really merges two groups lowers the count by one. Edges that join items already together change nothing.",
      solves: "The number of connected groups among n nodes (0 to n − 1) given a list of edges.",
      cost: "O(n + E × α(n)) time · O(n) space",
      code: {
        pseudo: `class DSU(n)
    parent ← array of n, parent[i] = i
    size ← array of n, all 1

    function find(x)        // x's root
        while parent[x] ≠ x  // halve the path
            parent[x] ← parent[parent[x]]
            x ← parent[x]
        return x

    function union(a, b)    // false if together
        ra ← find(a)
        rb ← find(b)
        if ra = rb
            return false
        if size[ra] < size[rb]
            swap ra and rb
        parent[rb] ← ra     // small under big
        size[ra] += size[rb]
        return true

function countComponents(n, edges)
    dsu ← new DSU(n)
    count ← n
    for each [a, b] in edges
        if dsu.union(a, b)
            count -= 1      // two groups became one
    return count`,
        py: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):                # x's root
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # halve the path
            x = self.parent[x]
        return x

    def union(self, a, b):            # False if already together
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra          # small under big
        self.size[ra] += self.size[rb]
        return True

def count_components(n, edges):
    dsu, count = DSU(n), n
    for a, b in edges:
        if dsu.union(a, b):
            count -= 1                # two groups became one
    return count`,
        java: `class DSU {
    int[] parent, size;

    DSU(int n) {
        parent = new int[n];
        size = new int[n];
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }

    int find(int x) {                          // x's root
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];     // halve the path
            x = parent[x];
        }
        return x;
    }

    boolean union(int a, int b) {              // false if already together
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                       // small under big
        size[ra] += size[rb];
        return true;
    }
}

int countComponents(int n, int[][] edges) {
    DSU dsu = new DSU(n);
    int count = n;
    for (int[] e : edges)
        if (dsu.union(e[0], e[1])) count--;    // two groups became one
    return count;
}`,
        cpp: `struct DSU {
    vector<int> parent, size;

    DSU(int n) : parent(n), size(n, 1) {
        iota(parent.begin(), parent.end(), 0);
    }

    int find(int x) {                          // x's root
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];     // halve the path
            x = parent[x];
        }
        return x;
    }

    bool unite(int a, int b) {                 // union is a C++ keyword
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;            // already together
        if (size[ra] < size[rb]) swap(ra, rb);
        parent[rb] = ra;                       // small under big
        size[ra] += size[rb];
        return true;
    }
};

int countComponents(int n, const vector<vector<int>>& edges) {
    DSU dsu(n);
    int count = n;
    for (auto& e : edges)
        if (dsu.unite(e[0], e[1])) count--;    // two groups became one
    return count;
}`,
        js: `class DSU {
  constructor(n) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array(n).fill(1);
  }

  find(x) {                                  // x's root
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]];   // halve the path
      x = this.parent[x];
    }
    return x;
  }

  union(a, b) {                              // false if already together
    let ra = this.find(a), rb = this.find(b);
    if (ra === rb) return false;
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra];
    this.parent[rb] = ra;                    // small under big
    this.size[ra] += this.size[rb];
    return true;
  }
}

function countComponents(n, edges) {
  const dsu = new DSU(n);
  let count = n;
  for (const [a, b] of edges)
    if (dsu.union(a, b)) count--;            // two groups became one
  return count;
}`,
      },
      problems: ["0547-number-of-provinces", "1319-number-of-operations-to-make-network-connected"],
    },
    {
      id: "cycle",
      name: "The edge that closes a cycle",
      clues: "\"redundant connection\", \"which edge makes a cycle\", \"is this graph a tree\", \"remove one edge to make it a tree\"",
      how: "Add the edges in order. If union says both ends are already in one group, there was already a path between them, so this edge closes a cycle.",
      solves: "A tree on nodes 1 to n got one extra edge; return the extra edge that appears last in the list.",
      note: USES,
      cost: "O(E × α(n)) time · O(n) space",
      code: {
        pseudo: `function findRedundantConnection(edges)
    dsu ← new DSU(length(edges) + 1)  // 1..n
    for each [a, b] in edges
        if not dsu.union(a, b)
            return [a, b]  // closes a cycle
    return none`,
        py: `def find_redundant_connection(edges):
    dsu = DSU(len(edges) + 1)         # nodes are 1..n
    for a, b in edges:
        if not dsu.union(a, b):
            return [a, b]             # already joined: a cycle
    return None`,
        java: `int[] findRedundantConnection(int[][] edges) {
    DSU dsu = new DSU(edges.length + 1);       // nodes are 1..n
    for (int[] e : edges)
        if (!dsu.union(e[0], e[1])) return e;  // already joined: a cycle
    return null;
}`,
        cpp: `vector<int> findRedundantConnection(const vector<vector<int>>& edges) {
    DSU dsu(edges.size() + 1);                 // nodes are 1..n
    for (auto& e : edges)
        if (!dsu.unite(e[0], e[1])) return e;  // already joined: a cycle
    return {};
}`,
        js: `function findRedundantConnection(edges) {
  const dsu = new DSU(edges.length + 1);     // nodes are 1..n
  for (const [a, b] of edges)
    if (!dsu.union(a, b)) return [a, b];     // already joined: a cycle
  return null;
}`,
      },
      problems: ["0684-redundant-connection"],
    },
    {
      id: "two-pass",
      name: "Join first, check second",
      clues: "\"a == b\" and \"a != b\" rules, \"are these statements consistent\", facts that join things plus facts that forbid joins",
      how: "First apply every fact that joins (equalities). Only then check every fact that forbids (inequalities): if both sides share a root, the rules contradict each other. Doing both in one pass misses joins that come later.",
      solves: "Given equations like \"a==b\" and \"b!=c\" over single letters, can all of them be true at once?",
      note: USES,
      cost: "O(n × α(26)) time · O(1) space",
      code: {
        pseudo: `function equationsPossible(equations)
    dsu ← new DSU(26)       // a letter → 0..25
    for each e in equations  // pass 1: join ==
        if e[1] = "="
            dsu.union(letter e[0], letter e[3])
    for each e in equations  // pass 2: check !=
        if e[1] = "!"
            x ← dsu.find(letter e[0])
            y ← dsu.find(letter e[3])
            if x = y
                return false  // contradiction
    return true`,
        py: `def equations_possible(equations):
    dsu = DSU(26)
    idx = lambda ch: ord(ch) - ord("a")
    for e in equations:               # pass 1: join ==
        if e[1] == "=":
            dsu.union(idx(e[0]), idx(e[3]))
    for e in equations:               # pass 2: check !=
        if e[1] == "!" and dsu.find(idx(e[0])) == dsu.find(idx(e[3])):
            return False              # must differ, yet joined
    return True`,
        java: `boolean equationsPossible(String[] equations) {
    DSU dsu = new DSU(26);
    for (String e : equations)                 // pass 1: join ==
        if (e.charAt(1) == '=') dsu.union(e.charAt(0) - 'a', e.charAt(3) - 'a');
    for (String e : equations)                 // pass 2: check !=
        if (e.charAt(1) == '!' && dsu.find(e.charAt(0) - 'a') == dsu.find(e.charAt(3) - 'a'))
            return false;                      // must differ, yet joined
    return true;
}`,
        cpp: `bool equationsPossible(const vector<string>& equations) {
    DSU dsu(26);
    for (auto& e : equations)                  // pass 1: join ==
        if (e[1] == '=') dsu.unite(e[0] - 'a', e[3] - 'a');
    for (auto& e : equations)                  // pass 2: check !=
        if (e[1] == '!' && dsu.find(e[0] - 'a') == dsu.find(e[3] - 'a'))
            return false;                      // must differ, yet joined
    return true;
}`,
        js: `function equationsPossible(equations) {
  const dsu = new DSU(26), idx = (ch) => ch.charCodeAt(0) - 97;
  for (const e of equations)                 // pass 1: join ==
    if (e[1] === "=") dsu.union(idx(e[0]), idx(e[3]));
  for (const e of equations)                 // pass 2: check !=
    if (e[1] === "!" && dsu.find(idx(e[0])) === dsu.find(idx(e[3])))
      return false;                          // must differ, yet joined
  return true;
}`,
      },
      problems: ["0990-satisfiability-of-equality-equations"],
    },
    {
      id: "group",
      name: "Join, then work on each group",
      clues: "\"any number of swaps between these pairs\", \"merge accounts that share an email\", \"remove stones that share a row or column\", items that are interchangeable within a group",
      how: "Union every linked pair, then bucket the items by their root. Each bucket can be handled on its own: within it, the items can be freely rearranged or counted as one unit.",
      solves: "Given index pairs that may be swapped any number of times, the smallest string you can reach.",
      note: USES,
      cost: "O(n log n + P × α(n)) time · O(n) space",
      code: {
        pseudo: `function smallestStringWithSwaps(s, pairs)
    dsu ← new DSU(n)
    for each [a, b] in pairs
        dsu.union(a, b)
    groups ← empty map  // root → its indexes
    for i ← 0 to n - 1
        groups[dsu.find(i)].push(i)
    out ← array of n
    for each idx in groups' values  // rising
        letters ← sort the letters s[i], i in idx
        for k ← 0 to length(idx) - 1
            out[idx[k]] ← letters[k]
    return out joined`,
        py: `def smallest_string_with_swaps(s, pairs):
    dsu = DSU(len(s))
    for a, b in pairs:
        dsu.union(a, b)
    groups = {}                       # root -> its indexes, rising
    for i in range(len(s)):
        groups.setdefault(dsu.find(i), []).append(i)
    out = [""] * len(s)
    for idx in groups.values():
        letters = sorted(s[i] for i in idx)
        for i, ch in zip(idx, letters):
            out[i] = ch               # smallest letter, earliest spot
    return "".join(out)`,
        java: `String smallestStringWithSwaps(String s, List<List<Integer>> pairs) {
    int n = s.length();
    DSU dsu = new DSU(n);
    for (List<Integer> p : pairs) dsu.union(p.get(0), p.get(1));
    Map<Integer, List<Integer>> groups = new HashMap<>();   // root -> its indexes, rising
    for (int i = 0; i < n; i++)
        groups.computeIfAbsent(dsu.find(i), k -> new ArrayList<>()).add(i);
    char[] out = new char[n];
    for (List<Integer> idx : groups.values()) {
        char[] letters = new char[idx.size()];
        for (int k = 0; k < idx.size(); k++) letters[k] = s.charAt(idx.get(k));
        Arrays.sort(letters);
        for (int k = 0; k < idx.size(); k++) out[idx.get(k)] = letters[k];   // smallest, earliest
    }
    return new String(out);
}`,
        cpp: `string smallestStringWithSwaps(string s, const vector<vector<int>>& pairs) {
    int n = s.size();
    DSU dsu(n);
    for (auto& p : pairs) dsu.unite(p[0], p[1]);
    unordered_map<int, vector<int>> groups;    // root -> its indexes, rising
    for (int i = 0; i < n; i++) groups[dsu.find(i)].push_back(i);
    for (auto& [root, idx] : groups) {
        string letters;
        for (int i : idx) letters += s[i];
        sort(letters.begin(), letters.end());
        for (size_t k = 0; k < idx.size(); k++) s[idx[k]] = letters[k];   // smallest, earliest
    }
    return s;
}`,
        js: `function smallestStringWithSwaps(s, pairs) {
  const n = s.length, dsu = new DSU(n);
  for (const [a, b] of pairs) dsu.union(a, b);
  const groups = new Map();                  // root -> its indexes, rising
  for (let i = 0; i < n; i++) {
    const r = dsu.find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(i);
  }
  const out = new Array(n);
  for (const idx of groups.values()) {
    const letters = idx.map((i) => s[i]).sort();
    idx.forEach((i, k) => { out[i] = letters[k]; });   // smallest, earliest
  }
  return out.join("");
}`,
      },
      problems: ["1202-smallest-string-with-swaps", "0721-accounts-merge", "0947-most-stones-removed-with-same-row-or-column"],
    },
    {
      id: "weighted",
      name: "Weighted union-find (ratios along the links)",
      clues: "\"a / b = 2.0, b / c = 3.0, what is a / c?\", \"evaluate division\", relations that multiply or add along a chain, \"is this new fact consistent with the old ones?\"",
      how: "Store a number on every parent link: scale[x] = x / parent[x]. Multiplying the ratios along the path from x to its root gives x / root, and path compression multiplies them as it shortens the path. Two items in the same group divide out as (x / root) ÷ (y / root). To join a / b = v, hang a's root under b's root with the ratio that keeps a / b = v.",
      solves: "Given facts a / b = v, answer each query c / d, or -1 when it can't be worked out.",
      note: "Hanging root ra under root rb: ra / rb = (a / b) × (b / rb) ÷ (a / ra) = v × scale[b] ÷ scale[a], read right after both finds. The same trick with sums instead of products handles \"x is k more than y\" facts. A fact whose two sides are already in one group can be checked instead of joined: compare scale[a] ÷ scale[b] with v.",
      cost: "O((E + Q) · α(n)) time · O(n) space for E facts, Q queries and n names",
      code: {
        pseudo: `function calcEquation(facts, values, queries)
    parent ← empty map
    scale ← empty map   // scale[x] = x / parent[x]
    function find(x)
        if parent[x] ≠ x
            p ← parent[x]
            parent[x] ← find(p)    // compress
            scale[x] ← scale[x] × scale[p]
        return parent[x]
    for each index i, (a, b) in facts
        for each x in [a, b]
            if x not in parent
                parent[x] ← x, scale[x] ← 1
        v ← values[i], ra ← find(a), rb ← find(b)
        if ra ≠ rb   // keep a / b = v
            parent[ra] ← rb
            scale[ra] ← v × scale[b] / scale[a]
    out ← []
    for each (c, d) in queries
        if c or d not in parent
            out.push(-1)
        else if find(c) ≠ find(d)
            out.push(-1)   // never linked
        else
            out.push(scale[c] / scale[d])
    return out`,
        py: `def calc_equation(facts, values, queries):
    parent, scale = {}, {}            # scale[x] = x / parent[x]

    def find(x):
        if parent[x] != x:
            p = parent[x]
            parent[x] = find(p)       # compress; scale[p] is now p / root
            scale[x] *= scale[p]
        return parent[x]

    for (a, b), v in zip(facts, values):
        for x in (a, b):
            if x not in parent:
                parent[x], scale[x] = x, 1.0
        ra, rb = find(a), find(b)
        if ra != rb:                  # keep a / b = v
            parent[ra] = rb
            scale[ra] = v * scale[b] / scale[a]
    out = []
    for c, d in queries:
        if c not in parent or d not in parent or find(c) != find(d):
            out.append(-1.0)
        else:
            out.append(scale[c] / scale[d])
    return out`,
        java: `Map<String, String> parent = new HashMap<>();
Map<String, Double> scale = new HashMap<>();     // scale[x] = x / parent[x]

String find(String x) {
    String p = parent.get(x);
    if (!p.equals(x)) {
        String root = find(p);                   // scale[p] is now p / root
        scale.put(x, scale.get(x) * scale.get(p));
        parent.put(x, root);
    }
    return parent.get(x);
}

double[] calcEquation(String[][] facts, double[] values, String[][] queries) {
    parent.clear(); scale.clear();
    for (int i = 0; i < facts.length; i++) {
        String a = facts[i][0], b = facts[i][1];
        for (String x : new String[] { a, b })
            if (!parent.containsKey(x)) { parent.put(x, x); scale.put(x, 1.0); }
        String ra = find(a), rb = find(b);
        if (!ra.equals(rb)) {                    // keep a / b = values[i]
            parent.put(ra, rb);
            scale.put(ra, values[i] * scale.get(b) / scale.get(a));
        }
    }
    double[] out = new double[queries.length];
    for (int i = 0; i < queries.length; i++) {
        String c = queries[i][0], d = queries[i][1];
        if (!parent.containsKey(c) || !parent.containsKey(d) || !find(c).equals(find(d))) out[i] = -1.0;
        else out[i] = scale.get(c) / scale.get(d);
    }
    return out;
}`,
        cpp: `unordered_map<string, string> parent;
unordered_map<string, double> scale;             // scale[x] = x / parent[x]

string find(const string& x) {
    string p = parent[x];
    if (p != x) {
        string root = find(p);                   // scale[p] is now p / root
        scale[x] *= scale[p];
        parent[x] = root;
    }
    return parent[x];
}

vector<double> calcEquation(const vector<vector<string>>& facts, const vector<double>& values,
                            const vector<vector<string>>& queries) {
    parent.clear(); scale.clear();
    for (size_t i = 0; i < facts.size(); i++) {
        const string &a = facts[i][0], &b = facts[i][1];
        for (const string& x : {a, b})
            if (!parent.count(x)) { parent[x] = x; scale[x] = 1.0; }
        string ra = find(a), rb = find(b);
        if (ra != rb) {                          // keep a / b = values[i]
            parent[ra] = rb;
            scale[ra] = values[i] * scale[b] / scale[a];
        }
    }
    vector<double> out;
    for (auto& q : queries) {
        const string &c = q[0], &d = q[1];
        if (!parent.count(c) || !parent.count(d) || find(c) != find(d)) out.push_back(-1.0);
        else out.push_back(scale[c] / scale[d]);
    }
    return out;
}`,
        js: `function calcEquation(facts, values, queries) {
  const parent = new Map(), scale = new Map();   // scale[x] = x / parent[x]
  const find = (x) => {
    const p = parent.get(x);
    if (p !== x) {
      const root = find(p);                      // scale[p] is now p / root
      scale.set(x, scale.get(x) * scale.get(p));
      parent.set(x, root);
    }
    return parent.get(x);
  };
  facts.forEach(([a, b], i) => {
    for (const x of [a, b]) if (!parent.has(x)) { parent.set(x, x); scale.set(x, 1); }
    const ra = find(a), rb = find(b);
    if (ra !== rb) {                             // keep a / b = values[i]
      parent.set(ra, rb);
      scale.set(ra, values[i] * scale.get(b) / scale.get(a));
    }
  });
  return queries.map(([c, d]) =>
    !parent.has(c) || !parent.has(d) || find(c) !== find(d) ? -1 : scale.get(c) / scale.get(d));
}`,
      },
      problems: ["0399-evaluate-division"],
    },
  ],
  notFor: [
    "Splitting groups apart or deleting edges: union-find only merges. Process the deletions backwards as additions, or use a graph search.",
    "Shortest paths or the actual path between two nodes: union-find knows only whether they're connected. Use BFS or Dijkstra.",
    "Directed reachability (a → b doesn't mean b → a): union-find treats every link as two-way.",
  ],
  mistakes: [
    "Comparing parent[a] = parent[b] instead of find(a) = find(b): parents aren't roots until the path is followed.",
    "Linking the items instead of their roots (parent[a] ← b), which cuts a off from the rest of its group.",
    "Counting groups as distinct parent values: parents can be stale. Count roots (find(i) = i) or keep a running count.",
    "Off by one with 1-based node labels: make the DSU one bigger and ignore index 0.",
    "Checking the \"must differ\" facts before every \"must equal\" fact has been joined.",
    "Weighted union-find: setting scale[ra] ← v when joining roots. That's a / b, but the link is between ra and rb: use v × scale[b] ÷ scale[a], read after both finds.",
  ],
};
