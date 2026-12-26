import type { PatternSheet } from "./types";

export const graphs: PatternSheet = {
  topic: "Graphs",
  start: {
    easy: "1971-find-if-path-exists-in-graph",
    medium: "0200-number-of-islands",
    hard: "0127-word-ladder",
  },
  terms: [
    { term: "Node and edge", meaning: "Nodes (or vertices) are the things; an edge connects two of them. A grid is a graph too: each cell is a node joined to its up, down, left and right neighbours." },
    { term: "Directed / undirected", meaning: "A directed edge goes one way (a prerequisite, a flight). An undirected edge goes both ways, so add it to both nodes' lists." },
    { term: "Weighted", meaning: "Each edge has a cost (a time, a distance). Without weights, every edge counts as 1." },
    { term: "Adjacency list", meaning: "For each node, the list of nodes it connects to. Built in O(V + E) from an edge list; the usual way to store a graph." },
    { term: "Visited", meaning: "A mark (a set, an array, or changing the cell) so each node is handled once. Without it, a cycle loops forever." },
    { term: "BFS", meaning: "Breadth-first search: explore with a queue, nearest nodes first. In an unweighted graph, the first time BFS reaches a node is along a shortest path." },
    { term: "DFS", meaning: "Depth-first search: go as deep as possible before backing up, with recursion or a stack. Good for exploring everything reachable, such as one island." },
    { term: "Connected component", meaning: "A group of nodes that can all reach each other, such as one island. Count them by starting a search from each unvisited node." },
    { term: "In-degree", meaning: "How many edges point into a node: for a course, how many prerequisites it still waits on." },
    { term: "Topological order", meaning: "An order where every edge goes from earlier to later, so each task comes after what it depends on. It exists exactly when there's no cycle (a DAG)." },
    { term: "Relaxation", meaning: "The step every shortest-path method repeats: if going through u gives v a shorter distance than it has, update v." },
    { term: "State", meaning: "Everything that decides what you can do next: often a node plus something extra (keys held, walls removed, nodes visited). BFS can search states instead of places." },
    { term: "Bipartite", meaning: "The nodes split into two groups with every edge going between them. True exactly when the graph has no cycle of odd length." },
    { term: "Minimum spanning tree", meaning: "The cheapest set of edges that still connects every node. It has n − 1 edges and no cycle." },
    { term: "Bridge", meaning: "An edge whose removal disconnects the graph: no other route joins its two sides." },
  ],
  patterns: [
    {
      id: "bfs",
      name: "BFS: fewest steps",
      clues: "\"shortest path\", \"fewest moves/steps/transformations\", \"minimum number of…\" when every move costs the same",
      how: "Start a queue from the source with distance 0. Pop a node and give each unvisited neighbour distance + 1, marking it visited as you push it. Nodes come out in order of distance, so each node's first distance is its shortest.",
      solves: "The fewest edges from s to t in an undirected graph with nodes 0 to n − 1 (−1 if t can't be reached).",
      cost: "O(V + E) time · O(V + E) space",
      code: {
        pseudo: `function fewestEdges(n, edges, s, t)
    adj ← n empty lists
    for each [u, v] in edges
        adj[u].push(v), adj[v].push(u)
    dist ← array of n, all -1   // -1: not seen
    dist[s] ← 0
    queue ← queue of [s]
    while queue not empty
        u ← queue.popFront()
        for each v in adj[u]
            if dist[v] = -1      // first visit
                dist[v] ← dist[u] + 1
                queue.push(v)
    return dist[t]`,
        py: `from collections import deque

def fewest_edges(n, edges, s, t):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist = [-1] * n                   # -1: not seen yet
    dist[s] = 0
    queue = deque([s])
    while queue:
        u = queue.popleft()
        for v in adj[u]:
            if dist[v] == -1:         # first visit is the shortest
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist[t]`,
        java: `int fewestEdges(int n, int[][] edges, int s, int t) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
    int[] dist = new int[n];
    Arrays.fill(dist, -1);                  // -1: not seen yet
    dist[s] = 0;
    Deque<Integer> queue = new ArrayDeque<>(List.of(s));
    while (!queue.isEmpty()) {
        int u = queue.poll();
        for (int v : adj.get(u))
            if (dist[v] == -1) {            // first visit is the shortest
                dist[v] = dist[u] + 1;
                queue.offer(v);
            }
    }
    return dist[t];
}`,
        cpp: `int fewestEdges(int n, const vector<vector<int>>& edges, int s, int t) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> dist(n, -1);                // -1: not seen yet
    dist[s] = 0;
    queue<int> q;
    q.push(s);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u])
            if (dist[v] == -1) {            // first visit is the shortest
                dist[v] = dist[u] + 1;
                q.push(v);
            }
    }
    return dist[t];
}`,
        js: `function fewestEdges(n, edges, s, t) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const dist = new Array(n).fill(-1);      // -1: not seen yet
  dist[s] = 0;
  const queue = [s];
  for (let head = 0; head < queue.length; head++) {   // head = front
    const u = queue[head];
    for (const v of adj[u])
      if (dist[v] === -1) {                // first visit is the shortest
        dist[v] = dist[u] + 1;
        queue.push(v);
      }
  }
  return dist[t];
}`,
      },
      problems: ["1971-find-if-path-exists-in-graph", "0841-keys-and-rooms", "1091-shortest-path-in-binary-matrix", "0127-word-ladder"],
    },
    {
      id: "grid-dfs",
      name: "Grid flood fill (DFS)",
      clues: "\"islands\", \"regions\", \"connected cells\", \"flood fill\", \"area of the largest…\"",
      how: "Scan every cell. When you find an unvisited land cell, that's a new island: count it and sink the whole island with DFS, so its other cells aren't counted again. Sinking (or a visited set) is the visited mark.",
      solves: "Count the islands of \"1\"s in a grid of \"1\" (land) and \"0\" (water), joined up, down, left and right. The grid is changed.",
      cost: "O(rows × cols) time · O(rows × cols) recursion depth at worst",
      code: {
        pseudo: `function countIslands(grid)
    count ← 0
    for r ← 0 to rows - 1
        for c ← 0 to cols - 1
            if grid[r][c] = "1"
                count += 1
                sink(grid, r, c)  // erase it
    return count

function sink(grid, r, c)
    if (r, c) is off the grid or grid[r][c] ≠ "1"
        return
    grid[r][c] ← "0"             // visited
    sink(grid, r + 1, c), sink(grid, r - 1, c)
    sink(grid, r, c + 1), sink(grid, r, c - 1)`,
        py: `def count_islands(grid):
    rows, cols = len(grid), len(grid[0])

    def sink(r, c):
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1":
            return
        grid[r][c] = "0"              # visited
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)            # erase this island
    return count`,
        java: `int countIslands(char[][] grid) {
    int count = 0;
    for (int r = 0; r < grid.length; r++)
        for (int c = 0; c < grid[0].length; c++)
            if (grid[r][c] == '1') {
                count++;
                sink(grid, r, c);           // erase this island
            }
    return count;
}

void sink(char[][] grid, int r, int c) {
    if (r < 0 || c < 0 || r >= grid.length || c >= grid[0].length || grid[r][c] != '1')
        return;
    grid[r][c] = '0';                       // visited
    sink(grid, r + 1, c); sink(grid, r - 1, c);
    sink(grid, r, c + 1); sink(grid, r, c - 1);
}`,
        cpp: `void sink(vector<vector<char>>& grid, int r, int c) {
    if (r < 0 || c < 0 || r >= (int)grid.size() || c >= (int)grid[0].size() || grid[r][c] != '1')
        return;
    grid[r][c] = '0';                       // visited
    sink(grid, r + 1, c); sink(grid, r - 1, c);
    sink(grid, r, c + 1); sink(grid, r, c - 1);
}

int countIslands(vector<vector<char>> grid) {
    int count = 0;
    for (int r = 0; r < (int)grid.size(); r++)
        for (int c = 0; c < (int)grid[0].size(); c++)
            if (grid[r][c] == '1') {
                count++;
                sink(grid, r, c);           // erase this island
            }
    return count;
}`,
        js: `function countIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  const sink = (r, c) => {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0";                      // visited
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  let count = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (grid[r][c] === "1") {
        count++;
        sink(r, c);                        // erase this island
      }
  return count;
}`,
      },
      problems: ["0733-flood-fill", "0200-number-of-islands", "0695-max-area-of-island", "1020-number-of-enclaves"],
    },
    {
      id: "multi-source",
      name: "Multi-source BFS (in rounds)",
      clues: "\"minutes until every…\", \"distance to the nearest…\", spreading from many places at once (rot, fire, water)",
      how: "Put every source in the queue before starting, then run BFS one round at a time: everything in the queue now spreads one step, and that's one minute. It's one BFS with all sources at distance 0.",
      solves: "Rotting Oranges: 2 = rotten, 1 = fresh, 0 = empty. Each minute rot spreads to the four neighbours. Minutes until nothing is fresh (−1 if some orange never rots). The grid is changed.",
      cost: "O(rows × cols) time and space",
      code: {
        pseudo: `function minutesToRot(grid)
    queue ← empty queue, fresh ← 0
    for each cell (r, c)
        if grid[r][c] = 2
            queue.push((r, c))  // every source
        else if grid[r][c] = 1
            fresh += 1
    minutes ← 0
    while queue not empty and fresh > 0
        repeat size(queue) times   // one minute
            (r, c) ← queue.popFront()
            for each neighbour (x, y) of (r, c)
                if grid[x][y] = 1
                    grid[x][y] ← 2
                    fresh -= 1
                    queue.push((x, y))
        minutes += 1
    if fresh > 0
        return -1
    return minutes`,
        py: `from collections import deque

def minutes_to_rot(grid):
    rows, cols = len(grid), len(grid[0])
    queue, fresh = deque(), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                queue.append((r, c))      # all sources at once
            elif grid[r][c] == 1:
                fresh += 1
    minutes = 0
    while queue and fresh:
        for _ in range(len(queue)):       # one minute
            r, c = queue.popleft()
            for x, y in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= x < rows and 0 <= y < cols and grid[x][y] == 1:
                    grid[x][y] = 2
                    fresh -= 1
                    queue.append((x, y))
        minutes += 1
    return -1 if fresh else minutes`,
        java: `int minutesToRot(int[][] grid) {
    int rows = grid.length, cols = grid[0].length, fresh = 0;
    Deque<int[]> queue = new ArrayDeque<>();
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 2) queue.offer(new int[] { r, c });  // all sources
            else if (grid[r][c] == 1) fresh++;
        }
    int[][] dirs = { {1, 0}, {-1, 0}, {0, 1}, {0, -1} };
    int minutes = 0;
    while (!queue.isEmpty() && fresh > 0) {
        for (int k = queue.size(); k > 0; k--) {     // one minute
            int[] cell = queue.poll();
            for (int[] d : dirs) {
                int x = cell[0] + d[0], y = cell[1] + d[1];
                if (x >= 0 && y >= 0 && x < rows && y < cols && grid[x][y] == 1) {
                    grid[x][y] = 2;
                    fresh--;
                    queue.offer(new int[] { x, y });
                }
            }
        }
        minutes++;
    }
    return fresh > 0 ? -1 : minutes;
}`,
        cpp: `int minutesToRot(vector<vector<int>> grid) {
    int rows = grid.size(), cols = grid[0].size(), fresh = 0;
    queue<pair<int, int>> q;
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            if (grid[r][c] == 2) q.push({r, c});     // all sources at once
            else if (grid[r][c] == 1) fresh++;
        }
    int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    int minutes = 0;
    while (!q.empty() && fresh > 0) {
        for (int k = q.size(); k > 0; k--) {         // one minute
            auto [r, c] = q.front(); q.pop();
            for (int d = 0; d < 4; d++) {
                int x = r + dr[d], y = c + dc[d];
                if (x >= 0 && y >= 0 && x < rows && y < cols && grid[x][y] == 1) {
                    grid[x][y] = 2;
                    fresh--;
                    q.push({x, y});
                }
            }
        }
        minutes++;
    }
    return fresh > 0 ? -1 : minutes;
}`,
        js: `function minutesToRot(grid) {
  const rows = grid.length, cols = grid[0].length;
  let queue = [], fresh = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 2) queue.push([r, c]);    // all sources at once
      else if (grid[r][c] === 1) fresh++;
    }
  let minutes = 0;
  while (queue.length && fresh > 0) {
    const next = [];                               // one minute
    for (const [r, c] of queue)
      for (const [x, y] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]])
        if (x >= 0 && y >= 0 && x < rows && y < cols && grid[x][y] === 1) {
          grid[x][y] = 2;
          fresh--;
          next.push([x, y]);
        }
    queue = next;
    minutes++;
  }
  return fresh > 0 ? -1 : minutes;
}`,
      },
      problems: ["0994-rotting-oranges", "0542-01-matrix", "0417-pacific-atlantic-water-flow", "0934-shortest-bridge"],
    },
    {
      id: "state-bfs",
      name: "BFS over states",
      clues: "\"open the lock\", \"word ladder\", \"fewest moves to reach a combination\", \"with at most k walls removed\", \"visit every node\", where what you can do next depends on more than your position",
      how: "When the same place can be reached in different situations, make the whole situation the node: a lock's code, (cell, walls removed), (node, nodes visited). Generate its neighbours on the fly and run the usual BFS, marking states as seen, not places.",
      solves: "Open the Lock: the fewest single-wheel turns from 0000 to target without ever showing a dead end (−1 if impossible).",
      cost: "O(states × moves per state) time and space: here 10⁴ codes × 8 turns",
      code: {
        pseudo: `function openLock(deadends, target)
    dead ← set of deadends
    if "0000" in dead
        return -1
    dist ← map {"0000": 0}   // state → moves
    queue ← queue of ["0000"]
    while queue not empty
        s ← queue.popFront()
        if s = target
            return dist[s]
        for each wheel i, turn in [+1, -1]
            t ← s with wheel i turned (9 ↔ 0)
            if t not in dead and t not in dist
                dist[t] ← dist[s] + 1
                queue.push(t)
    return -1`,
        py: `from collections import deque

def open_lock(deadends, target):
    dead = set(deadends)
    if "0000" in dead:
        return -1
    dist = {"0000": 0}                # state -> moves
    queue = deque(["0000"])
    while queue:
        s = queue.popleft()
        if s == target:
            return dist[s]
        for i in range(4):
            for step in (1, -1):
                d = (int(s[i]) + step) % 10
                t = s[:i] + str(d) + s[i + 1:]
                if t not in dead and t not in dist:
                    dist[t] = dist[s] + 1
                    queue.append(t)
    return -1`,
        java: `int openLock(String[] deadends, String target) {
    Set<String> dead = new HashSet<>(Arrays.asList(deadends));
    if (dead.contains("0000")) return -1;
    Map<String, Integer> dist = new HashMap<>();   // state -> moves
    dist.put("0000", 0);
    ArrayDeque<String> queue = new ArrayDeque<>(List.of("0000"));
    while (!queue.isEmpty()) {
        String s = queue.poll();
        if (s.equals(target)) return dist.get(s);
        for (int i = 0; i < 4; i++)
            for (int step : new int[] { 1, -1 }) {
                char[] c = s.toCharArray();
                c[i] = (char) ('0' + (c[i] - '0' + step + 10) % 10);
                String t = new String(c);
                if (!dead.contains(t) && !dist.containsKey(t)) {
                    dist.put(t, dist.get(s) + 1);
                    queue.add(t);
                }
            }
    }
    return -1;
}`,
        cpp: `int openLock(const vector<string>& deadends, const string& target) {
    unordered_set<string> dead(deadends.begin(), deadends.end());
    if (dead.count("0000")) return -1;
    unordered_map<string, int> dist{{"0000", 0}};   // state -> moves
    queue<string> q;
    q.push("0000");
    while (!q.empty()) {
        string s = q.front(); q.pop();
        if (s == target) return dist[s];
        for (int i = 0; i < 4; i++)
            for (int step : {1, -1}) {
                string t = s;
                t[i] = '0' + (s[i] - '0' + step + 10) % 10;
                if (!dead.count(t) && !dist.count(t)) {
                    dist[t] = dist[s] + 1;
                    q.push(t);
                }
            }
    }
    return -1;
}`,
        js: `function openLock(deadends, target) {
  const dead = new Set(deadends);
  if (dead.has("0000")) return -1;
  const dist = new Map([["0000", 0]]);           // state -> moves
  const queue = ["0000"];
  for (let head = 0; head < queue.length; head++) {
    const s = queue[head];
    if (s === target) return dist.get(s);
    for (let i = 0; i < 4; i++)
      for (const step of [1, -1]) {
        const d = (Number(s[i]) + step + 10) % 10;
        const t = s.slice(0, i) + d + s.slice(i + 1);
        if (!dead.has(t) && !dist.has(t)) {
          dist.set(t, dist.get(s) + 1);
          queue.push(t);
        }
      }
  }
  return -1;
}`,
      },
      problems: ["0752-open-the-lock", "0433-minimum-genetic-mutation", "0127-word-ladder", "0847-shortest-path-visiting-all-nodes"],
    },
    {
      id: "bipartite",
      name: "Two colours (bipartite check)",
      clues: "\"split into two groups\", \"bipartite\", \"no two people who dislike each other in the same group\", \"colour with two colours so neighbours differ\"",
      how: "Colour a start node 0 and spread out with BFS, giving every neighbour the opposite colour. An edge between two nodes of the same colour means an odd cycle, so no split exists. Start again from each node still uncoloured: the graph may come in pieces.",
      solves: "Can the nodes 0 to n − 1 of an undirected graph be split into two groups so that every edge joins the two groups?",
      cost: "O(V + E) time · O(V + E) space",
      code: {
        pseudo: `function isBipartite(n, edges)
    adj ← n empty lists
    for each [u, v] in edges
        adj[u].push(v), adj[v].push(u)
    colour ← array of n, all -1  // -1: not yet
    for s ← 0 to n - 1
        if colour[s] ≠ -1
            continue
        colour[s] ← 0          // a new piece
        queue ← queue of [s]
        while queue not empty
            u ← queue.popFront()
            for each v in adj[u]
                if colour[v] = -1
                    colour[v] ← 1 - colour[u]
                    queue.push(v)
                else if colour[v] = colour[u]
                    return false   // same group
    return true`,
        py: `from collections import deque

def is_bipartite(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    colour = [-1] * n                 # -1: not coloured yet
    for s in range(n):
        if colour[s] != -1:
            continue
        colour[s] = 0                 # a new piece of the graph
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in adj[u]:
                if colour[v] == -1:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return False      # an edge inside one group
    return True`,
        java: `boolean isBipartite(int n, int[][] edges) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
    int[] colour = new int[n];
    Arrays.fill(colour, -1);                     // -1: not coloured yet
    for (int s = 0; s < n; s++) {
        if (colour[s] != -1) continue;
        colour[s] = 0;                           // a new piece
        ArrayDeque<Integer> queue = new ArrayDeque<>(List.of(s));
        while (!queue.isEmpty()) {
            int u = queue.poll();
            for (int v : adj.get(u)) {
                if (colour[v] == -1) { colour[v] = 1 - colour[u]; queue.add(v); }
                else if (colour[v] == colour[u]) return false;  // same group
            }
        }
    }
    return true;
}`,
        cpp: `bool isBipartite(int n, const vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) { adj[e[0]].push_back(e[1]); adj[e[1]].push_back(e[0]); }
    vector<int> colour(n, -1);                   // -1: not coloured yet
    for (int s = 0; s < n; s++) {
        if (colour[s] != -1) continue;
        colour[s] = 0;                           // a new piece
        queue<int> q;
        q.push(s);
        while (!q.empty()) {
            int u = q.front(); q.pop();
            for (int v : adj[u]) {
                if (colour[v] == -1) { colour[v] = 1 - colour[u]; q.push(v); }
                else if (colour[v] == colour[u]) return false;  // same group
            }
        }
    }
    return true;
}`,
        js: `function isBipartite(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const colour = new Array(n).fill(-1);          // -1: not coloured yet
  for (let s = 0; s < n; s++) {
    if (colour[s] !== -1) continue;
    colour[s] = 0;                               // a new piece
    const queue = [s];
    for (let head = 0; head < queue.length; head++) {
      const u = queue[head];
      for (const v of adj[u]) {
        if (colour[v] === -1) { colour[v] = 1 - colour[u]; queue.push(v); }
        else if (colour[v] === colour[u]) return false;  // same group
      }
    }
  }
  return true;
}`,
      },
      problems: ["0785-is-graph-bipartite", "0886-possible-bipartition"],
    },
    {
      id: "topo",
      name: "Topological sort (Kahn's algorithm)",
      clues: "\"prerequisites\", \"dependencies\", \"order of tasks/courses/recipes\", \"is it possible to finish\", detecting a cycle in a directed graph",
      how: "Count each node's in-degree. Start a queue with every node that waits on nothing. Take one, put it in the order, and lower its neighbours' in-degrees; any that reach 0 join the queue. If some nodes never reach 0, there's a cycle.",
      solves: "An order to take courses 0 to n − 1, where [a, b] means b must come before a (an empty list if impossible).",
      cost: "O(V + E) time · O(V + E) space",
      code: {
        pseudo: `function courseOrder(n, prereqs)  // [a, b]: b first
    adj ← n empty lists
    indeg ← array of n, all 0
    for each [a, b] in prereqs
        adj[b].push(a)
        indeg[a] += 1
    queue ← every node with indeg 0, in order
    order ← []
    while queue not empty
        u ← queue.popFront()
        order.push(u)
        for each v in adj[u]
            indeg[v] -= 1
            if indeg[v] = 0   // nothing to wait on
                queue.push(v)
    if length(order) < n          // a cycle
        return []
    return order`,
        py: `from collections import deque

def course_order(n, prereqs):         # [a, b]: b comes first
    adj = [[] for _ in range(n)]
    indeg = [0] * n
    for a, b in prereqs:
        adj[b].append(a)
        indeg[a] += 1
    queue = deque(i for i in range(n) if indeg[i] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:         # nothing left to wait on
                queue.append(v)
    return order if len(order) == n else []   # short: a cycle`,
        java: `int[] courseOrder(int n, int[][] prereqs) {      // [a, b]: b first
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    int[] indeg = new int[n];
    for (int[] p : prereqs) { adj.get(p[1]).add(p[0]); indeg[p[0]]++; }
    Deque<Integer> queue = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (indeg[i] == 0) queue.offer(i);
    int[] order = new int[n];
    int size = 0;
    while (!queue.isEmpty()) {
        int u = queue.poll();
        order[size++] = u;
        for (int v : adj.get(u))
            if (--indeg[v] == 0) queue.offer(v);  // nothing left to wait on
    }
    return size == n ? order : new int[0];        // short: a cycle
}`,
        cpp: `vector<int> courseOrder(int n, const vector<vector<int>>& prereqs) {
    vector<vector<int>> adj(n);                   // [a, b]: b comes first
    vector<int> indeg(n, 0);
    for (auto& p : prereqs) { adj[p[1]].push_back(p[0]); indeg[p[0]]++; }
    queue<int> q;
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.push(i);
    vector<int> order;
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u])
            if (--indeg[v] == 0) q.push(v);       // nothing left to wait on
    }
    if ((int)order.size() < n) return {};         // short: a cycle
    return order;
}`,
        js: `function courseOrder(n, prereqs) {              // [a, b]: b comes first
  const adj = Array.from({ length: n }, () => []);
  const indeg = new Array(n).fill(0);
  for (const [a, b] of prereqs) { adj[b].push(a); indeg[a]++; }
  const queue = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
  for (let head = 0; head < queue.length; head++)  // queue doubles as the order
    for (const v of adj[queue[head]])
      if (--indeg[v] === 0) queue.push(v);         // nothing left to wait on
  return queue.length === n ? queue : [];          // short: a cycle
}`,
      },
      problems: ["0207-course-schedule", "0210-course-schedule-ii", "2115-find-all-possible-recipes-from-given-supplies", "0802-find-eventual-safe-states"],
    },
    {
      id: "dfs-colours",
      name: "Cycles in a directed graph (DFS colours)",
      clues: "\"eventual safe states\", \"detect a cycle in a directed graph\", \"can every task finish\", \"deadlock\", nodes that can or can't reach a loop",
      how: "Give each node one of three marks: new, on the current path, finished. A DFS that reaches a node still on the path has found a cycle. A node is safe when every edge leads to a safe node; an unsafe node keeps its \"on the path\" mark, so any later search that reaches it stops at once.",
      solves: "The safe nodes of a directed graph with nodes 0 to n − 1, in increasing order: those from which no path ever reaches a cycle.",
      cost: "O(V + E) time · O(V + E) space (O(V) recursion)",
      code: {
        pseudo: `function safeNodes(n, edges)
    adj ← n empty lists
    for each [u, v] in edges
        adj[u].push(v)
    state ← array of n, all 0
    // 0 new, 1 on the path (or unsafe), 2 safe
    function safe(u)
        if state[u] > 0
            return state[u] = 2   // 1: a cycle
        state[u] ← 1
        for each v in adj[u]
            if not safe(v)
                return false  // u stays 1: unsafe
        state[u] ← 2
        return true
    out ← []
    for u ← 0 to n - 1
        if safe(u)
            out.push(u)
    return out`,
        py: `def safe_nodes(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
    state = [0] * n          # 0 new, 1 on the path (or unsafe), 2 safe
    def safe(u):
        if state[u] > 0:
            return state[u] == 2      # 1: we're on a cycle
        state[u] = 1
        for v in adj[u]:
            if not safe(v):
                return False          # u stays 1: unsafe
        state[u] = 2
        return True
    return [u for u in range(n) if safe(u)]`,
        java: `List<Integer> safeNodes(int n, int[][] edges) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] e : edges) adj.get(e[0]).add(e[1]);
    int[] state = new int[n];       // 0 new, 1 on the path (or unsafe), 2 safe
    List<Integer> out = new ArrayList<>();
    for (int u = 0; u < n; u++) if (safe(u, adj, state)) out.add(u);
    return out;
}

boolean safe(int u, List<List<Integer>> adj, int[] state) {
    if (state[u] > 0) return state[u] == 2;      // 1: we're on a cycle
    state[u] = 1;
    for (int v : adj.get(u))
        if (!safe(v, adj, state)) return false;  // u stays 1: unsafe
    state[u] = 2;
    return true;
}`,
        cpp: `bool safe(int u, const vector<vector<int>>& adj, vector<int>& state) {
    if (state[u] > 0) return state[u] == 2;      // 1: we're on a cycle
    state[u] = 1;
    for (int v : adj[u])
        if (!safe(v, adj, state)) return false;  // u stays 1: unsafe
    state[u] = 2;
    return true;
}

vector<int> safeNodes(int n, const vector<vector<int>>& edges) {
    vector<vector<int>> adj(n);
    for (auto& e : edges) adj[e[0]].push_back(e[1]);
    vector<int> state(n, 0);        // 0 new, 1 on the path (or unsafe), 2 safe
    vector<int> out;
    for (int u = 0; u < n; u++) if (safe(u, adj, state)) out.push_back(u);
    return out;
}`,
        js: `function safeNodes(n, edges) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) adj[u].push(v);
  const state = new Array(n).fill(0);  // 0 new, 1 on the path (or unsafe), 2 safe
  const safe = (u) => {
    if (state[u] > 0) return state[u] === 2;     // 1: we're on a cycle
    state[u] = 1;
    for (const v of adj[u]) if (!safe(v)) return false;  // u stays 1
    state[u] = 2;
    return true;
  };
  const out = [];
  for (let u = 0; u < n; u++) if (safe(u)) out.push(u);
  return out;
}`,
      },
      problems: ["0802-find-eventual-safe-states", "0207-course-schedule"],
    },
    {
      id: "dijkstra",
      name: "Dijkstra: cheapest path with weights",
      clues: "\"minimum time/cost/effort\" when edges have different non-negative costs, \"network delay\", \"cheapest route\"",
      how: "A min-heap holds (distance so far, node). Pop the closest node; if this entry is out of date (a shorter one was already found), skip it. Otherwise try each edge: if it gives a neighbour a shorter distance, record it and push the neighbour.",
      solves: "The cheapest distance from s to every node in a directed graph with non-negative weights (−1 if unreachable).",
      note: "JavaScript: uses the MinHeap class from the Heaps cheat sheet (template 1).",
      cost: "O((V + E) log V) time · O(V + E) space",
      code: {
        pseudo: `function shortestFrom(n, edges, s)  // [u, v, w]
    adj ← n empty lists
    for each [u, v, w] in edges
        adj[u].push((v, w))
    dist ← array of n, all ∞
    dist[s] ← 0
    heap ← min-heap of [(0, s)]  // (distance, node)
    while heap not empty
        (d, u) ← heap.popMin()
        if d > dist[u]
            continue       // out-of-date entry
        for each (v, w) in adj[u]
            if d + w < dist[v]   // relax
                dist[v] ← d + w
                heap.push((dist[v], v))
    return dist   // ∞ (shown as -1): unreachable`,
        py: `import heapq

def shortest_from(n, edges, s):       # edges are [u, v, w]
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [float("inf")] * n
    dist[s] = 0
    heap = [(0, s)]                   # (distance, node)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                  # an out-of-date entry
        for v, w in adj[u]:
            if d + w < dist[v]:       # relax
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return [-1 if x == float("inf") else x for x in dist]`,
        java: `int[] shortestFrom(int n, int[][] edges, int s) {   // [u, v, w]
    List<List<int[]>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] e : edges) adj.get(e[0]).add(new int[] { e[1], e[2] });
    int[] dist = new int[n];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[s] = 0;
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
    heap.offer(new int[] { 0, s });                 // {distance, node}
    while (!heap.isEmpty()) {
        int[] top = heap.poll();
        int d = top[0], u = top[1];
        if (d > dist[u]) continue;                  // an out-of-date entry
        for (int[] e : adj.get(u))
            if (d + e[1] < dist[e[0]]) {            // relax
                dist[e[0]] = d + e[1];
                heap.offer(new int[] { dist[e[0]], e[0] });
            }
    }
    for (int i = 0; i < n; i++) if (dist[i] == Integer.MAX_VALUE) dist[i] = -1;
    return dist;
}`,
        cpp: `vector<int> shortestFrom(int n, const vector<vector<int>>& edges, int s) {
    vector<vector<pair<int, int>>> adj(n);          // edges are [u, v, w]
    for (auto& e : edges) adj[e[0]].push_back({e[1], e[2]});
    vector<int> dist(n, INT_MAX);
    dist[s] = 0;
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
    heap.push({0, s});                              // (distance, node)
    while (!heap.empty()) {
        auto [d, u] = heap.top(); heap.pop();
        if (d > dist[u]) continue;                  // an out-of-date entry
        for (auto [v, w] : adj[u])
            if (d + w < dist[v]) {                  // relax
                dist[v] = d + w;
                heap.push({dist[v], v});
            }
    }
    for (int& x : dist) if (x == INT_MAX) x = -1;
    return dist;
}`,
        js: `function shortestFrom(n, edges, s) {             // edges are [u, v, w]
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) adj[u].push([v, w]);
  const dist = new Array(n).fill(Infinity);
  dist[s] = 0;
  const heap = new MinHeap((x, y) => x[0] < y[0]);  // [distance, node]
  heap.push([0, s]);
  while (heap.size) {
    const [d, u] = heap.pop();
    if (d > dist[u]) continue;                     // an out-of-date entry
    for (const [v, w] of adj[u])
      if (d + w < dist[v]) {                       // relax
        dist[v] = d + w;
        heap.push([dist[v], v]);
      }
  }
  return dist.map((x) => (x === Infinity ? -1 : x));
}`,
      },
      problems: ["0743-network-delay-time", "1514-path-with-maximum-probability", "1631-path-with-minimum-effort", "0778-swim-in-rising-water"],
    },
    {
      id: "bellman-ford",
      name: "Bellman-Ford: at most k edges, or negative weights",
      clues: "\"at most k stops\", \"within k moves\", negative edge weights, \"detect a negative cycle\"",
      how: "Relax every edge once per round. After round r, cost[v] is the cheapest way to reach v using at most r edges, so k stops means k + 1 rounds. Read from last round's copy, or one round could chain two edges. With no limit, n − 1 rounds give every shortest path even with negative weights; if round n still improves something, there's a negative cycle.",
      solves: "Cheapest Flights Within K Stops: the cheapest price from src to dst with at most k stops in between (−1 if impossible).",
      cost: "O(k × E) time · O(V) space (full Bellman-Ford: O(V × E))",
      code: {
        pseudo: `function cheapestWithin(n, flights, src, dst, k)
    cost ← array of n, all ∞
    cost[src] ← 0
    repeat k + 1 times     // at most k + 1 flights
        next ← copy(cost)  // read last round only
        for each [u, v, w] in flights
            if cost[u] + w < next[v]
                next[v] ← cost[u] + w
        cost ← next
    if cost[dst] = ∞
        return -1
    return cost[dst]`,
        py: `def cheapest_within(n, flights, src, dst, k):
    INF = float("inf")
    cost = [INF] * n
    cost[src] = 0
    for _ in range(k + 1):            # at most k + 1 flights
        nxt = cost[:]                 # read last round only
        for u, v, w in flights:
            if cost[u] + w < nxt[v]:
                nxt[v] = cost[u] + w
        cost = nxt
    return -1 if cost[dst] == INF else cost[dst]`,
        java: `int cheapestWithin(int n, int[][] flights, int src, int dst, int k) {
    final int INF = Integer.MAX_VALUE;
    int[] cost = new int[n];
    Arrays.fill(cost, INF);
    cost[src] = 0;
    for (int round = 0; round <= k; round++) {   // at most k + 1 flights
        int[] next = cost.clone();               // read last round only
        for (int[] f : flights)
            if (cost[f[0]] != INF && cost[f[0]] + f[2] < next[f[1]])
                next[f[1]] = cost[f[0]] + f[2];
        cost = next;
    }
    return cost[dst] == INF ? -1 : cost[dst];
}`,
        cpp: `int cheapestWithin(int n, const vector<vector<int>>& flights, int src, int dst, int k) {
    const int INF = INT_MAX;
    vector<int> cost(n, INF);
    cost[src] = 0;
    for (int round = 0; round <= k; round++) {   // at most k + 1 flights
        vector<int> next = cost;                 // read last round only
        for (auto& f : flights)
            if (cost[f[0]] != INF && cost[f[0]] + f[2] < next[f[1]])
                next[f[1]] = cost[f[0]] + f[2];
        cost = next;
    }
    return cost[dst] == INF ? -1 : cost[dst];
}`,
        js: `function cheapestWithin(n, flights, src, dst, k) {
  let cost = new Array(n).fill(Infinity);
  cost[src] = 0;
  for (let round = 0; round <= k; round++) {     // at most k + 1 flights
    const next = [...cost];                      // read last round only
    for (const [u, v, w] of flights)
      if (cost[u] + w < next[v]) next[v] = cost[u] + w;
    cost = next;
  }
  return cost[dst] === Infinity ? -1 : cost[dst];
}`,
      },
      problems: ["0787-cheapest-flights-within-k-stops", "0743-network-delay-time"],
    },
    {
      id: "floyd",
      name: "Floyd–Warshall: every pair at once",
      clues: "\"distance between every pair\", \"the city with the fewest neighbours within a distance\", \"evaluate division\", a small graph (up to a few hundred nodes) with many questions",
      how: "d[i][j] starts as the direct edge (0 on the diagonal, ∞ with no edge). Then allow each node k in turn as a stop in the middle: going i → k → j may beat the best so far. Once every k has been allowed, d holds every shortest path. k must be the outer loop.",
      solves: "The shortest distance between every pair of nodes in an undirected weighted graph (−1 when there's no path).",
      cost: "O(n³) time · O(n²) space",
      code: {
        pseudo: `function allPairs(n, edges)  // undirected [u, v, w]
    d ← n × n table, all ∞
    for i ← 0 to n - 1
        d[i][i] ← 0
    for each [u, v, w] in edges
        d[u][v] ← min(d[u][v], w)
        d[v][u] ← min(d[v][u], w)
    for k ← 0 to n - 1     // k may be a middle stop
        for i ← 0 to n - 1
            for j ← 0 to n - 1
                if d[i][k] + d[k][j] < d[i][j]
                    d[i][j] ← d[i][k] + d[k][j]
    return d   // ∞ (shown as -1): no path`,
        py: `def all_pairs(n, edges):              # undirected [u, v, w]
    INF = float("inf")
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in edges:
        d[u][v] = min(d[u][v], w)
        d[v][u] = min(d[v][u], w)
    for k in range(n):                # k may be a middle stop
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return [[-1 if x == INF else x for x in row] for row in d]`,
        java: `int[][] allPairs(int n, int[][] edges) {         // undirected [u, v, w]
    final int INF = 1_000_000_000;               // INF + INF still fits an int
    int[][] d = new int[n][n];
    for (int i = 0; i < n; i++) { Arrays.fill(d[i], INF); d[i][i] = 0; }
    for (int[] e : edges) {
        d[e[0]][e[1]] = Math.min(d[e[0]][e[1]], e[2]);
        d[e[1]][e[0]] = Math.min(d[e[1]][e[0]], e[2]);
    }
    for (int k = 0; k < n; k++)                  // k may be a middle stop
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
    for (int[] row : d)
        for (int j = 0; j < n; j++) if (row[j] >= INF) row[j] = -1;
    return d;
}`,
        cpp: `vector<vector<int>> allPairs(int n, const vector<vector<int>>& edges) {
    const int INF = 1'000'000'000;               // INF + INF still fits an int
    vector<vector<int>> d(n, vector<int>(n, INF));
    for (int i = 0; i < n; i++) d[i][i] = 0;
    for (auto& e : edges) {                      // undirected [u, v, w]
        d[e[0]][e[1]] = min(d[e[0]][e[1]], e[2]);
        d[e[1]][e[0]] = min(d[e[1]][e[0]], e[2]);
    }
    for (int k = 0; k < n; k++)                  // k may be a middle stop
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
    for (auto& row : d)
        for (int& x : row) if (x >= INF) x = -1;
    return d;
}`,
        js: `function allPairs(n, edges) {                  // undirected [u, v, w]
  const d = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [u, v, w] of edges) {
    d[u][v] = Math.min(d[u][v], w);
    d[v][u] = Math.min(d[v][u], w);
  }
  for (let k = 0; k < n; k++)                    // k may be a middle stop
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
  return d.map((row) => row.map((x) => (x === Infinity ? -1 : x)));
}`,
      },
      problems: ["1334-find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance", "0399-evaluate-division"],
    },
    {
      id: "mst",
      name: "Minimum spanning tree (Prim)",
      clues: "\"connect all points/cities at minimum cost\", \"minimum spanning tree\", \"cheapest network\", \"every pair can be linked at some cost\"",
      how: "Grow one tree from any node. Each round, add the outside node with the cheapest link into the tree, then let it lower every other outside node's cheapest link. With a list of edges instead of all pairs, Kruskal is the usual choice: sort the edges and keep each one whose ends union-find says aren't joined yet.",
      solves: "Min Cost to Connect All Points: the least total Manhattan distance of links that join every point.",
      cost: "O(n²) time · O(n) space (best when every pair is an edge; Kruskal is O(E log E))",
      code: {
        pseudo: `function minCostConnect(points)
    best ← array of n, all ∞  // cheapest link in
    inTree ← array of n, all false
    best[0] ← 0
    total ← 0
    repeat n times
        u ← the node not in the tree with
            the smallest best[u]
        inTree[u] ← true
        total += best[u]
        for v ← 0 to n - 1
            if not inTree[v]
                // Manhattan distance
                d ← |x[u] - x[v]| + |y[u] - y[v]|
                best[v] ← min(best[v], d)
    return total`,
        py: `def min_cost_connect(points):
    n = len(points)
    best = [float("inf")] * n         # cheapest link into the tree
    in_tree = [False] * n
    best[0] = 0
    total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]), key=lambda i: best[i])
        in_tree[u] = True
        total += best[u]
        for v in range(n):
            if not in_tree[v]:
                d = (abs(points[u][0] - points[v][0])
                     + abs(points[u][1] - points[v][1]))
                best[v] = min(best[v], d)
    return total`,
        java: `int minCostConnect(int[][] points) {
    int n = points.length, total = 0;
    int[] best = new int[n];                     // cheapest link into the tree
    Arrays.fill(best, Integer.MAX_VALUE);
    boolean[] inTree = new boolean[n];
    best[0] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++)
            if (!inTree[i] && (u == -1 || best[i] < best[u])) u = i;
        inTree[u] = true;
        total += best[u];
        for (int v = 0; v < n; v++)
            if (!inTree[v]) {
                int d = Math.abs(points[u][0] - points[v][0])
                      + Math.abs(points[u][1] - points[v][1]);
                best[v] = Math.min(best[v], d);
            }
    }
    return total;
}`,
        cpp: `int minCostConnect(const vector<vector<int>>& points) {
    int n = points.size(), total = 0;
    vector<int> best(n, INT_MAX);                // cheapest link into the tree
    vector<bool> inTree(n, false);
    best[0] = 0;
    for (int round = 0; round < n; round++) {
        int u = -1;
        for (int i = 0; i < n; i++)
            if (!inTree[i] && (u == -1 || best[i] < best[u])) u = i;
        inTree[u] = true;
        total += best[u];
        for (int v = 0; v < n; v++)
            if (!inTree[v]) {
                int d = abs(points[u][0] - points[v][0])
                      + abs(points[u][1] - points[v][1]);
                best[v] = min(best[v], d);
            }
    }
    return total;
}`,
        js: `function minCostConnect(points) {
  const n = points.length;
  const best = new Array(n).fill(Infinity);     // cheapest link into the tree
  const inTree = new Array(n).fill(false);
  best[0] = 0;
  let total = 0;
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let i = 0; i < n; i++)
      if (!inTree[i] && (u === -1 || best[i] < best[u])) u = i;
    inTree[u] = true;
    total += best[u];
    for (let v = 0; v < n; v++)
      if (!inTree[v]) {
        const d = Math.abs(points[u][0] - points[v][0])
                + Math.abs(points[u][1] - points[v][1]);
        best[v] = Math.min(best[v], d);
      }
  }
  return total;
}`,
      },
      problems: ["1584-min-cost-to-connect-all-points"],
    },
    {
      id: "bridges",
      name: "Bridges (low-link DFS)",
      clues: "\"critical connections\", \"bridges\", \"which single cable failing splits the network\", \"articulation points\"",
      how: "DFS numbers the nodes in the order it reaches them. low[u] is the earliest number u's part of the search tree can get back to, using one edge other than the one it came in on. If a child's part can't get back to u or earlier (low[v] > order[u]), the edge u–v is its only link: removing it splits the graph.",
      solves: "Every critical connection (bridge) of a connected undirected graph: an edge whose removal leaves some nodes unable to reach the others.",
      cost: "O(V + E) time · O(V + E) space",
      code: {
        pseudo: `function criticalConnections(n, connections)
    adj ← n empty lists
    for each [u, v] in connections
        adj[u].push(v), adj[v].push(u)
    order ← array of n, all -1  // when reached
    low ← array of n, all 0  // earliest reachable
    time ← 0, bridges ← []
    function dfs(u, parent)
        order[u] ← time, low[u] ← time
        time += 1
        for each v in adj[u]
            if v = parent
                continue
            if order[v] = -1
                dfs(v, u)
                low[u] ← min(low[u], low[v])
                if low[v] > order[u]  // no way back
                    bridges.push([u, v])
            else
                low[u] ← min(low[u], order[v])
    dfs(0, -1)
    return bridges`,
        py: `def critical_connections(n, connections):
    adj = [[] for _ in range(n)]
    for u, v in connections:
        adj[u].append(v)
        adj[v].append(u)
    order = [-1] * n                  # when each node was reached
    low = [0] * n                     # earliest order reachable
    bridges, clock = [], 0
    def dfs(u, parent):
        nonlocal clock
        order[u] = low[u] = clock
        clock += 1
        for v in adj[u]:
            if v == parent:
                continue
            if order[v] == -1:
                dfs(v, u)
                low[u] = min(low[u], low[v])
                if low[v] > order[u]:  # v's part has no way back
                    bridges.append([u, v])
            else:
                low[u] = min(low[u], order[v])
    dfs(0, -1)
    return bridges`,
        java: `List<List<Integer>> criticalConnections(int n, int[][] connections) {
    List<List<Integer>> adj = new ArrayList<>();
    for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
    for (int[] c : connections) { adj.get(c[0]).add(c[1]); adj.get(c[1]).add(c[0]); }
    int[] order = new int[n], low = new int[n];  // when reached, earliest reachable
    Arrays.fill(order, -1);
    List<List<Integer>> bridges = new ArrayList<>();
    dfs(0, -1, adj, order, low, new int[] { 0 }, bridges);
    return bridges;
}

void dfs(int u, int parent, List<List<Integer>> adj, int[] order, int[] low,
         int[] clock, List<List<Integer>> bridges) {
    order[u] = low[u] = clock[0]++;
    for (int v : adj.get(u)) {
        if (v == parent) continue;
        if (order[v] == -1) {
            dfs(v, u, adj, order, low, clock, bridges);
            low[u] = Math.min(low[u], low[v]);
            if (low[v] > order[u]) bridges.add(List.of(u, v));  // no way back
        } else {
            low[u] = Math.min(low[u], order[v]);
        }
    }
}`,
        cpp: `void dfs(int u, int parent, const vector<vector<int>>& adj, vector<int>& order,
         vector<int>& low, int& clock, vector<vector<int>>& bridges) {
    order[u] = low[u] = clock++;
    for (int v : adj[u]) {
        if (v == parent) continue;
        if (order[v] == -1) {
            dfs(v, u, adj, order, low, clock, bridges);
            low[u] = min(low[u], low[v]);
            if (low[v] > order[u]) bridges.push_back({u, v});  // no way back
        } else {
            low[u] = min(low[u], order[v]);
        }
    }
}

vector<vector<int>> criticalConnections(int n, const vector<vector<int>>& connections) {
    vector<vector<int>> adj(n), bridges;
    for (auto& c : connections) { adj[c[0]].push_back(c[1]); adj[c[1]].push_back(c[0]); }
    vector<int> order(n, -1), low(n, 0);         // when reached, earliest reachable
    int clock = 0;
    dfs(0, -1, adj, order, low, clock, bridges);
    return bridges;
}`,
        js: `function criticalConnections(n, connections) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of connections) { adj[u].push(v); adj[v].push(u); }
  const order = new Array(n).fill(-1);           // when each node was reached
  const low = new Array(n).fill(0);              // earliest order reachable
  const bridges = [];
  let clock = 0;
  const dfs = (u, parent) => {
    order[u] = low[u] = clock++;
    for (const v of adj[u]) {
      if (v === parent) continue;
      if (order[v] === -1) {
        dfs(v, u);
        low[u] = Math.min(low[u], low[v]);
        if (low[v] > order[u]) bridges.push([u, v]);  // no way back
      } else {
        low[u] = Math.min(low[u], order[v]);
      }
    }
  };
  dfs(0, -1);
  return bridges;
}`,
      },
      problems: ["1192-critical-connections-in-a-network"],
    },
  ],
  notFor: [
    "Shortest paths with negative edge weights: Dijkstra can settle a node too early. Use Bellman-Ford (above) instead.",
    "Floyd–Warshall on big graphs: O(n³) is too slow past a few hundred nodes. Run Dijkstra from each source you need instead.",
    "DFS for shortest paths: it finds a path, not the shortest. Use BFS when every edge costs the same.",
    "Very large grids with recursive DFS: deep recursion can overflow the call stack (Python's default limit is 1000). Use BFS or an explicit stack.",
  ],
  mistakes: [
    "Marking a node visited when it's popped instead of when it's pushed, so it's queued many times.",
    "Undirected graphs: adding each edge in one direction only.",
    "Grid bounds: reading grid[r][c] before checking r and c are inside the grid.",
    "Dijkstra: forgetting to skip out-of-date heap entries, which redoes work (and breaks some variants).",
    "Topological sort: returning the order without checking it has all n nodes, which misses a cycle.",
    "Multi-source BFS: starting a separate BFS from each source, which is O(sources × grid) instead of one pass.",
    "BFS over states: marking places as visited instead of whole states, so a path that reaches a cell in a better situation is thrown away.",
    "Bellman-Ford with a stop limit: updating cost in place during a round, which lets one round use two edges.",
    "Floyd–Warshall: putting the k loop inside the i and j loops; k must be outermost.",
    "Bipartite check: starting only from node 0 when the graph is in several pieces.",
  ],
};
