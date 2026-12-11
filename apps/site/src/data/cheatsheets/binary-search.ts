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
      problems: ["0704-binary-search", "0374-guess-number-higher-or-lower", "0074-search-a-2d-matrix"],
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
      problems: ["0035-search-insert-position", "0278-first-bad-version", "0034-find-first-and-last-position-of-element-in-sorted-array"],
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
      problems: ["0153-find-minimum-in-rotated-sorted-array", "0033-search-in-rotated-sorted-array", "0162-find-peak-element"],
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
      problems: ["0875-koko-eating-bananas", "1011-capacity-to-ship-packages-within-d-days", "0410-split-array-largest-sum"],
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
  ],
};
