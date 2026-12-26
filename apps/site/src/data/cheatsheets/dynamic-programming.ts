import type { PatternSheet } from "./types";

export const dynamicProgramming: PatternSheet = {
  topic: "Dynamic programming",
  start: {
    easy: "0070-climbing-stairs",
    medium: "0322-coin-change",
    hard: "0115-distinct-subsequences",
  },
  terms: [
    { term: "Dynamic programming (DP)", meaning: "Solve a problem from the answers to smaller versions of itself, working out each smaller answer once and saving it." },
    { term: "State", meaning: "What a sub-question needs to be stated: \"the best up to house i\", \"the fewest coins for amount a\". dp[state] holds its answer." },
    { term: "Recurrence (transition)", meaning: "The rule that builds one state's answer from smaller states, e.g. dp[i] = max(dp[i − 1], dp[i − 2] + nums[i])." },
    { term: "Base case", meaning: "The smallest states, answered directly (dp[0] = 0). Every other state leads down to them." },
    { term: "Overlapping subproblems", meaning: "The same sub-question comes up again and again in plain recursion. That repeat is what DP removes." },
    { term: "Memoisation vs tabulation", meaning: "Top-down: recurse and cache each answer (memo). Bottom-up: fill a table from the base cases up. Same states, same cost." },
    { term: "Space trick", meaning: "If a row only needs the previous row (or the last two values), keep just those instead of the whole table." },
  ],
  patterns: [
    {
      id: "linear",
      name: "1D: each step from the last few",
      clues: "\"climbing stairs\", \"house robber\", \"decode ways\", \"min cost to reach the end\", the answer at i depends on i − 1 and i − 2",
      how: "Let dp[i] be the answer for the first i items. Decide what happens to item i (take it or skip it, one step or two) and combine the earlier answers that choice leaves. Only the last two values are needed, so keep two variables.",
      solves: "House robber: the most money from houses in a row without taking two neighbours.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function rob(nums)
    prev2 ← 0   // best up to two houses back
    prev1 ← 0   // best up to the last house
    for each x in nums
        cur ← max(prev1, prev2 + x)  // skip or take
        prev2 ← prev1
        prev1 ← cur
    return prev1`,
        py: `def rob(nums):
    prev2 = prev1 = 0                 # best two houses back, best so far
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)   # skip x or take it
    return prev1`,
        java: `int rob(int[] nums) {
    int prev2 = 0, prev1 = 0;                  // best two houses back, best so far
    for (int x : nums) {
        int cur = Math.max(prev1, prev2 + x);  // skip x or take it
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}`,
        cpp: `int rob(const vector<int>& nums) {
    int prev2 = 0, prev1 = 0;                  // best two houses back, best so far
    for (int x : nums) {
        int cur = max(prev1, prev2 + x);       // skip x or take it
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}`,
        js: `function rob(nums) {
  let prev2 = 0, prev1 = 0;                  // best two houses back, best so far
  for (const x of nums) {
    const cur = Math.max(prev1, prev2 + x);  // skip x or take it
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}`,
      },
      problems: ["0070-climbing-stairs", "0746-min-cost-climbing-stairs", "0198-house-robber", "0091-decode-ways"],
    },
    {
      id: "unbounded",
      name: "Unbounded choices (coin change)",
      clues: "\"fewest coins\", \"number of ways to make an amount\", \"perfect squares\", each item can be used any number of times",
      how: "Let dp[a] be the answer for amount a. Try every coin as the last one used: what's left is a − c, already solved. Fill amounts from small to large.",
      solves: "The fewest coins that add up to amount (−1 if it can't be made), with unlimited coins of each value.",
      note: "Counting ways instead? Loop over coins outside and amounts inside, and add instead of taking the min, so each combination is counted once.",
      cost: "O(amount × coins) time · O(amount) space",
      code: {
        pseudo: `function coinChange(coins, amount)
    dp ← array of amount + 1, all ∞
    dp[0] ← 0          // no coins for 0
    for a ← 1 to amount
        for each c in coins
            if c ≤ a and dp[a - c] + 1 < dp[a]
                dp[a] ← dp[a - c] + 1  // c last
    if dp[amount] = ∞
        return -1
    return dp[amount]`,
        py: `def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount         # no coins for amount 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1     # c is the last coin
    return -1 if dp[amount] == INF else dp[amount]`,
        java: `int coinChange(int[] coins, int amount) {
    int INF = amount + 1;                      // more than any real answer
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, INF);
    dp[0] = 0;                                 // no coins for amount 0
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;   // c is the last coin
    return dp[amount] == INF ? -1 : dp[amount];
}`,
        cpp: `int coinChange(const vector<int>& coins, int amount) {
    int INF = amount + 1;                      // more than any real answer
    vector<int> dp(amount + 1, INF);
    dp[0] = 0;                                 // no coins for amount 0
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;   // c is the last coin
    return dp[amount] == INF ? -1 : dp[amount];
}`,
        js: `function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;                                 // no coins for amount 0
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;   // c is the last coin
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
      },
      problems: ["0322-coin-change", "0518-coin-change-ii", "0279-perfect-squares", "0377-combination-sum-iv"],
    },
    {
      id: "knapsack",
      name: "0/1 knapsack (each item once)",
      clues: "\"partition into two equal sums\", \"pick a subset with sum / weight at most\", \"last stone weight II\", each item used at most once",
      how: "Let can[s] say whether some of the items seen so far add up to s. For each new item x, every reachable s also makes s + x reachable. Loop s downwards so x isn't counted twice in the same round.",
      solves: "Can the array be split into two groups with equal sums?",
      cost: "O(n × sum) time · O(sum) space",
      code: {
        pseudo: `function canPartition(nums)
    total ← sum of nums
    if total is odd
        return false
    half ← total / 2
    can ← array of half + 1, all false
    can[0] ← true       // the empty group
    for each x in nums
        for s ← half down to x  // down: x once
            if can[s - x]
                can[s] ← true
    return can[half]`,
        py: `def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False
    half = total // 2
    can = [True] + [False] * half     # the empty group sums to 0
    for x in nums:
        for s in range(half, x - 1, -1):   # downwards: x used once
            if can[s - x]:
                can[s] = True
    return can[half]`,
        java: `boolean canPartition(int[] nums) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % 2 != 0) return false;
    int half = total / 2;
    boolean[] can = new boolean[half + 1];
    can[0] = true;                             // the empty group sums to 0
    for (int x : nums)
        for (int s = half; s >= x; s--)        // downwards: x used once
            if (can[s - x]) can[s] = true;
    return can[half];
}`,
        cpp: `bool canPartition(const vector<int>& nums) {
    int total = accumulate(nums.begin(), nums.end(), 0);
    if (total % 2) return false;
    int half = total / 2;
    vector<bool> can(half + 1, false);
    can[0] = true;                             // the empty group sums to 0
    for (int x : nums)
        for (int s = half; s >= x; s--)        // downwards: x used once
            if (can[s - x]) can[s] = true;
    return can[half];
}`,
        js: `function canPartition(nums) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2) return false;
  const half = total / 2, can = new Array(half + 1).fill(false);
  can[0] = true;                             // the empty group sums to 0
  for (const x of nums)
    for (let s = half; s >= x; s--)          // downwards: x used once
      if (can[s - x]) can[s] = true;
  return can[half];
}`,
      },
      problems: ["0416-partition-equal-subset-sum", "1049-last-stone-weight-ii", "0474-ones-and-zeroes"],
    },
    {
      id: "grid",
      name: "Grid paths",
      clues: "\"move only right or down\", \"minimum path sum\", \"unique paths\", \"largest square of 1s\", a table where each cell needs its neighbours above and to the left",
      how: "dp[r][c] is the answer for reaching cell (r, c). It comes from the cell above or the one to the left, which are already filled when you go row by row. The first row and column have only one way in.",
      solves: "The smallest sum along a path from the top-left to the bottom-right, moving only right or down.",
      cost: "O(rows × cols) time · O(rows × cols) space (one row is enough)",
      code: {
        pseudo: `function minPathSum(grid)
    dp ← rows × cols table
    for r ← 0 to rows - 1
        for c ← 0 to cols - 1
            up ← dp[r - 1][c] if r > 0 else ∞
            left ← dp[r][c - 1] if c > 0 else ∞
            if r = 0 and c = 0
                up ← 0           // the start
            dp[r][c] ← grid[r][c] + min(up, left)
    return dp[rows - 1][cols - 1]`,
        py: `def min_path_sum(grid):
    rows, cols, INF = len(grid), len(grid[0]), float("inf")
    dp = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            up = dp[r - 1][c] if r > 0 else INF
            left = dp[r][c - 1] if c > 0 else INF
            if r == 0 and c == 0:
                up = 0                # the start
            dp[r][c] = grid[r][c] + min(up, left)
    return dp[-1][-1]`,
        java: `int minPathSum(int[][] grid) {
    int rows = grid.length, cols = grid[0].length, INF = Integer.MAX_VALUE;
    int[][] dp = new int[rows][cols];
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            int up = r > 0 ? dp[r - 1][c] : INF;
            int left = c > 0 ? dp[r][c - 1] : INF;
            if (r == 0 && c == 0) up = 0;      // the start
            dp[r][c] = grid[r][c] + Math.min(up, left);
        }
    return dp[rows - 1][cols - 1];
}`,
        cpp: `int minPathSum(const vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<vector<int>> dp(rows, vector<int>(cols));
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++) {
            int up = r > 0 ? dp[r - 1][c] : INT_MAX;
            int left = c > 0 ? dp[r][c - 1] : INT_MAX;
            if (r == 0 && c == 0) up = 0;      // the start
            dp[r][c] = grid[r][c] + min(up, left);
        }
    return dp[rows - 1][cols - 1];
}`,
        js: `function minPathSum(grid) {
  const rows = grid.length, cols = grid[0].length;
  const dp = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let up = r > 0 ? dp[r - 1][c] : Infinity;
      const left = c > 0 ? dp[r][c - 1] : Infinity;
      if (r === 0 && c === 0) up = 0;        // the start
      dp[r][c] = grid[r][c] + Math.min(up, left);
    }
  return dp[rows - 1][cols - 1];
}`,
      },
      problems: ["0062-unique-paths", "0064-minimum-path-sum", "0221-maximal-square", "0174-dungeon-game"],
    },
    {
      id: "two-strings",
      name: "Two strings (a table of prefixes)",
      clues: "\"edit distance\", \"longest common subsequence\", \"delete to make equal\", \"how many times does t appear as a subsequence of s\"",
      how: "dp[i][j] is the answer for the first i characters of a and the first j of b. If the last characters match, use dp[i − 1][j − 1]; otherwise try each move (delete, insert, replace) and take the best. Row 0 and column 0 compare with an empty string.",
      solves: "Edit distance: the fewest single-character inserts, deletes and replacements that turn a into b.",
      note: "m = length(a), n = length(b).",
      cost: "O(m × n) time · O(m × n) space (two rows are enough)",
      code: {
        pseudo: `function minDistance(a, b)
    dp ← (m + 1) × (n + 1) table
    for i ← 0 to m
        dp[i][0] ← i     // delete all i characters
    for j ← 0 to n
        dp[0][j] ← j     // insert all j characters
    for i ← 1 to m
        for j ← 1 to n
            if a[i - 1] = b[j - 1]
                dp[i][j] ← dp[i - 1][j - 1]  // same
            else
                del ← dp[i - 1][j]
                ins ← dp[i][j - 1]
                rep ← dp[i - 1][j - 1]
                dp[i][j] ← 1 + min(del, ins, rep)
    return dp[m][n]`,
        py: `def min_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i                  # delete all i characters
    for j in range(n + 1):
        dp[0][j] = j                  # insert all j characters
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:                     # delete, insert, replace
                dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    return dp[m][n]`,
        java: `int minDistance(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = i; // delete all i characters
    for (int j = 0; j <= n; j++) dp[0][j] = j; // insert all j characters
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            if (a.charAt(i - 1) == b.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1];
            else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1],             // replace
                                Math.min(dp[i - 1][j], dp[i][j - 1])); // delete, insert
    return dp[m][n];
}`,
        cpp: `int minDistance(const string& a, const string& b) {
    int m = a.size(), n = b.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1));
    for (int i = 0; i <= m; i++) dp[i][0] = i; // delete all i characters
    for (int j = 0; j <= n; j++) dp[0][j] = j; // insert all j characters
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
            else dp[i][j] = 1 + min({dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]});   // delete, insert, replace
    return dp[m][n];
}`,
        js: `function minDistance(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i; // delete all i characters
  for (let j = 0; j <= n; j++) dp[0][j] = j; // insert all j characters
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);   // delete, insert, replace
  return dp[m][n];
}`,
      },
      problems: ["0072-edit-distance", "1143-longest-common-subsequence", "0583-delete-operation-for-two-strings", "0115-distinct-subsequences"],
    },
    {
      id: "lis",
      name: "Longest increasing subsequence",
      clues: "\"longest increasing subsequence\", \"Russian doll envelopes\", \"longest chain\", items kept in order, each bigger than the last",
      how: "Keep tails, where tails[k] is the smallest value that can end a rising run of length k + 1. tails stays sorted, so binary search where x goes: past the end means a longer run; otherwise x becomes a lower end for that length.",
      solves: "The length of the longest strictly increasing subsequence.",
      note: "The simpler O(n²) DP: dp[i] = 1 + the largest dp[j] with j < i and nums[j] < nums[i]. Counting the longest ones (673) needs that version.",
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function lengthOfLIS(nums)
    tails ← empty list   // tails[k]: lowest end
                         // of a run of length k + 1
    for each x in nums
        // binary search; tails is sorted
        k ← first index with tails[k] ≥ x
        if k = length(tails)
            tails.push(x)      // the longest grows
        else
            tails[k] ← x       // a lower end
    return length(tails)`,
        py: `from bisect import bisect_left

def length_of_lis(nums):
    tails = []                        # tails[k]: lowest end of a run of length k + 1
    for x in nums:
        k = bisect_left(tails, x)     # first tails[k] >= x
        if k == len(tails):
            tails.append(x)           # the longest run grows
        else:
            tails[k] = x              # a lower end for that length
    return len(tails)`,
        java: `int lengthOfLIS(int[] nums) {
    int[] tails = new int[nums.length];        // tails[k]: lowest end of a run of length k + 1
    int len = 0;
    for (int x : nums) {
        int lo = 0, hi = len;                  // first tails[k] >= x
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;                         // a lower end, or a new length
        if (lo == len) len++;
    }
    return len;
}`,
        cpp: `int lengthOfLIS(const vector<int>& nums) {
    vector<int> tails;                         // tails[k]: lowest end of a run of length k + 1
    for (int x : nums) {
        auto it = lower_bound(tails.begin(), tails.end(), x);   // first >= x
        if (it == tails.end()) tails.push_back(x);   // the longest run grows
        else *it = x;                          // a lower end for that length
    }
    return tails.size();
}`,
        js: `function lengthOfLIS(nums) {
  const tails = [];                          // tails[k]: lowest end of a run of length k + 1
  for (const x of nums) {
    let lo = 0, hi = tails.length;           // first tails[k] >= x
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1; else hi = mid;
    }
    tails[lo] = x;                           // a lower end, or a new length
  }
  return tails.length;
}`,
      },
      problems: ["0300-longest-increasing-subsequence", "0354-russian-doll-envelopes", "0673-number-of-longest-increasing-subsequence"],
    },
    {
      id: "interval",
      name: "Interval DP (best for each range)",
      clues: "\"longest palindromic subsequence\", \"burst balloons\", \"triangulate a polygon\", \"strange printer\", the answer for s[i..j] comes from smaller ranges inside it",
      how: "dp[i][j] is the answer for the range i..j. Build it from shorter ranges: trim one end, or split at every k between i and j. Filling i from the end backwards (or by length) makes every shorter range ready first.",
      solves: "The length of the longest subsequence of s that reads the same backwards (s is not empty).",
      cost: "O(n²) time here, O(n³) when you try every split · O(n²) space",
      code: {
        pseudo: `function longestPalindromeSubseq(s)
    dp ← n × n table, all 0  // dp[i][j]: s[i..j]
    for i ← n - 1 down to 0
        dp[i][i] ← 1         // one letter
        for j ← i + 1 to n - 1
            if s[i] = s[j]   // keep both ends
                dp[i][j] ← dp[i + 1][j - 1] + 2
            else             // drop one end
                dp[i][j] ← max(dp[i + 1][j],
                               dp[i][j - 1])
    return dp[0][n - 1]`,
        py: `def longest_palindrome_subseq(s):
    n = len(s)
    dp = [[0] * n for _ in range(n)]  # dp[i][j]: answer for s[i..j]
    for i in range(n - 1, -1, -1):
        dp[i][i] = 1                  # one letter
        for j in range(i + 1, n):
            if s[i] == s[j]:          # keep both ends
                dp[i][j] = dp[i + 1][j - 1] + 2
            else:                     # drop one end
                dp[i][j] = max(dp[i + 1][j], dp[i][j - 1])
    return dp[0][n - 1]`,
        java: `int longestPalindromeSubseq(String s) {
    int n = s.length();
    int[][] dp = new int[n][n];                // dp[i][j]: answer for s[i..j]
    for (int i = n - 1; i >= 0; i--) {
        dp[i][i] = 1;                          // one letter
        for (int j = i + 1; j < n; j++)
            if (s.charAt(i) == s.charAt(j)) dp[i][j] = dp[i + 1][j - 1] + 2;   // keep both ends
            else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j - 1]);              // drop one end
    }
    return dp[0][n - 1];
}`,
        cpp: `int longestPalindromeSubseq(const string& s) {
    int n = s.size();
    vector<vector<int>> dp(n, vector<int>(n, 0));   // dp[i][j]: answer for s[i..j]
    for (int i = n - 1; i >= 0; i--) {
        dp[i][i] = 1;                          // one letter
        for (int j = i + 1; j < n; j++)
            if (s[i] == s[j]) dp[i][j] = dp[i + 1][j - 1] + 2;   // keep both ends
            else dp[i][j] = max(dp[i + 1][j], dp[i][j - 1]);    // drop one end
    }
    return dp[0][n - 1];
}`,
        js: `function longestPalindromeSubseq(s) {
  const n = s.length;
  const dp = Array.from({ length: n }, () => new Array(n).fill(0));   // dp[i][j]: s[i..j]
  for (let i = n - 1; i >= 0; i--) {
    dp[i][i] = 1;                            // one letter
    for (let j = i + 1; j < n; j++)
      dp[i][j] = s[i] === s[j]
        ? dp[i + 1][j - 1] + 2                // keep both ends
        : Math.max(dp[i + 1][j], dp[i][j - 1]);   // drop one end
  }
  return dp[0][n - 1];
}`,
      },
      problems: ["0516-longest-palindromic-subsequence", "1039-minimum-score-triangulation-of-polygon", "0312-burst-balloons", "0664-strange-printer"],
    },
    {
      id: "weighted",
      name: "Take it or skip it, then jump back (weighted intervals)",
      clues: "\"maximum profit in job scheduling\", \"attend events for the most value\", \"non-overlapping intervals with weights\", interval choices where greedy fails because each one is worth a different amount",
      how: "Sort by end time and let dp[i] be the best using only the first i jobs. Job i is either skipped (dp[i − 1]) or taken: then the only jobs allowed before it are those that end by its start, which form a prefix of the sorted list. Binary search finds where that prefix ends.",
      solves: "Maximum Profit in Job Scheduling: the most profit from jobs that don't overlap (a job may start exactly when another ends).",
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function jobScheduling(start, end, profit)
    jobs ← the jobs sorted by end time
    dp ← array of n + 1, all 0  // first i jobs
    for i ← 1 to n
        (s, e, p) ← jobs[i - 1]
        // binary search the sorted end times
        k ← how many jobs end at or before s
        dp[i] ← max(dp[i - 1],  // skip it
                    dp[k] + p)  // take it
    return dp[n]`,
        py: `from bisect import bisect_right

def job_scheduling(start, end, profit):
    jobs = sorted(zip(end, start, profit))
    ends = [e for e, _, _ in jobs]
    dp = [0] * (len(jobs) + 1)        # dp[i]: best from the first i jobs
    for i, (e, s, p) in enumerate(jobs, 1):
        k = bisect_right(ends, s, 0, i - 1)   # jobs that end by s
        dp[i] = max(dp[i - 1], dp[k] + p)     # skip it, or take it
    return dp[-1]`,
        java: `int jobScheduling(int[] start, int[] end, int[] profit) {
    int n = start.length;
    Integer[] idx = new Integer[n];
    for (int i = 0; i < n; i++) idx[i] = i;
    Arrays.sort(idx, (a, b) -> Integer.compare(end[a], end[b]));   // by end time
    int[] dp = new int[n + 1];                   // dp[i]: best from the first i jobs
    for (int i = 1; i <= n; i++) {
        int j = idx[i - 1];
        int lo = 0, hi = i - 1;                  // how many jobs end by start[j]
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (end[idx[mid]] > start[j]) hi = mid; else lo = mid + 1;
        }
        dp[i] = Math.max(dp[i - 1], dp[lo] + profit[j]);   // skip it, or take it
    }
    return dp[n];
}`,
        cpp: `int jobScheduling(const vector<int>& start, const vector<int>& end, const vector<int>& profit) {
    int n = start.size();
    vector<int> idx(n);
    iota(idx.begin(), idx.end(), 0);
    sort(idx.begin(), idx.end(), [&](int a, int b) { return end[a] < end[b]; });
    vector<int> ends(n);                         // end times, sorted
    for (int i = 0; i < n; i++) ends[i] = end[idx[i]];
    vector<int> dp(n + 1, 0);                    // dp[i]: best from the first i jobs
    for (int i = 1; i <= n; i++) {
        int j = idx[i - 1];                      // how many jobs end by start[j]:
        int k = upper_bound(ends.begin(), ends.begin() + i - 1, start[j]) - ends.begin();
        dp[i] = max(dp[i - 1], dp[k] + profit[j]);   // skip it, or take it
    }
    return dp[n];
}`,
        js: `function jobScheduling(start, end, profit) {
  const jobs = start.map((s, i) => [end[i], s, profit[i]]).sort((x, y) => x[0] - y[0]);
  const dp = new Array(jobs.length + 1).fill(0);  // dp[i]: best from the first i jobs
  for (let i = 1; i <= jobs.length; i++) {
    const [, s, p] = jobs[i - 1];
    let lo = 0, hi = i - 1;                      // how many jobs end by s
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (jobs[mid][0] > s) hi = mid; else lo = mid + 1;
    }
    dp[i] = Math.max(dp[i - 1], dp[lo] + p);     // skip it, or take it
  }
  return dp[jobs.length];
}`,
      },
      problems: ["1235-maximum-profit-in-job-scheduling"],
    },
    {
      id: "states",
      name: "State machine (a few states per day)",
      clues: "\"buy and sell stock\" with a cooldown, a fee or at most k trades, \"each day you're in one of a few situations\"",
      how: "Name the situations you can be in at the end of a day (holding a share, just sold, free). For each day, work out each state's best value from yesterday's states using the allowed moves, all at once.",
      solves: "The best stock profit with any number of trades, where after selling you must wait one day before buying.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function maxProfit(prices)
    hold ← -∞   // own a share
    sold ← 0    // sold today: cooling down
    rest ← 0    // no share, free to buy
    for each p in prices
        prevSold ← sold
        sold ← hold + p             // sell
        hold ← max(hold, rest - p)  // keep or buy
        rest ← max(rest, prevSold)  // wait
    return max(sold, rest)`,
        py: `def max_profit(prices):
    hold, sold, rest = float("-inf"), 0, 0   # own one; sold today; free to buy
    for p in prices:
        hold, sold, rest = (max(hold, rest - p),   # keep, or buy
                            hold + p,              # sell
                            max(rest, sold))       # wait
    return max(sold, rest)`,
        java: `int maxProfit(int[] prices) {
    int hold = Integer.MIN_VALUE / 2, sold = 0, rest = 0;   // own one; sold today; free to buy
    for (int p : prices) {
        int prevSold = sold;
        sold = hold + p;                       // sell
        hold = Math.max(hold, rest - p);       // keep, or buy
        rest = Math.max(rest, prevSold);       // wait
    }
    return Math.max(sold, rest);
}`,
        cpp: `int maxProfit(const vector<int>& prices) {
    int hold = INT_MIN / 2, sold = 0, rest = 0;   // own one; sold today; free to buy
    for (int p : prices) {
        int prevSold = sold;
        sold = hold + p;                       // sell
        hold = max(hold, rest - p);            // keep, or buy
        rest = max(rest, prevSold);            // wait
    }
    return max(sold, rest);
}`,
        js: `function maxProfit(prices) {
  let hold = -Infinity, sold = 0, rest = 0;  // own one; sold today; free to buy
  for (const p of prices) {
    const prevSold = sold;
    sold = hold + p;                         // sell
    hold = Math.max(hold, rest - p);         // keep, or buy
    rest = Math.max(rest, prevSold);         // wait
  }
  return Math.max(sold, rest);
}`,
      },
      problems: ["0122-best-time-to-buy-and-sell-stock-ii", "0309-best-time-to-buy-and-sell-stock-with-cooldown", "0714-best-time-to-buy-and-sell-stock-with-transaction-fee", "0123-best-time-to-buy-and-sell-stock-iii"],
    },
    {
      id: "bitmask",
      name: "Bitmask DP (which items are used)",
      clues: "n is tiny (up to about 15 or 20), \"partition into k equal groups\", \"visit every node\", \"give each person a different task\", only which items are used matters, not their order",
      how: "When n is small, the set of items used so far fits in one number's bits, so it can be the DP state: 2ⁿ of them. From each reachable mask, try adding each unused item and move to the mask with its bit set. Here dp[mask] is how full the open group is; a group that reaches the target size closes and the next one starts at 0.",
      solves: "Partition to K Equal Sum Subsets: can these positive numbers be split into k groups with equal sums?",
      note: "The bit manipulation sheet explains masks: bit i of mask is (mask >> i) & 1, and mask | (1 << i) sets it.",
      cost: "O(2ⁿ × n) time · O(2ⁿ) space",
      code: {
        pseudo: `function canPartitionK(nums, k)
    total ← sum of nums
    if total mod k ≠ 0
        return false
    side ← total / k
    // dp[mask]: how full the open group is after
    // using the items in mask (-1: impossible)
    dp ← array of 2ⁿ, all -1
    dp[0] ← 0
    for mask ← 0 to 2ⁿ - 1
        if dp[mask] = -1
            continue
        for i ← 0 to n - 1
            if bit i of mask is 1
                continue           // used already
            if dp[mask] + nums[i] > side
                continue           // overfills
            next ← mask with bit i set
            dp[next] ← (dp[mask] + nums[i]) mod side
    return dp[2ⁿ - 1] = 0`,
        py: `def can_partition_k(nums, k):        # positive numbers
    total = sum(nums)
    if total % k:
        return False
    side, n = total // k, len(nums)
    dp = [-1] * (1 << n)      # how full the open group is; -1: impossible
    dp[0] = 0
    for mask in range(1 << n):
        if dp[mask] == -1:
            continue
        for i in range(n):
            if mask >> i & 1 or dp[mask] + nums[i] > side:
                continue              # used already, or overfills
            dp[mask | 1 << i] = (dp[mask] + nums[i]) % side
    return dp[-1] == 0`,
        java: `boolean canPartitionK(int[] nums, int k) {      // positive numbers
    int total = 0, n = nums.length;
    for (int x : nums) total += x;
    if (total % k != 0) return false;
    int side = total / k;
    int[] dp = new int[1 << n];           // how full the open group is; -1: impossible
    Arrays.fill(dp, -1);
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == -1) continue;
        for (int i = 0; i < n; i++) {
            if ((mask >> i & 1) == 1 || dp[mask] + nums[i] > side) continue;
            dp[mask | 1 << i] = (dp[mask] + nums[i]) % side;
        }
    }
    return dp[(1 << n) - 1] == 0;
}`,
        cpp: `bool canPartitionK(const vector<int>& nums, int k) {   // positive numbers
    int total = accumulate(nums.begin(), nums.end(), 0), n = nums.size();
    if (total % k != 0) return false;
    int side = total / k;
    vector<int> dp(1 << n, -1);           // how full the open group is; -1: impossible
    dp[0] = 0;
    for (int mask = 0; mask < (1 << n); mask++) {
        if (dp[mask] == -1) continue;
        for (int i = 0; i < n; i++) {
            if ((mask >> i & 1) || dp[mask] + nums[i] > side) continue;
            dp[mask | 1 << i] = (dp[mask] + nums[i]) % side;
        }
    }
    return dp[(1 << n) - 1] == 0;
}`,
        js: `function canPartitionK(nums, k) {               // positive numbers
  const total = nums.reduce((a, b) => a + b, 0), n = nums.length;
  if (total % k !== 0) return false;
  const side = total / k;
  const dp = new Array(1 << n).fill(-1);  // how full the open group is; -1: impossible
  dp[0] = 0;
  for (let mask = 0; mask < (1 << n); mask++) {
    if (dp[mask] === -1) continue;
    for (let i = 0; i < n; i++) {
      if ((mask >> i & 1) || dp[mask] + nums[i] > side) continue;
      dp[mask | (1 << i)] = (dp[mask] + nums[i]) % side;
    }
  }
  return dp[(1 << n) - 1] === 0;
}`,
      },
      problems: ["0698-partition-to-k-equal-sum-subsets", "0847-shortest-path-visiting-all-nodes"],
    },
  ],
  notFor: [
    "Listing every solution (all subsets, all paths): the output itself is exponential, so backtrack instead.",
    "Problems where a local choice is always safe (interval scheduling, jump game): greedy is simpler and faster; prove it by exchange.",
    "States that depend on the whole history rather than a few numbers: the table would be too big. If the history is just which of a few items were used, a bitmask (above) may fit; otherwise look for a different state or a graph search.",
  ],
  mistakes: [
    "Defining the state loosely. Write \"dp[i] = the best answer using the first i items\" in words before any code.",
    "Filling the table in an order where a state is read before it's computed.",
    "0/1 knapsack looping sums upwards, which reuses an item; unbounded loops upwards on purpose.",
    "Off by one between dp's size (n + 1, for the empty prefix) and the string's indexes (a[i − 1]).",
    "Using ∞ in a language with fixed-size ints and then adding 1 to it, which overflows; use amount + 1 or MAX / 2.",
    "Weighted intervals: sorting by start (or not sorting) before the binary search, or counting a job that ends exactly at the start as a clash when the problem allows touching.",
    "Bitmask DP on n much past 20: 2ⁿ states no longer fit in time or memory; look for a different state.",
  ],
};
