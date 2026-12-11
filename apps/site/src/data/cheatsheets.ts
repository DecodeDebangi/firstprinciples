/**
 * Pattern cheat sheets: one page per topic at /cheatsheet/<topic slug>/ (pages/cheatsheet/[topic].astro).
 * Problems are folder ids in content/dsa; the page fails to build if one is missing.
 * Templates come in pseudocode (the default) and four languages; every version solves the same small problem so
 * they can be run and compared. Pseudocode lines stay within 52 characters.
 */

export const LANGS = [
  { id: "pseudo", name: "Pseudocode" },
  { id: "py", name: "Python" },
  { id: "java", name: "Java" },
  { id: "cpp", name: "C++" },
  { id: "js", name: "JavaScript" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];

export interface SubPattern {
  id: string;
  name: string;
  /** Words in a problem statement that point here. */
  clues: string;
  /** How the window moves and when the answer is recorded, in one or two sentences. */
  how: string;
  /** What the template below solves, so readers know what to swap. */
  solves: string;
  cost: string;
  code: Record<Lang, string>;
  /** Problem folder ids, easiest first. */
  problems: string[];
}

export interface PatternSheet {
  /** Roadmap topic name; its guide in topicGuides.ts supplies the idea and the clues. */
  topic: string;
  /** One easy, one medium and one hard problem to start with (folder ids). */
  start: { easy: string; medium: string; hard: string };
  terms: { term: string; meaning: string }[];
  patterns: SubPattern[];
  /** When the pattern fails and what to use instead. */
  notFor: string[];
  mistakes: string[];
}

const slidingWindow: PatternSheet = {
  topic: "Sliding window",
  start: {
    easy: "0643-maximum-average-subarray-i",
    medium: "0003-longest-substring-without-repeating-characters",
    hard: "0076-minimum-window-substring",
  },
  terms: [
    { term: "Window", meaning: "A contiguous stretch a[left..right] of an array or string. Its length is right − left + 1." },
    { term: "Fixed-size window", meaning: "The length is always k. Each step adds one item on the right and drops one on the left." },
    { term: "Variable-size window", meaning: "The length changes: it grows on the right and shrinks on the left to keep a rule true." },
    { term: "Window state", meaning: "What you keep up to date as items enter and leave, instead of recomputing it: a running sum, a map of counts, the number of distinct items." },
    { term: "Valid / broken", meaning: "Whether the window obeys the problem's rule, such as \"no letter twice\" or \"sum ≥ target\"." },
    { term: "Grow", meaning: "Move right one step and add that item to the window state." },
    { term: "Shrink", meaning: "Remove a[left] from the window state and move left one step." },
    { term: "Monotonic rule", meaning: "Widening the window can only push the rule one way (a bigger sum, more distinct letters). The pattern needs this; it's why negative numbers break sum windows." },
    { term: "Windows ending at right", meaning: "If a[left..right] is valid and so is every shorter window ending at right, there are right − left + 1 of them. Counting problems add this up." },
    { term: "At most k → exactly k", meaning: "Exactly k = (at most k) − (at most k − 1). \"At most\" windows are easy to count, \"exactly\" ones aren't." },
    { term: "Monotonic deque", meaning: "A double-ended queue of indexes whose values only fall from front to back. Its front is the window's largest value." },
  ],
  patterns: [
    {
      id: "fixed",
      name: "Fixed-size window",
      clues: "\"subarray of length k\", \"every k consecutive\", \"window of size k\", an anagram or permutation of a given word",
      how: "Add the new item on the right; once the window is longer than k, drop the item that fell off the left. Record the answer whenever the window holds exactly k items.",
      solves: "The largest sum of any k consecutive numbers.",
      cost: "O(n) time · O(1) extra space (O(k) or O(alphabet) with a count map)",
      code: {
        pseudo: `function bestFixedWindow(a, k)
    sum ← 0, best ← -∞
    for right ← 0 to n - 1
        sum += a[right]          // grow
        if right ≥ k
            sum -= a[right - k]  // drop the oldest
        if right ≥ k - 1         // window is full
            best ← max(best, sum)
    return best`,
        py: `def best_fixed_window(a, k):
    total, best = 0, float("-inf")
    for right, x in enumerate(a):
        total += x                  # grow
        if right >= k:
            total -= a[right - k]   # drop the oldest
        if right >= k - 1:          # window is full
            best = max(best, total)
    return best`,
        java: `int bestFixedWindow(int[] a, int k) {
    int sum = 0, best = Integer.MIN_VALUE;
    for (int right = 0; right < a.length; right++) {
        sum += a[right];                  // grow
        if (right >= k) sum -= a[right - k];  // drop the oldest
        if (right >= k - 1) best = Math.max(best, sum);
    }
    return best;
}`,
        cpp: `int bestFixedWindow(const vector<int>& a, int k) {
    int sum = 0, best = INT_MIN;
    for (int right = 0; right < (int)a.size(); right++) {
        sum += a[right];                  // grow
        if (right >= k) sum -= a[right - k];  // drop the oldest
        if (right >= k - 1) best = max(best, sum);
    }
    return best;
}`,
        js: `function bestFixedWindow(a, k) {
  let sum = 0, best = -Infinity;
  for (let right = 0; right < a.length; right++) {
    sum += a[right];                      // grow
    if (right >= k) sum -= a[right - k];  // drop the oldest
    if (right >= k - 1) best = Math.max(best, sum);
  }
  return best;
}`,
      },
      problems: [
        "0643-maximum-average-subarray-i",
        "1343-number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold",
        "0567-permutation-in-string",
      ],
    },
    {
      id: "longest",
      name: "Longest valid window",
      clues: "\"longest substring/subarray such that…\", \"at most k distinct\", \"at most k changes\", \"no repeating\"",
      how: "Grow every step. While the window is broken, shrink it. After the loop it's valid again: record its length.",
      solves: "The longest stretch of a string with no letter twice.",
      cost: "O(n) time: left and right each move at most n times · O(alphabet) space",
      code: {
        pseudo: `function longestValid(s)
    count ← empty map, left ← 0, best ← 0
    for right ← 0 to n - 1
        count[s[right]] += 1          // grow
        while count[s[right]] > 1     // broken
            count[s[left]] -= 1       // shrink
            left += 1
        best ← max(best, right - left + 1)
    return best`,
        py: `from collections import defaultdict

def longest_valid(s):
    count = defaultdict(int)
    left = best = 0
    for right, ch in enumerate(s):
        count[ch] += 1               # grow
        while count[ch] > 1:         # broken
            count[s[left]] -= 1      # shrink
            left += 1
        best = max(best, right - left + 1)
    return best`,
        java: `int longestValid(String s) {
    Map<Character, Integer> count = new HashMap<>();
    int left = 0, best = 0;
    for (int right = 0; right < s.length(); right++) {
        char ch = s.charAt(right);
        count.merge(ch, 1, Integer::sum);       // grow
        while (count.get(ch) > 1) {             // broken
            count.merge(s.charAt(left), -1, Integer::sum);
            left++;                             // shrink
        }
        best = Math.max(best, right - left + 1);
    }
    return best;
}`,
        cpp: `int longestValid(const string& s) {
    unordered_map<char, int> count;
    int left = 0, best = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        count[s[right]]++;                  // grow
        while (count[s[right]] > 1) {       // broken
            count[s[left]]--;               // shrink
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}`,
        js: `function longestValid(s) {
  const count = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    count.set(ch, (count.get(ch) ?? 0) + 1);  // grow
    while (count.get(ch) > 1) {               // broken
      count.set(s[left], count.get(s[left]) - 1);
      left++;                                 // shrink
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
      },
      problems: [
        "0003-longest-substring-without-repeating-characters",
        "1004-max-consecutive-ones-iii",
        "0424-longest-repeating-character-replacement",
      ],
    },
    {
      id: "shortest",
      name: "Shortest valid window",
      clues: "\"smallest/minimum length subarray such that…\", \"shortest substring containing…\"",
      how: "Grow every step. While the window is still valid, record its length, then shrink to try a shorter one. Record inside the loop, before each removal.",
      solves: "The shortest stretch of positive numbers adding up to at least target (0 if none).",
      cost: "O(n) time · O(1) extra space (O(alphabet) with a count map)",
      code: {
        pseudo: `function shortestValid(a, target)
    sum ← 0, left ← 0, best ← ∞
    for right ← 0 to n - 1
        sum += a[right]               // grow
        while sum ≥ target            // still valid
            best ← min(best, right - left + 1)
            sum -= a[left]            // shrink
            left += 1
    if best = ∞
        return 0
    return best`,
        py: `def shortest_valid(a, target):
    total, left, best = 0, 0, float("inf")
    for right, x in enumerate(a):
        total += x                   # grow
        while total >= target:       # still valid
            best = min(best, right - left + 1)
            total -= a[left]         # shrink
            left += 1
    return 0 if best == float("inf") else best`,
        java: `int shortestValid(int[] a, int target) {
    int sum = 0, left = 0, best = Integer.MAX_VALUE;
    for (int right = 0; right < a.length; right++) {
        sum += a[right];                      // grow
        while (sum >= target) {               // still valid
            best = Math.min(best, right - left + 1);
            sum -= a[left++];                 // shrink
        }
    }
    return best == Integer.MAX_VALUE ? 0 : best;
}`,
        cpp: `int shortestValid(const vector<int>& a, int target) {
    int sum = 0, left = 0, best = INT_MAX;
    for (int right = 0; right < (int)a.size(); right++) {
        sum += a[right];                      // grow
        while (sum >= target) {               // still valid
            best = min(best, right - left + 1);
            sum -= a[left++];                 // shrink
        }
    }
    return best == INT_MAX ? 0 : best;
}`,
        js: `function shortestValid(a, target) {
  let sum = 0, left = 0, best = Infinity;
  for (let right = 0; right < a.length; right++) {
    sum += a[right];                      // grow
    while (sum >= target) {               // still valid
      best = Math.min(best, right - left + 1);
      sum -= a[left++];                   // shrink
    }
  }
  return best === Infinity ? 0 : best;
}`,
      },
      problems: [
        "0209-minimum-size-subarray-sum",
        "0076-minimum-window-substring",
      ],
    },
    {
      id: "count",
      name: "Counting windows",
      clues: "\"number of subarrays/substrings such that…\", \"exactly k\", \"count the subarrays with at most…\"",
      how: "Run the longest-window loop, but after it add right − left + 1: every valid window that ends at right. For \"exactly k\", count \"at most k\" and subtract \"at most k − 1\".",
      solves: "How many subarrays have exactly k different numbers.",
      cost: "O(n) time (two passes) · O(k) space",
      code: {
        pseudo: `function exactlyK(a, k)
    return atMost(a, k) - atMost(a, k - 1)

function atMost(a, k)
    count ← empty map, left ← 0, total ← 0
    for right ← 0 to n - 1
        count[a[right]] += 1          // grow
        while size(count) > k         // broken
            count[a[left]] -= 1       // shrink
            if count[a[left]] = 0
                remove a[left] from count
            left += 1
        total += right - left + 1     // ends here
    return total`,
        py: `from collections import defaultdict

def exactly_k(a, k):
    return at_most(a, k) - at_most(a, k - 1)

def at_most(a, k):
    count = defaultdict(int)
    left = total = 0
    for right, x in enumerate(a):
        count[x] += 1                # grow
        while len(count) > k:        # broken
            count[a[left]] -= 1      # shrink
            if count[a[left]] == 0:
                del count[a[left]]
            left += 1
        total += right - left + 1    # windows ending here
    return total`,
        java: `int exactlyK(int[] a, int k) {
    return atMost(a, k) - atMost(a, k - 1);
}

int atMost(int[] a, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    int left = 0, total = 0;
    for (int right = 0; right < a.length; right++) {
        count.merge(a[right], 1, Integer::sum);     // grow
        while (count.size() > k) {                  // broken
            if (count.merge(a[left], -1, Integer::sum) == 0)
                count.remove(a[left]);
            left++;                                 // shrink
        }
        total += right - left + 1;     // windows ending here
    }
    return total;
}`,
        cpp: `int atMost(const vector<int>& a, int k) {
    unordered_map<int, int> count;
    int left = 0, total = 0;
    for (int right = 0; right < (int)a.size(); right++) {
        count[a[right]]++;                     // grow
        while ((int)count.size() > k) {        // broken
            if (--count[a[left]] == 0) count.erase(a[left]);
            left++;                            // shrink
        }
        total += right - left + 1;     // windows ending here
    }
    return total;
}

int exactlyK(const vector<int>& a, int k) {
    return atMost(a, k) - atMost(a, k - 1);
}`,
        js: `function exactlyK(a, k) {
  return atMost(a, k) - atMost(a, k - 1);
}

function atMost(a, k) {
  const count = new Map();
  let left = 0, total = 0;
  for (let right = 0; right < a.length; right++) {
    count.set(a[right], (count.get(a[right]) ?? 0) + 1);  // grow
    while (count.size > k) {                              // broken
      const c = count.get(a[left]) - 1;                   // shrink
      if (c === 0) count.delete(a[left]);
      else count.set(a[left], c);
      left++;
    }
    total += right - left + 1;     // windows ending here
  }
  return total;
}`,
      },
      problems: [
        "1248-count-number-of-nice-subarrays",
        "1358-number-of-substrings-containing-all-three-characters",
        "0992-subarrays-with-k-different-integers",
      ],
    },
    {
      id: "deque",
      name: "Window maximum (monotonic deque)",
      clues: "\"the largest/smallest value in every window of size k\", a window rule about its max or min",
      how: "Keep indexes in a deque with falling values. A new item first removes every smaller item from the back (they can never be the max again); the front leaves once it falls out of the window. The front is the max.",
      solves: "The largest value in every window of k consecutive numbers.",
      cost: "O(n) time: each index is added and removed once · O(k) space",
      code: {
        pseudo: `function windowMax(a, k)
    dq ← empty deque  // positions, falling values
    out ← []
    for right ← 0 to n - 1
        while dq ≠ empty and a[dq.back] ≤ a[right]
            remove dq.back      // never a max again
        add right to the back of dq
        if dq.front ≤ right - k
            remove dq.front     // left the window
        if right ≥ k - 1
            out.push(a[dq.front])
    return out`,
        py: `from collections import deque

def window_max(a, k):
    dq, out = deque(), []   # positions, falling values
    for right, x in enumerate(a):
        while dq and a[dq[-1]] <= x:
            dq.pop()                 # never a max again
        dq.append(right)
        if dq[0] <= right - k:
            dq.popleft()             # left the window
        if right >= k - 1:
            out.append(a[dq[0]])
    return out`,
        java: `int[] windowMax(int[] a, int k) {
    Deque<Integer> dq = new ArrayDeque<>();  // positions
    int[] out = new int[a.length - k + 1];
    for (int right = 0; right < a.length; right++) {
        while (!dq.isEmpty() && a[dq.peekLast()] <= a[right])
            dq.pollLast();                   // never a max again
        dq.offerLast(right);
        if (dq.peekFirst() <= right - k)
            dq.pollFirst();                  // left the window
        if (right >= k - 1) out[right - k + 1] = a[dq.peekFirst()];
    }
    return out;
}`,
        cpp: `vector<int> windowMax(const vector<int>& a, int k) {
    deque<int> dq;                      // positions
    vector<int> out;
    for (int right = 0; right < (int)a.size(); right++) {
        while (!dq.empty() && a[dq.back()] <= a[right])
            dq.pop_back();              // never a max again
        dq.push_back(right);
        if (dq.front() <= right - k)
            dq.pop_front();             // left the window
        if (right >= k - 1) out.push_back(a[dq.front()]);
    }
    return out;
}`,
        js: `function windowMax(a, k) {
  // positions, falling values; head marks the front
  const dq = [], out = [];
  let head = 0;
  for (let right = 0; right < a.length; right++) {
    while (dq.length > head && a[dq.at(-1)] <= a[right])
      dq.pop();                       // never a max again
    dq.push(right);
    if (dq[head] <= right - k) head++;  // left the window
    if (right >= k - 1) out.push(a[dq[head]]);
  }
  return out;
}`,
      },
      problems: ["0239-sliding-window-maximum"],
    },
  ],
  notFor: [
    "Sums with negative numbers: adding an item can make the sum smaller, so you can't tell when to shrink. Use prefix sums and a hash map instead.",
    "Items that don't have to be next to each other (a subsequence or any subset): a window only covers contiguous stretches.",
    "Rules that aren't monotonic, where a broken window can become valid again by growing: the shrink step would throw away answers.",
  ],
  mistakes: [
    "Length off by one: a window from left to right holds right − left + 1 items.",
    "Fixed window: recording an answer before the window has filled up to k items.",
    "Shrinking with if instead of while: one removal may not be enough to make the window valid.",
    "Shortest window: recording after the shrink loop instead of inside it, which misses the shortest valid length.",
    "Counting distinct items: forgetting to delete a key when its count drops to 0, so the map's size stays too big.",
    "Updating the answer from stale state: change the window state first, then read it.",
  ],
};

export const sheets: Record<string, PatternSheet> = {
  "sliding-window": slidingWindow,
};
