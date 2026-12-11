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
    { term: "Relaxation", meaning: "Dijkstra's step: if going through u gives v a shorter distance than it has, update v." },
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
  ],
  notFor: [
    "Shortest paths with negative edge weights: Dijkstra can settle a node too early. Use Bellman-Ford instead.",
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
  ],
};
