import type { PatternSheet } from "./types";

export const greedyAndIntervals: PatternSheet = {
  topic: "Greedy & intervals",
  start: {
    easy: "0455-assign-cookies",
    medium: "0056-merge-intervals",
    hard: "0135-candy",
  },
  terms: [
    { term: "Greedy choice", meaning: "Taking the choice that looks best right now and never undoing it. It's only correct when you can argue no better plan is lost by it." },
    { term: "Exchange argument", meaning: "The usual proof: take any best answer, swap in the greedy choice, and show it's no worse. Then the greedy answer is a best answer too." },
    { term: "Interval", meaning: "A [start, end] pair: a meeting, a booking, a range of numbers." },
    { term: "Overlap", meaning: "Two intervals overlap when one starts before the other ends. Whether touching ends (end = start) count depends on the problem: read it carefully." },
    { term: "Sort by start / sort by end", meaning: "Sort by start to merge or sweep intervals in order; sort by end to keep as many non-overlapping ones as possible." },
    { term: "Reach", meaning: "In jump problems, the farthest index you can get to so far. Tracking it replaces trying every jump." },
    { term: "Running best (Kadane)", meaning: "The best stretch ending here is either this item alone or this item added to the best stretch ending one step earlier." },
    { term: "Two passes", meaning: "When each item has a rule about its left and its right neighbour, fix all the left rules in one pass and the right rules in a second." },
  ],
  patterns: [
    {
      id: "match",
      name: "Sort, then match smallest first",
      clues: "\"assign\", \"each person gets at most one\", \"maximise the number satisfied\", \"pair up\", two lists to match",
      how: "Sort both sides. Walk the resources from smallest up and give each to the least demanding person it can satisfy. Spending the smallest thing that works keeps bigger ones for harder cases.",
      solves: "Assign Cookies: the most children satisfied, if child i needs a cookie of size ≥ greed[i] and each gets at most one.",
      cost: "O(n log n + m log m) time for the sorts · O(1) extra space",
      code: {
        pseudo: `function contentChildren(greed, cookies)
    sort greed, sort cookies
    child ← 0, m ← length(greed)
    for each c in cookies   // smallest first
        if child < m and c ≥ greed[child]
            child += 1      // c satisfies them
    return child`,
        py: `def content_children(greed, cookies):
    greed, cookies = sorted(greed), sorted(cookies)
    child = 0
    for c in cookies:                 # smallest first
        if child < len(greed) and c >= greed[child]:
            child += 1                # c satisfies them
    return child`,
        java: `int contentChildren(int[] greed, int[] cookies) {
    int[] g = greed.clone(), s = cookies.clone();
    Arrays.sort(g);
    Arrays.sort(s);
    int child = 0;
    for (int c : s)                         // smallest first
        if (child < g.length && c >= g[child]) child++;   // c satisfies them
    return child;
}`,
        cpp: `int contentChildren(vector<int> greed, vector<int> cookies) {
    sort(greed.begin(), greed.end());
    sort(cookies.begin(), cookies.end());
    int child = 0;
    for (int c : cookies)                   // smallest first
        if (child < (int)greed.size() && c >= greed[child]) child++;
    return child;
}`,
        js: `function contentChildren(greed, cookies) {
  const g = [...greed].sort((a, b) => a - b);
  const s = [...cookies].sort((a, b) => a - b);
  let child = 0;
  for (const c of s)                      // smallest first
    if (child < g.length && c >= g[child]) child++;   // c satisfies them
  return child;
}`,
      },
      problems: ["0455-assign-cookies", "0561-array-partition", "1481-least-number-of-unique-integers-after-k-removals"],
    },
    {
      id: "merge",
      name: "Merge overlapping intervals",
      clues: "\"merge\", \"combine overlapping\", \"insert an interval\", \"total time covered\", \"free days\"",
      how: "Sort by start. Each interval either overlaps the last merged one (its start ≤ that end), so stretch that end, or starts a new merged interval.",
      solves: "Merge every overlapping interval (touching ones, like [1, 2] and [2, 3], merge too).",
      cost: "O(n log n) time · O(n) for the output",
      code: {
        pseudo: `function mergeIntervals(intervals)
    sort intervals by start
    out ← []
    for each [s, e] in intervals
        if out not empty and s ≤ out.last()[1]
            out.last()[1] ← max(out.last()[1], e)
        else
            out.push([s, e])   // a new interval
    return out`,
        py: `def merge_intervals(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:       # overlaps the last one
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])            # a new interval
    return out`,
        java: `int[][] mergeIntervals(int[][] intervals) {
    int[][] a = intervals.clone();
    Arrays.sort(a, (x, y) -> Integer.compare(x[0], y[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] iv : a) {
        if (!out.isEmpty() && iv[0] <= out.get(out.size() - 1)[1]) {   // overlaps
            int[] last = out.get(out.size() - 1);
            last[1] = Math.max(last[1], iv[1]);
        } else out.add(new int[] { iv[0], iv[1] });   // a new interval
    }
    return out.toArray(new int[0][]);
}`,
        cpp: `vector<vector<int>> mergeIntervals(vector<vector<int>> intervals) {
    sort(intervals.begin(), intervals.end());
    vector<vector<int>> out;
    for (auto& iv : intervals) {
        if (!out.empty() && iv[0] <= out.back()[1])   // overlaps the last one
            out.back()[1] = max(out.back()[1], iv[1]);
        else
            out.push_back(iv);                        // a new interval
    }
    return out;
}`,
        js: `function mergeIntervals(intervals) {
  const a = [...intervals].sort((x, y) => x[0] - y[0]);
  const out = [];
  for (const [s, e] of a) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);   // overlaps
    else out.push([s, e]);                                       // a new one
  }
  return out;
}`,
      },
      problems: ["0056-merge-intervals", "0057-insert-interval", "3169-count-days-without-meetings"],
    },
    {
      id: "earliest-end",
      name: "Keep the one that ends first",
      clues: "\"remove the fewest so none overlap\", \"the most meetings you can attend\", \"fewest arrows to burst every balloon\"",
      how: "Sort by end. Walk through and keep an interval whenever it starts at or after the end of the last one you kept. Ending earliest leaves the most room for everything after it.",
      solves: "The fewest intervals to remove so the rest don't overlap (touching ends are fine).",
      cost: "O(n log n) time · O(1) extra space",
      code: {
        pseudo: `function minRemovals(intervals)
    sort intervals by end
    kept ← 0, lastEnd ← -∞
    for each [s, e] in intervals
        if s ≥ lastEnd   // fits after the last one
            kept += 1
            lastEnd ← e
    return length(intervals) - kept`,
        py: `def min_removals(intervals):
    kept, last_end = 0, float("-inf")
    for s, e in sorted(intervals, key=lambda iv: iv[1]):   # by end
        if s >= last_end:             # fits after the last kept
            kept += 1
            last_end = e
    return len(intervals) - kept`,
        java: `int minRemovals(int[][] intervals) {
    int[][] a = intervals.clone();
    Arrays.sort(a, (x, y) -> Integer.compare(x[1], y[1]));   // by end
    int kept = 0;
    long lastEnd = Long.MIN_VALUE;
    for (int[] iv : a)
        if (iv[0] >= lastEnd) {             // fits after the last kept
            kept++;
            lastEnd = iv[1];
        }
    return a.length - kept;
}`,
        cpp: `int minRemovals(vector<vector<int>> intervals) {
    sort(intervals.begin(), intervals.end(),
         [](auto& x, auto& y) { return x[1] < y[1]; });   // by end
    int kept = 0;
    long long lastEnd = LLONG_MIN;
    for (auto& iv : intervals)
        if (iv[0] >= lastEnd) {             // fits after the last kept
            kept++;
            lastEnd = iv[1];
        }
    return intervals.size() - kept;
}`,
        js: `function minRemovals(intervals) {
  const a = [...intervals].sort((x, y) => x[1] - y[1]);   // by end
  let kept = 0, lastEnd = -Infinity;
  for (const [s, e] of a)
    if (s >= lastEnd) {                   // fits after the last kept
      kept++;
      lastEnd = e;
    }
  return a.length - kept;
}`,
      },
      problems: ["0435-non-overlapping-intervals", "1288-remove-covered-intervals"],
    },
    {
      id: "reach",
      name: "Farthest reach",
      clues: "\"can you reach the end\", \"fewest jumps\", \"each value is the most you can jump\"",
      how: "Track the farthest index reachable so far. For the fewest jumps, treat each jump as a level: when you reach the end of what the current jump covers, take another jump, out to the farthest reach seen. (To ask \"can I reach the end?\", check that i never passes the reach.)",
      solves: "Jump Game II: the fewest jumps from index 0 to the last index (the end is always reachable).",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function minJumps(nums)   // the end is reachable
    jumps ← 0, end ← 0, far ← 0
    for i ← 0 to n - 2
        far ← max(far, i + nums[i])
        if i = end   // this jump's range is used up
            jumps += 1
            end ← far
    return jumps`,
        py: `def min_jumps(nums):                  # the end is reachable
    jumps = end = far = 0
    for i in range(len(nums) - 1):
        far = max(far, i + nums[i])
        if i == end:                  # this jump's range is used up
            jumps += 1
            end = far
    return jumps`,
        java: `int minJumps(int[] nums) {                  // the end is reachable
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i < nums.length - 1; i++) {
        far = Math.max(far, i + nums[i]);
        if (i == end) {                     // this jump's range is used up
            jumps++;
            end = far;
        }
    }
    return jumps;
}`,
        cpp: `int minJumps(const vector<int>& nums) {     // the end is reachable
    int jumps = 0, end = 0, far = 0;
    for (int i = 0; i + 1 < (int)nums.size(); i++) {
        far = max(far, i + nums[i]);
        if (i == end) {                     // this jump's range is used up
            jumps++;
            end = far;
        }
    }
    return jumps;
}`,
        js: `function minJumps(nums) {                 // the end is reachable
  let jumps = 0, end = 0, far = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    far = Math.max(far, i + nums[i]);
    if (i === end) {                      // this jump's range is used up
      jumps++;
      end = far;
    }
  }
  return jumps;
}`,
      },
      problems: ["0055-jump-game", "0045-jump-game-ii"],
    },
    {
      id: "kadane",
      name: "Best running total (Kadane)",
      clues: "\"maximum subarray sum\", \"best contiguous stretch\", \"where to start so the total never drops below 0\"",
      how: "Keep the best total of a stretch ending at the current item. Either extend the previous stretch or start again here, whichever is bigger: a negative running total only drags the future down.",
      solves: "The largest total of any non-empty contiguous stretch.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function maxSubarray(nums)
    best ← nums[0], cur ← 0
    for each x in nums
        cur ← max(x, cur + x)   // extend or restart
        best ← max(best, cur)
    return best`,
        py: `def max_subarray(nums):
    best, cur = nums[0], 0
    for x in nums:
        cur = max(x, cur + x)         # extend or restart
        best = max(best, cur)
    return best`,
        java: `int maxSubarray(int[] nums) {
    int best = nums[0], cur = 0;
    for (int x : nums) {
        cur = Math.max(x, cur + x);         // extend or restart
        best = Math.max(best, cur);
    }
    return best;
}`,
        cpp: `int maxSubarray(const vector<int>& nums) {
    int best = nums[0], cur = 0;
    for (int x : nums) {
        cur = max(x, cur + x);              // extend or restart
        best = max(best, cur);
    }
    return best;
}`,
        js: `function maxSubarray(nums) {
  let best = nums[0], cur = 0;
  for (const x of nums) {
    cur = Math.max(x, cur + x);           // extend or restart
    best = Math.max(best, cur);
  }
  return best;
}`,
      },
      problems: ["0053-maximum-subarray", "0134-gas-station"],
    },
    {
      id: "two-pass",
      name: "Two passes (left rule, then right rule)",
      clues: "\"more than its neighbours\", \"each child with a higher rating gets more\", a rule about both sides of every item",
      how: "Start everyone at the minimum. Sweep left to right fixing \"more than my left neighbour\", then right to left fixing \"more than my right neighbour\" while keeping what the first pass gave (take the max).",
      solves: "Candy: the fewest candies if everyone gets at least 1 and a higher rating than a neighbour means more candies than that neighbour.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function candy(ratings)
    give ← array of n, all 1
    for i ← 1 to n - 1          // left neighbours
        if ratings[i] > ratings[i - 1]
            give[i] ← give[i - 1] + 1
    for i ← n - 2 down to 0     // right neighbours
        if ratings[i] > ratings[i + 1]
            give[i] ← max(give[i], give[i + 1] + 1)
    return sum(give)`,
        py: `def candy(ratings):
    n = len(ratings)
    give = [1] * n
    for i in range(1, n):                 # left neighbours
        if ratings[i] > ratings[i - 1]:
            give[i] = give[i - 1] + 1
    for i in range(n - 2, -1, -1):        # right neighbours
        if ratings[i] > ratings[i + 1]:
            give[i] = max(give[i], give[i + 1] + 1)
    return sum(give)`,
        java: `int candy(int[] ratings) {
    int n = ratings.length;
    int[] give = new int[n];
    Arrays.fill(give, 1);
    for (int i = 1; i < n; i++)             // left neighbours
        if (ratings[i] > ratings[i - 1]) give[i] = give[i - 1] + 1;
    for (int i = n - 2; i >= 0; i--)        // right neighbours
        if (ratings[i] > ratings[i + 1]) give[i] = Math.max(give[i], give[i + 1] + 1);
    return Arrays.stream(give).sum();
}`,
        cpp: `int candy(const vector<int>& ratings) {
    int n = ratings.size();
    vector<int> give(n, 1);
    for (int i = 1; i < n; i++)             // left neighbours
        if (ratings[i] > ratings[i - 1]) give[i] = give[i - 1] + 1;
    for (int i = n - 2; i >= 0; i--)        // right neighbours
        if (ratings[i] > ratings[i + 1]) give[i] = max(give[i], give[i + 1] + 1);
    return accumulate(give.begin(), give.end(), 0);
}`,
        js: `function candy(ratings) {
  const n = ratings.length;
  const give = new Array(n).fill(1);
  for (let i = 1; i < n; i++)             // left neighbours
    if (ratings[i] > ratings[i - 1]) give[i] = give[i - 1] + 1;
  for (let i = n - 2; i >= 0; i--)        // right neighbours
    if (ratings[i] > ratings[i + 1]) give[i] = Math.max(give[i], give[i + 1] + 1);
  return give.reduce((a, b) => a + b, 0);
}`,
      },
      problems: ["0135-candy"],
    },
  ],
  notFor: [
    "Problems where an early choice can block a better later one, like the 0/1 knapsack or coin change with odd coins: greedy gives wrong answers there. Use dynamic programming.",
    "When you can't explain why the greedy choice is safe: test it against a brute force on small inputs before trusting it.",
    "Interval questions about many overlapping layers at once (like the most bookings at any time): a sweep over start and end points, or a heap of end times, fits better.",
  ],
  mistakes: [
    "Sorting intervals by the wrong end: merging wants start order; keeping the most non-overlapping wants end order.",
    "Treating touching intervals ([1, 2] and [2, 3]) the wrong way: check whether the problem counts them as overlapping.",
    "Kadane: starting best at 0, which gives the wrong answer when every number is negative.",
    "Jump Game II: looping to the last index instead of the one before it, which adds an extra jump.",
    "Trusting a greedy rule because it works on the examples: check it on small cases with a brute force.",
  ],
};
