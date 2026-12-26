import type { PatternSheet } from "./types";

const USES_HEAP = "JavaScript has no built-in heap: these use the MinHeap class from template 1 (pass a comparison to make it a max-heap).";

export const heaps: PatternSheet = {
  topic: "Heaps",
  start: {
    easy: "1046-last-stone-weight",
    medium: "0347-top-k-frequent-elements",
    hard: "0295-find-median-from-data-stream",
  },
  terms: [
    { term: "Heap (priority queue)", meaning: "A structure that always hands you its smallest (min-heap) or largest (max-heap) item. Adding or removing costs O(log n); looking at the top costs O(1)." },
    { term: "Top", meaning: "The item the heap would give next: the smallest in a min-heap, the largest in a max-heap." },
    { term: "Heapify", meaning: "Turning a whole array into a heap at once, in O(n): faster than pushing items one by one." },
    { term: "Which way round", meaning: "Python's heapq and Java's PriorityQueue are min-heaps; C++'s priority_queue is a max-heap. Flip with negated values, a reversed comparator or greater<>." },
    { term: "Size-k heap", meaning: "A heap you trim back to k items after every push. It holds the k best seen so far in O(k) memory." },
    { term: "Two heaps", meaning: "A max-heap for the smaller half and a min-heap for the larger half. Their tops sit on either side of the median." },
    { term: "K-way merge", meaning: "Merging k sorted lists by keeping only each list's current front in a heap: the smallest front is the next output." },
    { term: "Lazy deletion", meaning: "Heaps can't remove an item from the middle, so you note it as removed and throw it away when it reaches the top." },
  ],
  patterns: [
    {
      id: "top-k",
      name: "Top k with a size-k heap",
      clues: "\"kth largest/smallest\", \"k most frequent\", \"k closest\", k much smaller than n",
      how: "For the k largest, keep a min-heap of at most k items: push each item, and pop the smallest whenever there are more than k. The heap's top is then the kth largest. (Use a max-heap for the k smallest.)",
      solves: "The kth largest number (1 ≤ k ≤ n).",
      note: "The JavaScript version starts with a small MinHeap class; the later templates reuse it.",
      cost: "O(n log k) time · O(k) space",
      code: {
        pseudo: `function kthLargest(nums, k)
    heap ← empty min-heap
    for each x in nums
        heap.push(x)
        if size(heap) > k
            heap.popMin()   // drop the smallest
    return heap.top()  // smallest of the k largest`,
        py: `import heapq

def kth_largest(nums, k):
    heap = []                        # min-heap
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)      # drop the smallest
    return heap[0]                   # smallest of the k largest`,
        java: `int kthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap
    for (int x : nums) {
        heap.offer(x);
        if (heap.size() > k) heap.poll();   // drop the smallest
    }
    return heap.peek();                     // smallest of the k largest
}`,
        cpp: `int kthLargest(const vector<int>& nums, int k) {
    priority_queue<int, vector<int>, greater<int>> heap;  // min-heap
    for (int x : nums) {
        heap.push(x);
        if ((int)heap.size() > k) heap.pop();  // drop the smallest
    }
    return heap.top();                  // smallest of the k largest
}`,
        js: `class MinHeap {                 // less(a, b): should a come out first?
  constructor(less = (a, b) => a < b) { this.a = []; this.less = less; }
  get size() { return this.a.length; }
  peek() { return this.a[0]; }
  push(x) {
    const a = this.a;
    a.push(x);
    for (let i = a.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (!this.less(a[i], a[p])) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m])) m = l;
        if (r < a.length && this.less(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

function kthLargest(nums, k) {
  const heap = new MinHeap();
  for (const x of nums) {
    heap.push(x);
    if (heap.size > k) heap.pop();         // drop the smallest
  }
  return heap.peek();                      // smallest of the k largest
}`,
      },
      problems: ["0703-kth-largest-element-in-a-stream", "0215-kth-largest-element-in-an-array", "0973-k-closest-points-to-origin", "0347-top-k-frequent-elements"],
    },
    {
      id: "best-first",
      name: "Always take the best (simulation)",
      clues: "\"repeatedly take the largest/smallest\", \"k operations\", \"each turn pick the…\", the order of picks matters",
      how: "Put everything in a heap. Each turn pop the best item, do the step, and push back anything it produces. The heap keeps finding the next best in O(log n) instead of rescanning.",
      solves: "Last Stone Weight: smash the two heaviest stones until at most one is left; return its weight (0 if none).",
      note: USES_HEAP,
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function lastStone(stones)
    heap ← max-heap of stones
    while size(heap) > 1
        a ← heap.popMax(), b ← heap.popMax()
        if a ≠ b
            heap.push(a - b)  // leftover goes back
    if heap is empty
        return 0
    return heap.top()`,
        py: `import heapq

def last_stone(stones):
    heap = [-s for s in stones]      # heapq is a min-heap: negate for max
    heapq.heapify(heap)
    while len(heap) > 1:
        a, b = -heapq.heappop(heap), -heapq.heappop(heap)
        if a != b:
            heapq.heappush(heap, -(a - b))   # the leftover goes back
    return -heap[0] if heap else 0`,
        java: `int lastStone(int[] stones) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
    for (int s : stones) heap.offer(s);
    while (heap.size() > 1) {
        int a = heap.poll(), b = heap.poll();
        if (a != b) heap.offer(a - b);      // the leftover goes back
    }
    return heap.isEmpty() ? 0 : heap.peek();
}`,
        cpp: `int lastStone(const vector<int>& stones) {
    priority_queue<int> heap(stones.begin(), stones.end());  // max-heap
    while (heap.size() > 1) {
        int a = heap.top(); heap.pop();
        int b = heap.top(); heap.pop();
        if (a != b) heap.push(a - b);       // the leftover goes back
    }
    return heap.empty() ? 0 : heap.top();
}`,
        js: `function lastStone(stones) {
  const heap = new MinHeap((a, b) => a > b);   // max-heap
  for (const s of stones) heap.push(s);
  while (heap.size > 1) {
    const a = heap.pop(), b = heap.pop();
    if (a !== b) heap.push(a - b);           // the leftover goes back
  }
  return heap.size ? heap.peek() : 0;
}`,
      },
      problems: ["1046-last-stone-weight", "1962-remove-stones-to-minimize-the-total", "2530-maximal-score-after-applying-k-operations", "0621-task-scheduler"],
    },
    {
      id: "unlock",
      name: "Unlock as you go, take the best (sorted list + heap)",
      clues: "\"IPO\", \"at most k projects\", \"fewest refuelling stops\", \"use ladders for the biggest climbs\", options that become available as you go, where you always want the best one available",
      how: "Sort the options by when they become available (the capital they need, the distance where they sit). As your budget or position grows, move every option that has just become available into a heap, then take the best. Options you can't reach yet wait in the sorted list, so each one enters the heap once.",
      solves: "IPO: start with capital w and do at most k projects; project i needs capital[i] to start and adds profits[i]. The most capital you can end with.",
      note: USES_HEAP,
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function maxCapital(k, w, profits, capital)
    projects ← (capital, profit) pairs,
               sorted by capital
    heap ← empty max-heap   // affordable profits
    i ← 0
    repeat k times
        while i < n and projects[i].capital ≤ w
            heap.push(projects[i].profit) // new
            i += 1
        if heap is empty
            break            // nothing affordable
        w += heap.popMax()
    return w`,
        py: `import heapq

def max_capital(k, w, profits, capital):
    projects = sorted(zip(capital, profits))
    heap, i = [], 0                   # affordable profits, negated (max-heap)
    for _ in range(k):
        while i < len(projects) and projects[i][0] <= w:
            heapq.heappush(heap, -projects[i][1])   # just unlocked
            i += 1
        if not heap:
            break                     # nothing affordable
        w -= heapq.heappop(heap)
    return w`,
        java: `int maxCapital(int k, int w, int[] profits, int[] capital) {
    int n = profits.length;
    Integer[] idx = new Integer[n];
    for (int i = 0; i < n; i++) idx[i] = i;
    Arrays.sort(idx, (a, b) -> Integer.compare(capital[a], capital[b]));
    PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
    int i = 0;                                   // heap: affordable profits
    for (int round = 0; round < k; round++) {
        while (i < n && capital[idx[i]] <= w) heap.offer(profits[idx[i++]]);  // unlocked
        if (heap.isEmpty()) break;               // nothing affordable
        w += heap.poll();
    }
    return w;
}`,
        cpp: `int maxCapital(int k, int w, const vector<int>& profits, const vector<int>& capital) {
    vector<pair<int, int>> projects;             // (capital, profit)
    for (size_t i = 0; i < profits.size(); i++) projects.push_back({capital[i], profits[i]});
    sort(projects.begin(), projects.end());
    priority_queue<int> heap;                    // affordable profits, max first
    size_t i = 0;
    for (int round = 0; round < k; round++) {
        while (i < projects.size() && projects[i].first <= w)
            heap.push(projects[i++].second);     // just unlocked
        if (heap.empty()) break;                 // nothing affordable
        w += heap.top(); heap.pop();
    }
    return w;
}`,
        js: `function maxCapital(k, w, profits, capital) {
  const projects = capital.map((c, i) => [c, profits[i]]).sort((x, y) => x[0] - y[0]);
  const heap = new MinHeap((a, b) => a > b);     // affordable profits, max first
  let i = 0;
  for (let round = 0; round < k; round++) {
    while (i < projects.length && projects[i][0] <= w) heap.push(projects[i++][1]);
    if (!heap.size) break;                       // nothing affordable
    w += heap.pop();
  }
  return w;
}`,
      },
      problems: ["0502-ipo", "1642-furthest-building-you-can-reach", "0871-minimum-number-of-refueling-stops"],
    },
    {
      id: "two-heaps",
      name: "Two heaps (running median)",
      clues: "\"median of a stream\", \"median of every window\", splitting values into a smaller and a larger half",
      how: "low is a max-heap of the smaller half and high a min-heap of the larger half. Each new value goes into low, low's largest moves to high, and if high grows bigger it hands its smallest back. Then low has the same size or one more, and the median comes from the tops.",
      solves: "The median after each number arrives.",
      note: USES_HEAP,
      cost: "O(log n) per number · O(n) space",
      code: {
        pseudo: `function runningMedians(nums)
    low ← empty max-heap    // smaller half
    high ← empty min-heap   // larger half
    out ← []
    for each x in nums
        low.push(x)
        high.push(low.popMax())  // keep low ≤ high
        if size(high) > size(low)
            low.push(high.popMin())
        if size(low) > size(high)
            out.push(low.top())
        else
            out.push((low.top() + high.top()) / 2)
    return out`,
        py: `import heapq

def running_medians(nums):
    low, high = [], []    # low: max-heap (negated), high: min-heap
    out = []
    for x in nums:
        heapq.heappush(low, -x)
        heapq.heappush(high, -heapq.heappop(low))   # keep low <= high
        if len(high) > len(low):
            heapq.heappush(low, -heapq.heappop(high))
        if len(low) > len(high):
            out.append(float(-low[0]))
        else:
            out.append((-low[0] + high[0]) / 2)
    return out`,
        java: `List<Double> runningMedians(int[] nums) {
    PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());
    PriorityQueue<Integer> high = new PriorityQueue<>();
    List<Double> out = new ArrayList<>();
    for (int x : nums) {
        low.offer(x);
        high.offer(low.poll());             // keep low <= high
        if (high.size() > low.size()) low.offer(high.poll());
        if (low.size() > high.size()) out.add((double) low.peek());
        else out.add(((double) low.peek() + high.peek()) / 2);
    }
    return out;
}`,
        cpp: `vector<double> runningMedians(const vector<int>& nums) {
    priority_queue<int> low;                                // max-heap
    priority_queue<int, vector<int>, greater<int>> high;    // min-heap
    vector<double> out;
    for (int x : nums) {
        low.push(x);
        high.push(low.top()); low.pop();    // keep low <= high
        if (high.size() > low.size()) { low.push(high.top()); high.pop(); }
        if (low.size() > high.size()) out.push_back(low.top());
        else out.push_back(((double)low.top() + high.top()) / 2);
    }
    return out;
}`,
        js: `function runningMedians(nums) {
  const low = new MinHeap((a, b) => a > b);   // max-heap: smaller half
  const high = new MinHeap();                 // min-heap: larger half
  const out = [];
  for (const x of nums) {
    low.push(x);
    high.push(low.pop());                     // keep low <= high
    if (high.size > low.size) low.push(high.pop());
    if (low.size > high.size) out.push(low.peek());
    else out.push((low.peek() + high.peek()) / 2);
  }
  return out;
}`,
      },
      problems: ["0295-find-median-from-data-stream", "0480-sliding-window-median"],
    },
    {
      id: "k-way",
      name: "K-way merge",
      clues: "\"k sorted lists\", \"sorted rows of a matrix\", \"smallest pairs from two sorted arrays\", \"smallest range covering k lists\"",
      how: "Push the front of each list into a min-heap, tagged with where it came from. Pop the smallest, output it, and push the next item from the same list. The heap never holds more than k items.",
      solves: "Merge k sorted arrays into one sorted array.",
      note: USES_HEAP,
      cost: "O(N log k) time for N items in total · O(k) heap",
      code: {
        pseudo: `function mergeK(lists)
    heap ← empty min-heap  // (value, list, index)
    for each index i, value l in lists
        if l is not empty
            heap.push((l[0], i, 0))
    out ← []
    while heap not empty
        (v, i, j) ← heap.popMin()
        out.push(v)
        if j + 1 < length(lists[i])  // next in i
            heap.push((lists[i][j + 1], i, j + 1))
    return out`,
        py: `import heapq

def merge_k(lists):
    heap = [(l[0], i, 0) for i, l in enumerate(lists) if l]  # (value, list, index)
    heapq.heapify(heap)
    out = []
    while heap:
        v, i, j = heapq.heappop(heap)
        out.append(v)
        if j + 1 < len(lists[i]):          # next in list i
            heapq.heappush(heap, (lists[i][j + 1], i, j + 1))
    return out`,
        java: `List<Integer> mergeK(int[][] lists) {
    // entries are {value, list, index}
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(x[0], y[0]));
    for (int i = 0; i < lists.length; i++)
        if (lists[i].length > 0) heap.offer(new int[] { lists[i][0], i, 0 });
    List<Integer> out = new ArrayList<>();
    while (!heap.isEmpty()) {
        int[] top = heap.poll();
        int i = top[1], j = top[2];
        out.add(top[0]);
        if (j + 1 < lists[i].length)                // next in list i
            heap.offer(new int[] { lists[i][j + 1], i, j + 1 });
    }
    return out;
}`,
        cpp: `vector<int> mergeK(const vector<vector<int>>& lists) {
    using Entry = tuple<int, int, int>;             // value, list, index
    priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
    for (int i = 0; i < (int)lists.size(); i++)
        if (!lists[i].empty()) heap.push({lists[i][0], i, 0});
    vector<int> out;
    while (!heap.empty()) {
        auto [v, i, j] = heap.top(); heap.pop();
        out.push_back(v);
        if (j + 1 < (int)lists[i].size())          // next in list i
            heap.push({lists[i][j + 1], i, j + 1});
    }
    return out;
}`,
        js: `function mergeK(lists) {
  const heap = new MinHeap((x, y) => x[0] < y[0]);  // [value, list, index]
  lists.forEach((l, i) => { if (l.length) heap.push([l[0], i, 0]); });
  const out = [];
  while (heap.size) {
    const [v, i, j] = heap.pop();
    out.push(v);
    if (j + 1 < lists[i].length)                     // next in list i
      heap.push([lists[i][j + 1], i, j + 1]);
  }
  return out;
}`,
      },
      problems: ["0023-merge-k-sorted-lists", "0378-kth-smallest-element-in-a-sorted-matrix", "0373-find-k-pairs-with-smallest-sums", "0632-smallest-range-covering-elements-from-k-lists"],
    },
    {
      id: "schedule",
      name: "Sort by start, heap of end times",
      clues: "\"meeting rooms\", \"how many at the same time\", \"free chairs/servers\", tasks with start and end times",
      how: "Sort by start time. Keep a min-heap of the end times of everything still running. Before starting the next item, free whatever has ended (the top's end ≤ this start). The heap's size is how many run at once.",
      solves: "The fewest rooms needed so no two meetings in a room overlap (a meeting ending at t frees its room for one starting at t).",
      note: USES_HEAP,
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function minRooms(meetings)  // [start, end)
    sort meetings by start
    ends ← empty min-heap  // end times in use
    for each [s, e] in meetings
        if ends not empty and ends.top() ≤ s
            ends.popMin()      // that room is free
        ends.push(e)
    return size(ends)`,
        py: `import heapq

def min_rooms(meetings):              # [start, end)
    ends = []                         # end times of rooms in use
    for s, e in sorted(meetings):
        if ends and ends[0] <= s:
            heapq.heappop(ends)       # that room is free
        heapq.heappush(ends, e)
    return len(ends)`,
        java: `int minRooms(int[][] meetings) {                 // [start, end)
    int[][] m = meetings.clone();
    Arrays.sort(m, (x, y) -> Integer.compare(x[0], y[0]));
    PriorityQueue<Integer> ends = new PriorityQueue<>();  // rooms in use
    for (int[] mt : m) {
        if (!ends.isEmpty() && ends.peek() <= mt[0])
            ends.poll();                         // that room is free
        ends.offer(mt[1]);
    }
    return ends.size();
}`,
        cpp: `int minRooms(vector<vector<int>> meetings) {      // [start, end)
    sort(meetings.begin(), meetings.end());
    priority_queue<int, vector<int>, greater<int>> ends;  // rooms in use
    for (auto& m : meetings) {
        if (!ends.empty() && ends.top() <= m[0])
            ends.pop();                          // that room is free
        ends.push(m[1]);
    }
    return ends.size();
}`,
        js: `function minRooms(meetings) {                    // [start, end)
  const m = [...meetings].sort((x, y) => x[0] - y[0]);
  const ends = new MinHeap();                    // end times in use
  for (const [s, e] of m) {
    if (ends.size && ends.peek() <= s)
      ends.pop();                                // that room is free
    ends.push(e);
  }
  return ends.size;
}`,
      },
      problems: ["1942-the-number-of-the-smallest-unoccupied-chair", "1094-car-pooling", "1834-single-threaded-cpu", "2402-meeting-rooms-iii"],
    },
    {
      id: "lazy",
      name: "Lazy deletion (drop stale tops)",
      clues: "\"sliding window median\", \"remove an item from the heap\", \"a price that can be corrected later\", items that stop counting while they're still inside the heap",
      how: "A heap can't remove an item from the middle. Leave stale items in, and check the top whenever you need it: if it has expired (its index left the window, it was replaced), pop it then and look again. Stale items deeper down do no harm until they reach the top.",
      solves: "The largest value in every window of k consecutive numbers, using a heap.",
      note: USES_HEAP + " For this exact problem the monotonic deque on the sliding window sheet is O(n); lazy deletion is what lets heaps handle removals in general, as in the two-heap window median (480).",
      cost: "O(n log n) time · O(n) space (stale items can pile up)",
      code: {
        pseudo: `function windowMaxHeap(a, k)
    heap ← empty max-heap   // (value, index)
    out ← []
    for i ← 0 to n - 1
        heap.push((a[i], i))
        while heap.top().index ≤ i - k
            heap.popMax()  // stale: out of window
        if i ≥ k - 1
            out.push(heap.top().value)
    return out`,
        py: `import heapq

def window_max_heap(a, k):
    heap, out = [], []                # (-value, index): a max-heap
    for i, x in enumerate(a):
        heapq.heappush(heap, (-x, i))
        while heap[0][1] <= i - k:    # stale: it left the window
            heapq.heappop(heap)
        if i >= k - 1:
            out.append(-heap[0][0])
    return out`,
        java: `int[] windowMaxHeap(int[] a, int k) {
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> Integer.compare(y[0], x[0]));
    int[] out = new int[a.length - k + 1];       // heap: {value, index}, max first
    for (int i = 0; i < a.length; i++) {
        heap.offer(new int[] { a[i], i });
        while (heap.peek()[1] <= i - k) heap.poll();   // stale: it left the window
        if (i >= k - 1) out[i - k + 1] = heap.peek()[0];
    }
    return out;
}`,
        cpp: `vector<int> windowMaxHeap(const vector<int>& a, int k) {
    priority_queue<pair<int, int>> heap;         // (value, index), max first
    vector<int> out;
    for (int i = 0; i < (int)a.size(); i++) {
        heap.push({a[i], i});
        while (heap.top().second <= i - k) heap.pop();  // stale: it left the window
        if (i >= k - 1) out.push_back(heap.top().first);
    }
    return out;
}`,
        js: `function windowMaxHeap(a, k) {
  const heap = new MinHeap((x, y) => x[0] > y[0]);  // [value, index], max first
  const out = [];
  for (let i = 0; i < a.length; i++) {
    heap.push([a[i], i]);
    while (heap.peek()[1] <= i - k) heap.pop();  // stale: it left the window
    if (i >= k - 1) out.push(heap.peek()[0]);
  }
  return out;
}`,
      },
      problems: ["0239-sliding-window-maximum", "0480-sliding-window-median"],
    },
  ],
  notFor: [
    "Finding or removing an arbitrary item: a heap only knows its top, so that's O(n). Use a sorted set, or lazy deletion (above) when the item only needs to stop counting.",
    "Needing everything in order once: just sort, O(n log n), with less code.",
    "Only the single largest or smallest: one pass with a variable is O(n) and O(1) space.",
  ],
  mistakes: [
    "Top-k largest with a max-heap of everything: it works but costs O(n log n) and O(n) space. A min-heap trimmed to k is O(n log k).",
    "Forgetting which way your language's heap points: Python and Java give the smallest first, C++ the largest.",
    "Java comparators written as (a, b) -> a - b can overflow for big values; use Integer.compare(a, b).",
    "Python tuples in a heap compare element by element: add a tie-breaking number before anything that can't be compared.",
    "Reading the top of an empty heap: check its size first.",
    "Unlock as you go: pushing every option into the heap at the start, including ones you can't afford yet.",
    "Lazy deletion: checking the top for staleness with if instead of while, so a second stale item underneath is used as the answer.",
  ],
};
