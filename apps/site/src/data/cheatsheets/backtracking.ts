import type { PatternSheet } from "./types";

export const backtracking: PatternSheet = {
  topic: "Backtracking",
  start: {
    medium: "0078-subsets",
    hard: "0051-n-queens",
  },
  terms: [
    { term: "Backtracking", meaning: "Build an answer one choice at a time; when a choice leads nowhere (or once it has been explored), undo it and try the next one." },
    { term: "Path", meaning: "The choices made so far, kept in one list that grows as you go deeper and shrinks as you come back." },
    { term: "Choose, explore, undo", meaning: "The heart of every template: add a choice to the path, recurse, then remove it so the path is clean for the next choice." },
    { term: "Decision tree", meaning: "The tree of every sequence of choices. Backtracking walks it depth first; its leaves are the complete candidates." },
    { term: "Pruning", meaning: "Stopping a branch early because it can't lead to a valid answer (the sum is already too big, a queen is attacked). It doesn't change the answer, only the speed." },
    { term: "Copy at the leaf", meaning: "The path keeps changing, so save copy(path) when you record an answer, never the path itself." },
  ],
  patterns: [
    {
      id: "subsets",
      name: "Subsets: take it or leave it",
      clues: "\"all subsets\", \"power set\", \"every combination of any size\", each item is either in or out",
      how: "Decide one item at a time. For item i, first take it and recurse, then undo and recurse without it. When every item has been decided, the path is one subset.",
      solves: "Every subset of an array of distinct numbers.",
      cost: "O(n × 2ⁿ) time · O(n) extra space besides the output",
      code: {
        pseudo: `function subsets(nums)
    result ← empty list
    path ← empty list
    function build(i)      // decide nums[i..]
        if i = n
            result.push(copy(path))
            return
        path.push(nums[i])  // take nums[i]
        build(i + 1)
        path.pop()          // undo, then skip it
        build(i + 1)
    build(0)
    return result`,
        py: `def subsets(nums):
    result, path = [], []
    def build(i):                     # decide nums[i:]
        if i == len(nums):
            result.append(path[:])    # save a copy
            return
        path.append(nums[i])          # take nums[i]
        build(i + 1)
        path.pop()                    # undo, then skip it
        build(i + 1)
    build(0)
    return result`,
        java: `List<List<Integer>> subsets(int[] nums) {
    List<List<Integer>> result = new ArrayList<>();
    build(nums, 0, new ArrayList<>(), result);
    return result;
}

void build(int[] nums, int i, List<Integer> path, List<List<Integer>> result) {
    if (i == nums.length) {
        result.add(new ArrayList<>(path));     // save a copy
        return;
    }
    path.add(nums[i]);                         // take nums[i]
    build(nums, i + 1, path, result);
    path.remove(path.size() - 1);              // undo, then skip it
    build(nums, i + 1, path, result);
}`,
        cpp: `vector<vector<int>> subsets(const vector<int>& nums) {
    vector<vector<int>> result;
    vector<int> path;
    function<void(int)> build = [&](int i) {   // decide nums[i..]
        if (i == (int)nums.size()) {
            result.push_back(path);            // save a copy
            return;
        }
        path.push_back(nums[i]);               // take nums[i]
        build(i + 1);
        path.pop_back();                       // undo, then skip it
        build(i + 1);
    };
    build(0);
    return result;
}`,
        js: `function subsets(nums) {
  const result = [], path = [];
  const build = (i) => {                     // decide nums[i..]
    if (i === nums.length) {
      result.push([...path]);                // save a copy
      return;
    }
    path.push(nums[i]);                      // take nums[i]
    build(i + 1);
    path.pop();                              // undo, then skip it
    build(i + 1);
  };
  build(0);
  return result;
}`,
      },
      problems: ["0078-subsets"],
    },
    {
      id: "combinations",
      name: "Combinations: pick from a start index",
      clues: "\"combinations that add up to a target\", \"choose k of n\", \"each number used once\", order doesn't matter",
      how: "Each call picks the next item from position start onward, so the same set is never built in two orders. Sorting first lets you skip a value equal to the one just tried at this level (no duplicate answers) and stop once a value is too big.",
      solves: "Every combination of numbers that sums to target, each number used at most once; the input may contain duplicates (positive numbers).",
      cost: "O(2ⁿ × n) time in the worst case · O(n) extra space",
      code: {
        pseudo: `function combinationSum2(nums, target)
    sort nums
    result ← empty list
    path ← empty list
    function pick(start, left)
        if left = 0
            result.push(copy(path))
            return
        for i ← start to n - 1
            if i > start and nums[i] = nums[i - 1]
                continue   // same value here
            if nums[i] > left
                break      // the rest are bigger
            path.push(nums[i])
            pick(i + 1, left - nums[i])
            path.pop()       // undo
    pick(0, target)
    return result`,
        py: `def combination_sum2(nums, target):
    nums.sort()
    result, path = [], []
    def pick(start, left):
        if left == 0:
            result.append(path[:])
            return
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue              # same value, same level
            if nums[i] > left:
                break                 # sorted: the rest are too big
            path.append(nums[i])
            pick(i + 1, left - nums[i])
            path.pop()                # undo
    pick(0, target)
    return result`,
        java: `List<List<Integer>> combinationSum2(int[] nums, int target) {
    Arrays.sort(nums);
    List<List<Integer>> result = new ArrayList<>();
    pick(nums, 0, target, new ArrayList<>(), result);
    return result;
}

void pick(int[] nums, int start, int left, List<Integer> path, List<List<Integer>> result) {
    if (left == 0) {
        result.add(new ArrayList<>(path));
        return;
    }
    for (int i = start; i < nums.length; i++) {
        if (i > start && nums[i] == nums[i - 1]) continue;   // same value, same level
        if (nums[i] > left) break;             // sorted: the rest are too big
        path.add(nums[i]);
        pick(nums, i + 1, left - nums[i], path, result);
        path.remove(path.size() - 1);          // undo
    }
}`,
        cpp: `vector<vector<int>> combinationSum2(vector<int> nums, int target) {
    sort(nums.begin(), nums.end());
    vector<vector<int>> result;
    vector<int> path;
    function<void(int, int)> pick = [&](int start, int left) {
        if (left == 0) {
            result.push_back(path);
            return;
        }
        for (int i = start; i < (int)nums.size(); i++) {
            if (i > start && nums[i] == nums[i - 1]) continue;   // same value, same level
            if (nums[i] > left) break;         // sorted: the rest are too big
            path.push_back(nums[i]);
            pick(i + 1, left - nums[i]);
            path.pop_back();                   // undo
        }
    };
    pick(0, target);
    return result;
}`,
        js: `function combinationSum2(nums, target) {
  nums.sort((a, b) => a - b);
  const result = [], path = [];
  const pick = (start, left) => {
    if (left === 0) {
      result.push([...path]);
      return;
    }
    for (let i = start; i < nums.length; i++) {
      if (i > start && nums[i] === nums[i - 1]) continue;   // same value, same level
      if (nums[i] > left) break;             // sorted: the rest are too big
      path.push(nums[i]);
      pick(i + 1, left - nums[i]);
      path.pop();                            // undo
    }
  };
  pick(0, target);
  return result;
}`,
      },
      problems: ["0040-combination-sum-ii", "0077-combinations"],
    },
    {
      id: "permutations",
      name: "Permutations: mark what's used",
      clues: "\"all orderings\", \"permutations\", \"arrangements\", \"letter combinations\", order matters",
      how: "At each position, try every item not used yet. Mark it used, recurse to fill the next position, then unmark it. A full path is one ordering.",
      solves: "Every ordering of an array of distinct numbers.",
      cost: "O(n × n!) time · O(n) extra space",
      code: {
        pseudo: `function permute(nums)
    result ← empty list
    path ← empty list
    used ← array of n, all false
    function build()
        if length(path) = n
            result.push(copy(path))
            return
        for i ← 0 to n - 1
            if not used[i]
                used[i] ← true
                path.push(nums[i])
                build()
                path.pop()          // undo both
                used[i] ← false
    build()
    return result`,
        py: `def permute(nums):
    result, path = [], []
    used = [False] * len(nums)
    def build():
        if len(path) == len(nums):
            result.append(path[:])
            return
        for i, x in enumerate(nums):
            if not used[i]:
                used[i] = True
                path.append(x)
                build()
                path.pop()            # undo both
                used[i] = False
    build()
    return result`,
        java: `List<List<Integer>> permute(int[] nums) {
    List<List<Integer>> result = new ArrayList<>();
    build(nums, new boolean[nums.length], new ArrayList<>(), result);
    return result;
}

void build(int[] nums, boolean[] used, List<Integer> path, List<List<Integer>> result) {
    if (path.size() == nums.length) {
        result.add(new ArrayList<>(path));
        return;
    }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        path.add(nums[i]);
        build(nums, used, path, result);
        path.remove(path.size() - 1);          // undo both
        used[i] = false;
    }
}`,
        cpp: `vector<vector<int>> permute(const vector<int>& nums) {
    vector<vector<int>> result;
    vector<int> path;
    vector<bool> used(nums.size(), false);
    function<void()> build = [&]() {
        if (path.size() == nums.size()) {
            result.push_back(path);
            return;
        }
        for (size_t i = 0; i < nums.size(); i++) {
            if (used[i]) continue;
            used[i] = true;
            path.push_back(nums[i]);
            build();
            path.pop_back();                   // undo both
            used[i] = false;
        }
    };
    build();
    return result;
}`,
        js: `function permute(nums) {
  const result = [], path = [];
  const used = new Array(nums.length).fill(false);
  const build = () => {
    if (path.length === nums.length) {
      result.push([...path]);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      path.push(nums[i]);
      build();
      path.pop();                            // undo both
      used[i] = false;
    }
  };
  build();
  return result;
}`,
      },
      problems: ["0046-permutations", "0017-letter-combinations-of-a-phone-number"],
    },
    {
      id: "constrained",
      name: "Build a string under a rule",
      clues: "\"generate all valid parentheses\", \"all valid strings of length n\", a rule that can be checked as you go",
      how: "Add one character at a time, but only when the rule still allows it: here an opener while fewer than n are used, a closer while it has an opener to match. Branches that would break the rule are never started.",
      solves: "Every string of n pairs of correctly matched parentheses.",
      note: "The string is passed as a new value on each call, so there's nothing to undo.",
      cost: "About 4ⁿ / n^1.5 results (the Catalan number), each built in O(n): O(4ⁿ / √n) time",
      code: {
        pseudo: `function generateParenthesis(n)
    result ← empty list
    function build(s, open, close)
        if length(s) = 2 × n
            result.push(s)
            return
        if open < n
            build(s + "(", open + 1, close)
        if close < open   // a ")" has a match
            build(s + ")", open, close + 1)
    build("", 0, 0)
    return result`,
        py: `def generate_parenthesis(n):
    result = []
    def build(s, open_, close):
        if len(s) == 2 * n:
            result.append(s)
            return
        if open_ < n:
            build(s + "(", open_ + 1, close)
        if close < open_:             # a ")" has a match
            build(s + ")", open_, close + 1)
    build("", 0, 0)
    return result`,
        java: `List<String> generateParenthesis(int n) {
    List<String> result = new ArrayList<>();
    build("", 0, 0, n, result);
    return result;
}

void build(String s, int open, int close, int n, List<String> result) {
    if (s.length() == 2 * n) {
        result.add(s);
        return;
    }
    if (open < n) build(s + "(", open + 1, close, n, result);
    if (close < open) build(s + ")", open, close + 1, n, result);   // a ")" has a match
}`,
        cpp: `vector<string> generateParenthesis(int n) {
    vector<string> result;
    function<void(string, int, int)> build = [&](string s, int open, int close) {
        if ((int)s.size() == 2 * n) {
            result.push_back(s);
            return;
        }
        if (open < n) build(s + "(", open + 1, close);
        if (close < open) build(s + ")", open, close + 1);   // a ")" has a match
    };
    build("", 0, 0);
    return result;
}`,
        js: `function generateParenthesis(n) {
  const result = [];
  const build = (s, open, close) => {
    if (s.length === 2 * n) {
      result.push(s);
      return;
    }
    if (open < n) build(s + "(", open + 1, close);
    if (close < open) build(s + ")", open, close + 1);   // a ")" has a match
  };
  build("", 0, 0);
  return result;
}`,
      },
      problems: ["0022-generate-parentheses"],
    },
    {
      id: "grid",
      name: "Paths on a grid (mark and unmark)",
      clues: "\"find a word in a grid\", \"adjacent cells\", \"each cell used once per path\"",
      how: "Start from every cell. Step to a neighbour only if it matches the next letter and isn't already on the path. Mark the cell before exploring from it and restore it afterwards, so other paths can use it.",
      solves: "Can the word be spelled by moving up, down, left or right, using each cell at most once?",
      cost: "O(rows × cols × 3^L) time, L = the word's length · O(L) stack space",
      code: {
        pseudo: `function exist(board, word)
    function dfs(r, c, i)  // match word[i..] here
        if i = length(word)
            return true
        if r, c is off the board
            return false
        if board[r][c] ≠ word[i]
            return false
        board[r][c] ← "#"     // on this path now
        found ← dfs(r + 1, c, i + 1)
             or dfs(r - 1, c, i + 1)
             or dfs(r, c + 1, i + 1)
             or dfs(r, c - 1, i + 1)
        board[r][c] ← word[i] // undo
        return found
    for each cell r, c
        if dfs(r, c, 0)
            return true
    return false`,
        py: `def exist(board, word):
    rows, cols = len(board), len(board[0])
    def dfs(r, c, i):                 # match word[i:] from here
        if i == len(word):
            return True
        if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
            return False
        board[r][c] = "#"             # on this path now
        found = (dfs(r + 1, c, i + 1) or dfs(r - 1, c, i + 1)
                 or dfs(r, c + 1, i + 1) or dfs(r, c - 1, i + 1))
        board[r][c] = word[i]         # undo
        return found
    return any(dfs(r, c, 0) for r in range(rows) for c in range(cols))`,
        java: `boolean exist(char[][] board, String word) {
    for (int r = 0; r < board.length; r++)
        for (int c = 0; c < board[0].length; c++)
            if (dfs(board, word, r, c, 0)) return true;
    return false;
}

boolean dfs(char[][] board, String word, int r, int c, int i) {   // match word[i..]
    if (i == word.length()) return true;
    if (r < 0 || c < 0 || r >= board.length || c >= board[0].length) return false;
    if (board[r][c] != word.charAt(i)) return false;
    board[r][c] = '#';                         // on this path now
    boolean found = dfs(board, word, r + 1, c, i + 1) || dfs(board, word, r - 1, c, i + 1)
                 || dfs(board, word, r, c + 1, i + 1) || dfs(board, word, r, c - 1, i + 1);
    board[r][c] = word.charAt(i);              // undo
    return found;
}`,
        cpp: `bool exist(vector<vector<char>>& board, const string& word) {
    int rows = board.size(), cols = board[0].size();
    function<bool(int, int, int)> dfs = [&](int r, int c, int i) {   // match word[i..]
        if (i == (int)word.size()) return true;
        if (r < 0 || c < 0 || r >= rows || c >= cols) return false;
        if (board[r][c] != word[i]) return false;
        board[r][c] = '#';                     // on this path now
        bool found = dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1)
                  || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
        board[r][c] = word[i];                 // undo
        return found;
    };
    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (dfs(r, c, 0)) return true;
    return false;
}`,
        js: `function exist(board, word) {
  const rows = board.length, cols = board[0].length;
  const dfs = (r, c, i) => {                 // match word[i..] from here
    if (i === word.length) return true;
    if (r < 0 || c < 0 || r >= rows || c >= cols) return false;
    if (board[r][c] !== word[i]) return false;
    board[r][c] = "#";                       // on this path now
    const found = dfs(r + 1, c, i + 1) || dfs(r - 1, c, i + 1)
               || dfs(r, c + 1, i + 1) || dfs(r, c - 1, i + 1);
    board[r][c] = word[i];                   // undo
    return found;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (dfs(r, c, 0)) return true;
  return false;
}`,
      },
      problems: ["0079-word-search", "0212-word-search-ii"],
    },
    {
      id: "placement",
      name: "Placement with constraints (N-Queens)",
      clues: "\"place n queens\", \"sudoku\", \"no two attack each other\", fill slots so every rule holds",
      how: "Fill one row (or cell) per level. Keep sets of what's already taken (columns and both diagonals) so checking a spot is O(1). Place, recurse to the next row, then remove the piece.",
      solves: "The number of ways to place n queens on an n × n board with no two attacking.",
      note: "On one diagonal r − c is the same for every square; on the other, r + c is.",
      cost: "O(n!) time, far less with pruning · O(n) space",
      code: {
        pseudo: `function totalNQueens(n)
    cols ← empty set
    diag ← empty set     // r - c
    anti ← empty set     // r + c
    function place(r)    // rows before r are set
        if r = n
            return 1
        count ← 0
        for c ← 0 to n - 1
            if c in cols or r - c in diag
                continue
            if r + c in anti
                continue     // attacked
            cols.add(c)
            diag.add(r - c)
            anti.add(r + c)
            count += place(r + 1)
            cols.remove(c)       // undo
            diag.remove(r - c)
            anti.remove(r + c)
        return count
    return place(0)`,
        py: `def total_n_queens(n):
    cols, diag, anti = set(), set(), set()   # c, r - c, r + c
    def place(r):                     # rows before r are set
        if r == n:
            return 1
        count = 0
        for c in range(n):
            if c in cols or r - c in diag or r + c in anti:
                continue              # attacked
            cols.add(c); diag.add(r - c); anti.add(r + c)
            count += place(r + 1)
            cols.remove(c); diag.remove(r - c); anti.remove(r + c)   # undo
        return count
    return place(0)`,
        java: `int totalNQueens(int n) {
    return place(0, n, new boolean[n], new boolean[2 * n], new boolean[2 * n]);
}

// diag is indexed by r - c + n, anti by r + c
int place(int r, int n, boolean[] cols, boolean[] diag, boolean[] anti) {
    if (r == n) return 1;
    int count = 0;
    for (int c = 0; c < n; c++) {
        if (cols[c] || diag[r - c + n] || anti[r + c]) continue;   // attacked
        cols[c] = diag[r - c + n] = anti[r + c] = true;
        count += place(r + 1, n, cols, diag, anti);
        cols[c] = diag[r - c + n] = anti[r + c] = false;           // undo
    }
    return count;
}`,
        cpp: `int totalNQueens(int n) {
    // diag is indexed by r - c + n, anti by r + c
    vector<bool> cols(n), diag(2 * n), anti(2 * n);
    function<int(int)> place = [&](int r) {    // rows before r are set
        if (r == n) return 1;
        int count = 0;
        for (int c = 0; c < n; c++) {
            if (cols[c] || diag[r - c + n] || anti[r + c]) continue;   // attacked
            cols[c] = diag[r - c + n] = anti[r + c] = true;
            count += place(r + 1);
            cols[c] = diag[r - c + n] = anti[r + c] = false;           // undo
        }
        return count;
    };
    return place(0);
}`,
        js: `function totalNQueens(n) {
  const cols = new Set(), diag = new Set(), anti = new Set();   // c, r - c, r + c
  const place = (r) => {                     // rows before r are set
    if (r === n) return 1;
    let count = 0;
    for (let c = 0; c < n; c++) {
      if (cols.has(c) || diag.has(r - c) || anti.has(r + c)) continue;   // attacked
      cols.add(c); diag.add(r - c); anti.add(r + c);
      count += place(r + 1);
      cols.delete(c); diag.delete(r - c); anti.delete(r + c);   // undo
    }
    return count;
  };
  return place(0);
}`,
      },
      problems: ["0051-n-queens", "0052-n-queens-ii", "0037-sudoku-solver"],
    },
  ],
  notFor: [
    "Counting the ways or finding the best value when the same sub-question repeats: that's dynamic programming, and it's exponentially faster.",
    "Large inputs (n much past 20 for subsets, 10 for permutations): the number of answers alone is too big; look for a greedy or DP idea instead.",
    "Shortest paths in a grid: BFS finds them directly; backtracking would try every path.",
  ],
  mistakes: [
    "Saving path itself instead of copy(path): every saved answer ends up as the same (finally empty) list.",
    "Forgetting the undo step, so choices leak into sibling branches.",
    "Skipping duplicates with i > 0 instead of i > start, which also throws away valid answers that reuse an equal value at a deeper level.",
    "Combinations restarting the loop at 0 instead of start, producing the same set in several orders.",
    "Grid search: not restoring the cell after exploring, or marking it only after the recursive calls.",
  ],
};
