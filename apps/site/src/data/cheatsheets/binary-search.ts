import type { PatternSheet } from "./types";

export const binarySearch: PatternSheet = {
  topic: "Binary search",
  start: {
    easy: "0704-binary-search",
    medium: "0875-koko-eating-bananas",
    hard: "0410-split-array-largest-sum",
  },
  terms: [
    { term: "Search range", meaning: "The positions (or answers) that could still be right, lo to hi. Every comparison throws away half of it." },
    { term: "mid", meaning: "The middle of the range: floor((lo + hi) / 2). In Java and C++ write lo + (hi − lo) / 2 so the sum can't overflow." },
    { term: "Monotonic condition", meaning: "A yes/no test that is false, false, …, then true, true, … along the range. Binary search finds where it flips. The array being sorted is just one way to get this." },
    { term: "Invariant", meaning: "A fact that stays true every round, such as \"the answer is always inside lo..hi\". Choosing how lo and hi move so it holds avoids off-by-one bugs." },
    { term: "Lower bound", meaning: "The first position whose value is ≥ target. It's where target would be inserted to keep the array sorted." },
    { term: "Half-open range", meaning: "lo..hi where hi itself is not a candidate (or is the \"not found\" answer n). Loops on such ranges use lo < hi." },
    { term: "Search on the answer", meaning: "Binary search over possible answers (a speed, a capacity, a limit) instead of over positions, when a bigger answer always passes if a smaller one does." },
    { term: "Feasibility check", meaning: "The function that says whether a candidate answer works, such as \"can Koko finish at this speed?\" It usually takes O(n)." },
  ],
  patterns: [
    {
      id: "exact",
      name: "Find an exact value",
      clues: "\"sorted array\", \"return the index of target or −1\", \"O(log n)\"",
      how: "Look at the middle. If it's the target you're done; if it's too small the target can only be to its right, otherwise to its left. Stop when the range is empty (lo > hi).",
      solves: "The index of target in a sorted array, or −1.",
      cost: "O(log n) time · O(1) space",
      code: {
        pseudo: `function search(a, target)
    lo ← 0, hi ← n - 1
    while lo ≤ hi
        mid ← floor((lo + hi) / 2)
        if a[mid] = target
            return mid
        if a[mid] < target
            lo ← mid + 1  // target is right
        else
            hi ← mid - 1  // target is left
    return -1`,
        py: `def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1        # target is right of mid
        else:
            hi = mid - 1        # target is left of mid
    return -1`,
        java: `int search(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;   // target is right of mid
        else hi = mid - 1;                   // target is left of mid
    }
    return -1;
}`,
        cpp: `int search(const vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;   // target is right of mid
        else hi = mid - 1;                   // target is left of mid
    }
    return -1;
}`,
        js: `function search(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;     // target is right of mid
    else hi = mid - 1;                     // target is left of mid
  }
  return -1;
}`,
      },
      problems: ["0704-binary-search", "0374-guess-number-higher-or-lower"],
    },
    {
      id: "first-true",
      name: "First position that passes a test",
      clues: "\"first\" or \"last\" occurrence, \"insert position\", \"first bad version\", \"smallest index such that…\", duplicates in the array",
      how: "Keep the answer inside lo..hi, with hi = n meaning \"none passes\". If mid passes, the answer is mid or to its left (hi ← mid); if not, it's to the right (lo ← mid + 1). When lo = hi, that's the first pass. The last position that passes is one before the first that doesn't.",
      solves: "Lower bound: the first index whose value is ≥ target (n if none).",
      cost: "O(log n) time · O(1) space",
      code: {
        pseudo: `function firstAtLeast(a, target)
    lo ← 0, hi ← n      // the answer may be n
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if a[mid] ≥ target  // passes: keep mid
            hi ← mid
        else
            lo ← mid + 1
    return lo`,
        py: `def first_at_least(a, target):    # or: bisect_left(a, target)
    lo, hi = 0, len(a)                # the answer may be len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= target:          # passes: keep mid
            hi = mid
        else:
            lo = mid + 1
    return lo`,
        java: `int firstAtLeast(int[] a, int target) {
    int lo = 0, hi = a.length;              // the answer may be n
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= target) hi = mid;     // passes: keep mid
        else lo = mid + 1;
    }
    return lo;
}`,
        cpp: `int firstAtLeast(const vector<int>& a, int target) {
    // or: lower_bound(a.begin(), a.end(), target) - a.begin()
    int lo = 0, hi = (int)a.size();         // the answer may be n
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= target) hi = mid;     // passes: keep mid
        else lo = mid + 1;
    }
    return lo;
}`,
        js: `function firstAtLeast(a, target) {
  let lo = 0, hi = a.length;              // the answer may be n
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] >= target) hi = mid;       // passes: keep mid
    else lo = mid + 1;
  }
  return lo;
}`,
      },
      problems: ["0035-search-insert-position", "0278-first-bad-version", "0034-find-first-and-last-position-of-element-in-sorted-array", "0540-single-element-in-a-sorted-array", "0658-find-k-closest-elements"],
    },
    {
      id: "rotated",
      name: "Not fully sorted: pick the ordered half",
      clues: "\"rotated sorted array\", \"find a peak\", \"the minimum\", the array is sorted in pieces",
      how: "Even without a fully sorted array, comparing mid with an end (or a neighbour) tells you which side must hold the answer. Compare a[mid] with a[hi]: bigger means the drop, and so the minimum, is to the right of mid.",
      solves: "The smallest value in a sorted array of distinct values that was rotated.",
      cost: "O(log n) time · O(1) space",
      code: {
        pseudo: `function findMin(a)   // sorted, then rotated
    lo ← 0, hi ← n - 1
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if a[mid] > a[hi]   // drop is right of mid
            lo ← mid + 1
        else                // mid..hi is sorted
            hi ← mid
    return a[lo]`,
        py: `def find_min(a):                  # sorted, then rotated
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] > a[hi]:            # the drop is right of mid
            lo = mid + 1
        else:                         # mid..hi is sorted
            hi = mid
    return a[lo]`,
        java: `int findMin(int[] a) {                  // sorted, then rotated
    int lo = 0, hi = a.length - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > a[hi]) lo = mid + 1;   // the drop is right of mid
        else hi = mid;                      // mid..hi is sorted
    }
    return a[lo];
}`,
        cpp: `int findMin(const vector<int>& a) {     // sorted, then rotated
    int lo = 0, hi = (int)a.size() - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] > a[hi]) lo = mid + 1;   // the drop is right of mid
        else hi = mid;                      // mid..hi is sorted
    }
    return a[lo];
}`,
        js: `function findMin(a) {                   // sorted, then rotated
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] > a[hi]) lo = mid + 1;     // the drop is right of mid
    else hi = mid;                        // mid..hi is sorted
  }
  return a[lo];
}`,
      },
      problems: ["0153-find-minimum-in-rotated-sorted-array", "0033-search-in-rotated-sorted-array", "0162-find-peak-element", "0081-search-in-rotated-sorted-array-ii", "0154-find-minimum-in-rotated-sorted-array-ii"],
    },
    {
      id: "on-answer",
      name: "Binary search on the answer",
      clues: "\"minimum speed/capacity/size such that…\", \"minimise the largest…\", \"within d days\", the answer is a number in a known range",
      how: "Guess an answer and check it in O(n). If a guess works, every bigger one works too, so the guesses that work form a block at the top: find the first one with the first-position template.",
      solves: "Koko: the slowest eating speed that finishes every pile within h hours.",
      cost: "O(n log(max)) time: log(max) guesses, each checked in O(n) · O(1) space",
      code: {
        pseudo: `function minSpeed(piles, h)
    lo ← 1, hi ← max(piles)
    while lo < hi
        mid ← floor((lo + hi) / 2)
        if hoursAt(piles, mid) ≤ h  // fast enough
            hi ← mid
        else
            lo ← mid + 1
    return lo

function hoursAt(piles, speed)
    total ← 0
    for each p in piles
        total += ceil(p / speed)
    return total`,
        py: `def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        mid = (lo + hi) // 2
        if hours_at(piles, mid) <= h:   # fast enough
            hi = mid
        else:
            lo = mid + 1
    return lo

def hours_at(piles, speed):
    return sum((p + speed - 1) // speed for p in piles)  # ceil`,
        java: `int minSpeed(int[] piles, int h) {
    int lo = 1, hi = Arrays.stream(piles).max().getAsInt();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (hoursAt(piles, mid) <= h) hi = mid;   // fast enough
        else lo = mid + 1;
    }
    return lo;
}

long hoursAt(int[] piles, int speed) {
    long total = 0;
    for (int p : piles) total += (p + speed - 1) / speed;  // ceil
    return total;
}`,
        cpp: `long long hoursAt(const vector<int>& piles, int speed) {
    long long total = 0;
    for (int p : piles) total += (p + speed - 1) / speed;  // ceil
    return total;
}

int minSpeed(const vector<int>& piles, int h) {
    int lo = 1, hi = *max_element(piles.begin(), piles.end());
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (hoursAt(piles, mid) <= h) hi = mid;   // fast enough
        else lo = mid + 1;
    }
    return lo;
}`,
        js: `function minSpeed(piles, h) {
  let lo = 1, hi = Math.max(...piles);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (hoursAt(piles, mid) <= h) hi = mid;   // fast enough
    else lo = mid + 1;
  }
  return lo;
}

function hoursAt(piles, speed) {
  let total = 0;
  for (const p of piles) total += Math.ceil(p / speed);
  return total;
}`,
      },
      problems: ["0069-sqrtx", "0875-koko-eating-bananas", "1011-capacity-to-ship-packages-within-d-days", "0410-split-array-largest-sum"],
    },
    {
      id: "matrix",
      name: "Sorted matrix: start at a corner",
      clues: "\"search a 2D matrix\", \"rows and columns are sorted\", \"kth smallest in a sorted matrix\", \"count the items ≤ x\" in a grid sorted both ways",
      how: "With every row and every column sorted, stand at the top-right corner: the rest of its row is smaller, the rest of its column is bigger. One comparison rules out a whole column (too big) or a whole row (too small), so you walk off the matrix within rows + cols steps.",
      solves: "Is target in a matrix whose rows and columns are each sorted in increasing order?",
      note: "If the whole matrix reads as one sorted list (each row starts after the previous one ends, 74), binary search it as one list of rows × cols items: position mid is matrix[floor(mid / cols)][mid mod cols]. The same corner walk counts the items ≤ x, which lets you binary search the answer for the kth smallest (378).",
      cost: "O(rows + cols) time · O(1) space",
      code: {
        pseudo: `function searchMatrix(matrix, target)
    r ← 0, c ← cols - 1  // the top-right corner
    while r < rows and c ≥ 0
        v ← matrix[r][c]
        if v = target
            return true
        if v > target
            c -= 1  // rest of column c is bigger
        else
            r += 1  // rest of row r is smaller
    return false`,
        py: `def search_matrix(matrix, target):   # rows and columns sorted
    r, c = 0, len(matrix[0]) - 1      # the top-right corner
    while r < len(matrix) and c >= 0:
        v = matrix[r][c]
        if v == target:
            return True
        if v > target:
            c -= 1                    # the rest of this column is bigger
        else:
            r += 1                    # the rest of this row is smaller
    return False`,
        java: `boolean searchMatrix(int[][] matrix, int target) {   // rows and columns sorted
    int r = 0, c = matrix[0].length - 1;         // the top-right corner
    while (r < matrix.length && c >= 0) {
        int v = matrix[r][c];
        if (v == target) return true;
        if (v > target) c--;                     // the rest of this column is bigger
        else r++;                                // the rest of this row is smaller
    }
    return false;
}`,
        cpp: `bool searchMatrix(const vector<vector<int>>& matrix, int target) {  // sorted both ways
    int r = 0, c = (int)matrix[0].size() - 1;    // the top-right corner
    while (r < (int)matrix.size() && c >= 0) {
        int v = matrix[r][c];
        if (v == target) return true;
        if (v > target) c--;                     // the rest of this column is bigger
        else r++;                                // the rest of this row is smaller
    }
    return false;
}`,
        js: `function searchMatrix(matrix, target) {       // rows and columns sorted
  let r = 0, c = matrix[0].length - 1;           // the top-right corner
  while (r < matrix.length && c >= 0) {
    const v = matrix[r][c];
    if (v === target) return true;
    if (v > target) c--;                         // the rest of this column is bigger
    else r++;                                    // the rest of this row is smaller
  }
  return false;
}`,
      },
      problems: ["0074-search-a-2d-matrix", "0240-search-a-2d-matrix-ii", "0378-kth-smallest-element-in-a-sorted-matrix"],
    },
    {
      id: "partition",
      name: "Binary search a cut (median of two sorted arrays)",
      clues: "\"median of two sorted arrays\", \"kth smallest of two sorted arrays\", \"O(log (m + n))\", splitting two sorted lists at the same time",
      how: "Cut both arrays so the left side holds half of all the items. Taking i items from a fixes j = half − i from b. The cut is right when every left item is ≤ every right item, and only the two pairs across the cut need checking. Binary search i over the shorter array: if a's last left item is too big, take fewer from a; otherwise take more.",
      solves: "The median of two sorted arrays (they aren't both empty).",
      cost: "O(log(min(m, n))) time · O(1) space",
      code: {
        pseudo: `function findMedian(a, b)
    if length(a) > length(b)
        swap a and b       // search the shorter
    m ← length(a), n ← length(b)
    half ← floor((m + n + 1) / 2)  // left size
    lo ← 0, hi ← m
    while lo ≤ hi
        i ← floor((lo + hi) / 2)  // i from a
        j ← half - i              // j from b
        aL ← a[i - 1], or -∞ if i = 0
        aR ← a[i], or +∞ if i = m
        bL ← b[j - 1], or -∞ if j = 0
        bR ← b[j], or +∞ if j = n
        if aL > bR
            hi ← i - 1     // too many from a
        else if bL > aR
            lo ← i + 1     // too few from a
        else               // a good cut
            if (m + n) is odd
                return max(aL, bL)
            return (max(aL, bL) + min(aR, bR)) / 2`,
        py: `def find_median(a, b):               # sorted, not both empty
    if len(a) > len(b):
        a, b = b, a                   # binary search the shorter one
    m, n = len(a), len(b)
    half = (m + n + 1) // 2           # items on the left of the cut
    lo, hi = 0, m
    INF = float("inf")
    while lo <= hi:
        i = (lo + hi) // 2            # i items from a, j from b
        j = half - i
        a_left = a[i - 1] if i > 0 else -INF
        a_right = a[i] if i < m else INF
        b_left = b[j - 1] if j > 0 else -INF
        b_right = b[j] if j < n else INF
        if a_left > b_right:
            hi = i - 1                # too many from a
        elif b_left > a_right:
            lo = i + 1                # too few from a
        elif (m + n) % 2:
            return float(max(a_left, b_left))
        else:
            return (max(a_left, b_left) + min(a_right, b_right)) / 2`,
        java: `double findMedian(int[] a, int[] b) {            // sorted, not both empty
    if (a.length > b.length) return findMedian(b, a);   // search the shorter one
    int m = a.length, n = b.length, half = (m + n + 1) / 2;
    int lo = 0, hi = m;
    while (lo <= hi) {
        int i = (lo + hi) / 2, j = half - i;     // i items from a, j from b
        long aLeft = i > 0 ? a[i - 1] : Long.MIN_VALUE, aRight = i < m ? a[i] : Long.MAX_VALUE;
        long bLeft = j > 0 ? b[j - 1] : Long.MIN_VALUE, bRight = j < n ? b[j] : Long.MAX_VALUE;
        if (aLeft > bRight) hi = i - 1;          // too many from a
        else if (bLeft > aRight) lo = i + 1;     // too few from a
        else if ((m + n) % 2 == 1) return Math.max(aLeft, bLeft);
        else return (Math.max(aLeft, bLeft) + Math.min(aRight, bRight)) / 2.0;
    }
    throw new IllegalArgumentException("inputs must be sorted");
}`,
        cpp: `double findMedian(const vector<int>& a, const vector<int>& b) {  // sorted
    if (a.size() > b.size()) return findMedian(b, a);  // search the shorter one
    int m = a.size(), n = b.size(), half = (m + n + 1) / 2;
    int lo = 0, hi = m;
    while (lo <= hi) {
        int i = (lo + hi) / 2, j = half - i;     // i items from a, j from b
        long long aLeft = i > 0 ? a[i - 1] : LLONG_MIN, aRight = i < m ? a[i] : LLONG_MAX;
        long long bLeft = j > 0 ? b[j - 1] : LLONG_MIN, bRight = j < n ? b[j] : LLONG_MAX;
        if (aLeft > bRight) hi = i - 1;          // too many from a
        else if (bLeft > aRight) lo = i + 1;     // too few from a
        else if ((m + n) % 2 == 1) return max(aLeft, bLeft);
        else return (max(aLeft, bLeft) + min(aRight, bRight)) / 2.0;
    }
    return 0;                                    // not reached for sorted input
}`,
        js: `function findMedian(a, b) {                    // sorted, not both empty
  if (a.length > b.length) [a, b] = [b, a];      // search the shorter one
  const m = a.length, n = b.length, half = (m + n + 1) >> 1;
  let lo = 0, hi = m;
  while (lo <= hi) {
    const i = (lo + hi) >> 1, j = half - i;      // i items from a, j from b
    const aLeft = i > 0 ? a[i - 1] : -Infinity, aRight = i < m ? a[i] : Infinity;
    const bLeft = j > 0 ? b[j - 1] : -Infinity, bRight = j < n ? b[j] : Infinity;
    if (aLeft > bRight) hi = i - 1;              // too many from a
    else if (bLeft > aRight) lo = i + 1;         // too few from a
    else if ((m + n) % 2 === 1) return Math.max(aLeft, bLeft);
    else return (Math.max(aLeft, bLeft) + Math.min(aRight, bRight)) / 2;
  }
}`,
      },
      problems: ["0004-median-of-two-sorted-arrays"],
    },
  ],
  notFor: [
    "Unsorted data with no order to exploit: sorting first costs O(n log n), so for a single lookup a plain scan or a hash set is better.",
    "Conditions that flip more than once (true, false, true…): halving may throw away the answer. Look for a different property that only flips once.",
    "Linked lists: reaching the middle takes O(n), so there's nothing to gain.",
  ],
  mistakes: [
    "Mixing loop styles: lo ≤ hi goes with hi ← mid − 1; lo < hi goes with hi ← mid. Mixing them loops forever or skips the answer.",
    "Setting lo ← mid (instead of mid + 1) with mid rounded down: when hi = lo + 1, mid = lo and the range never shrinks.",
    "Overflow: (lo + hi) / 2 can overflow a 32-bit int in Java or C++; use lo + (hi − lo) / 2.",
    "Search on the answer: a range that doesn't contain the answer, such as starting lo at 0 when the answer is at least 1, or hi too small.",
    "Forgetting the \"not found\" case: lower bound can return n.",
    "Sorted matrix: starting at the top-left corner, where both moves make the value bigger, so a comparison rules nothing out.",
    "Median of two arrays: searching the longer array, so j = half − i can fall outside b.",
  ],
};
