import type { PatternSheet } from "./types";

export const sorting: PatternSheet = {
  topic: "Sorting",
  start: {
    easy: "1051-height-checker",
    medium: "0179-largest-number",
    hard: "0493-reverse-pairs",
  },
  terms: [
    { term: "Comparison sort", meaning: "A sort that only compares pairs (merge sort, quicksort, the built-in sort). None can beat O(n log n) in general." },
    { term: "Stable", meaning: "Equal items keep their original order. Python, Java (for objects) and JavaScript sorts are stable; C++ std::sort isn't (use stable_sort)." },
    { term: "Comparator", meaning: "A function saying which of two items goes first. A custom one sorts by any rule: by end time, by length, by a + b vs b + a." },
    { term: "Counting sort", meaning: "When values are small whole numbers, count how many of each there are instead of comparing: O(n + range)." },
    { term: "Merge sort", meaning: "Sort each half, then merge the two sorted halves. While merging, both halves are sorted, so pairs across them can be counted in bulk." },
    { term: "Partition", meaning: "Put everything smaller than a pivot on its left and the rest on its right. The pivot is then in its final sorted place." },
    { term: "Quickselect", meaning: "Partition, then keep only the side that holds position k. Finds the kth smallest in O(n) on average without sorting everything." },
  ],
  patterns: [
    {
      id: "neighbours",
      name: "Sort, then look at neighbours",
      clues: "\"minimum difference\", \"closest pair\", \"group equal items\", \"duplicates\", \"compare with the sorted order\"",
      how: "After sorting, the closest values sit next to each other and equal values sit together, so one pass over neighbouring pairs replaces comparing every pair.",
      solves: "Every pair of numbers whose difference is the smallest possible, in ascending order (at least two distinct numbers).",
      cost: "O(n log n) time for the sort · O(1) extra besides the output",
      code: {
        pseudo: `function closestPairs(a)
    sort a
    best ← ∞
    for i ← 1 to n - 1
        best ← min(best, a[i] - a[i - 1])
    out ← []
    for i ← 1 to n - 1
        if a[i] - a[i - 1] = best
            out.push([a[i - 1], a[i]])
    return out`,
        py: `def closest_pairs(a):
    a = sorted(a)
    best = min(a[i] - a[i - 1] for i in range(1, len(a)))
    return [[a[i - 1], a[i]] for i in range(1, len(a)) if a[i] - a[i - 1] == best]`,
        java: `List<List<Integer>> closestPairs(int[] nums) {
    int[] a = nums.clone();
    Arrays.sort(a);
    int best = Integer.MAX_VALUE;
    for (int i = 1; i < a.length; i++) best = Math.min(best, a[i] - a[i - 1]);
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 1; i < a.length; i++)
        if (a[i] - a[i - 1] == best) out.add(List.of(a[i - 1], a[i]));
    return out;
}`,
        cpp: `vector<vector<int>> closestPairs(vector<int> a) {
    sort(a.begin(), a.end());
    int best = INT_MAX;
    for (size_t i = 1; i < a.size(); i++) best = min(best, a[i] - a[i - 1]);
    vector<vector<int>> out;
    for (size_t i = 1; i < a.size(); i++)
        if (a[i] - a[i - 1] == best) out.push_back({a[i - 1], a[i]});
    return out;
}`,
        js: `function closestPairs(nums) {
  const a = [...nums].sort((x, y) => x - y);      // numbers: pass a comparator
  let best = Infinity;
  for (let i = 1; i < a.length; i++) best = Math.min(best, a[i] - a[i - 1]);
  const out = [];
  for (let i = 1; i < a.length; i++)
    if (a[i] - a[i - 1] === best) out.push([a[i - 1], a[i]]);
  return out;
}`,
      },
      problems: ["1051-height-checker", "1200-minimum-absolute-difference", "0539-minimum-time-difference"],
    },
    {
      id: "comparator",
      name: "Sort by a custom rule",
      clues: "\"arrange to form the largest number\", \"sort by frequency, then by value\", \"order by end time\", the right order isn't plain numeric",
      how: "Write a comparator that says which of two items should come first, and let the built-in sort do the rest. For the largest number, a goes before b when a + b (as text) beats b + a.",
      solves: "Arrange non-negative numbers so that, written one after another, they form the largest number.",
      cost: "O(n log n) comparisons, each O(digits)",
      code: {
        pseudo: `function largestNumber(nums)
    strs ← each number as a string
    sort strs: a first when a + b > b + a
    if strs[0] = "0"
        return "0"      // every number is 0
    return strs joined together`,
        py: `from functools import cmp_to_key

def largest_number(nums):
    strs = sorted(map(str, nums),
                  key=cmp_to_key(lambda a, b: -1 if a + b > b + a else 1 if a + b < b + a else 0))
    return "0" if strs[0] == "0" else "".join(strs)`,
        java: `String largestNumber(int[] nums) {
    String[] strs = Arrays.stream(nums).mapToObj(String::valueOf).toArray(String[]::new);
    Arrays.sort(strs, (a, b) -> (b + a).compareTo(a + b));   // a first if a+b is bigger
    if (strs[0].equals("0")) return "0";                     // every number is 0
    return String.join("", strs);
}`,
        cpp: `string largestNumber(const vector<int>& nums) {
    vector<string> strs;
    for (int x : nums) strs.push_back(to_string(x));
    sort(strs.begin(), strs.end(),
         [](const string& a, const string& b) { return a + b > b + a; });
    if (strs[0] == "0") return "0";                      // every number is 0
    string out;
    for (auto& s : strs) out += s;
    return out;
}`,
        js: `function largestNumber(nums) {
  const strs = nums.map(String).sort((a, b) => (a + b > b + a ? -1 : a + b < b + a ? 1 : 0));
  return strs[0] === "0" ? "0" : strs.join("");   // all zeros: just "0"
}`,
      },
      problems: ["0179-largest-number", "0274-h-index"],
    },
    {
      id: "counting",
      name: "Counting sort (small range of values)",
      clues: "\"values are between 0 and 100\", \"how many are smaller than…\", small whole numbers, O(n) wanted",
      how: "Count each value, then turn the counts into running totals: count[v] becomes how many values are ≤ v. Answers about rank or position come straight from those totals.",
      solves: "For each number, how many numbers in the array are smaller than it (values 0 to 100).",
      cost: "O(n + range) time · O(range) space",
      code: {
        pseudo: `function smallerThan(nums)   // values 0..100
    count ← array of 101, all 0
    for each x in nums
        count[x] += 1
    for v ← 1 to 100
        count[v] += count[v - 1]  // how many ≤ v
    out ← []
    for each x in nums
        if x = 0
            out.push(0)
        else
            out.push(count[x - 1])
    return out`,
        py: `def smaller_than(nums):              # values 0..100
    count = [0] * 101
    for x in nums:
        count[x] += 1
    for v in range(1, 101):
        count[v] += count[v - 1]      # count[v]: how many are <= v
    return [count[x - 1] if x else 0 for x in nums]`,
        java: `int[] smallerThan(int[] nums) {             // values 0..100
    int[] count = new int[101];
    for (int x : nums) count[x]++;
    for (int v = 1; v <= 100; v++) count[v] += count[v - 1];   // how many <= v
    int[] out = new int[nums.length];
    for (int i = 0; i < nums.length; i++) out[i] = nums[i] == 0 ? 0 : count[nums[i] - 1];
    return out;
}`,
        cpp: `vector<int> smallerThan(const vector<int>& nums) {   // values 0..100
    vector<int> count(101, 0);
    for (int x : nums) count[x]++;
    for (int v = 1; v <= 100; v++) count[v] += count[v - 1];   // how many <= v
    vector<int> out;
    for (int x : nums) out.push_back(x == 0 ? 0 : count[x - 1]);
    return out;
}`,
        js: `function smallerThan(nums) {                // values 0..100
  const count = new Array(101).fill(0);
  for (const x of nums) count[x]++;
  for (let v = 1; v <= 100; v++) count[v] += count[v - 1];   // how many <= v
  return nums.map((x) => (x === 0 ? 0 : count[x - 1]));
}`,
      },
      problems: ["1365-how-many-numbers-are-smaller-than-the-current-number", "0164-maximum-gap"],
    },
    {
      id: "merge-count",
      name: "Merge sort that counts while merging",
      clues: "\"count pairs i < j with a[i] > a[j]\", \"reverse pairs\", \"count of smaller numbers after self\", O(n²) pair counting to beat",
      how: "Sort each half recursively. Before merging, both halves are sorted, so for each left item one pointer sweeping the right half counts all its partners at once. Change the test (a[j] < a[i], or 2·a[j] < a[i] for reverse pairs) to fit the problem.",
      solves: "Count inversions: pairs i < j with a[i] > a[j]. The array ends up sorted.",
      cost: "O(n log n) time · O(n) space",
      code: {
        pseudo: `function countInversions(a)
    return sortCount(a, 0, n - 1)

function sortCount(a, lo, hi)  // sorts a[lo..hi]
    if lo ≥ hi
        return 0
    mid ← floor((lo + hi) / 2)
    count ← sortCount(a, lo, mid)
    count += sortCount(a, mid + 1, hi)
    j ← mid + 1
    for i ← lo to mid      // both halves sorted
        while j ≤ hi and a[j] < a[i]
            j += 1
        count += j - (mid + 1)  // those < a[i]
    merge a[lo..mid] and a[mid + 1..hi]
    return count`,
        py: `import heapq

def count_inversions(a):
    def sort_count(lo, hi):           # sorts a[lo..hi]
        if lo >= hi:
            return 0
        mid = (lo + hi) // 2
        count = sort_count(lo, mid) + sort_count(mid + 1, hi)
        j = mid + 1
        for i in range(lo, mid + 1):  # both halves are sorted
            while j <= hi and a[j] < a[i]:
                j += 1
            count += j - (mid + 1)    # right items smaller than a[i]
        a[lo:hi + 1] = list(heapq.merge(a[lo:mid + 1], a[mid + 1:hi + 1]))
        return count
    return sort_count(0, len(a) - 1)`,
        java: `long countInversions(int[] a) {
    return sortCount(a, 0, a.length - 1, new int[a.length]);
}

long sortCount(int[] a, int lo, int hi, int[] tmp) {   // sorts a[lo..hi]
    if (lo >= hi) return 0;
    int mid = lo + (hi - lo) / 2;
    long count = sortCount(a, lo, mid, tmp) + sortCount(a, mid + 1, hi, tmp);
    for (int i = lo, j = mid + 1; i <= mid; i++) {     // both halves sorted
        while (j <= hi && a[j] < a[i]) j++;
        count += j - (mid + 1);                        // right items < a[i]
    }
    int i = lo, j = mid + 1, k = lo;                   // merge
    while (i <= mid || j <= hi)
        tmp[k++] = (j > hi || (i <= mid && a[i] <= a[j])) ? a[i++] : a[j++];
    System.arraycopy(tmp, lo, a, lo, hi - lo + 1);
    return count;
}`,
        cpp: `long long sortCount(vector<int>& a, int lo, int hi) {   // sorts a[lo..hi]
    if (lo >= hi) return 0;
    int mid = lo + (hi - lo) / 2;
    long long count = sortCount(a, lo, mid) + sortCount(a, mid + 1, hi);
    for (int i = lo, j = mid + 1; i <= mid; i++) {      // both halves sorted
        while (j <= hi && a[j] < a[i]) j++;
        count += j - (mid + 1);                         // right items < a[i]
    }
    inplace_merge(a.begin() + lo, a.begin() + mid + 1, a.begin() + hi + 1);
    return count;
}

long long countInversions(vector<int> a) {
    return sortCount(a, 0, (int)a.size() - 1);
}`,
        js: `function countInversions(a) {
  const sortCount = (lo, hi) => {                       // sorts a[lo..hi]
    if (lo >= hi) return 0;
    const mid = (lo + hi) >> 1;
    let count = sortCount(lo, mid) + sortCount(mid + 1, hi);
    for (let i = lo, j = mid + 1; i <= mid; i++) {      // both halves sorted
      while (j <= hi && a[j] < a[i]) j++;
      count += j - (mid + 1);                           // right items < a[i]
    }
    const merged = [];
    let i = lo, j = mid + 1;
    while (i <= mid || j <= hi)
      merged.push(j > hi || (i <= mid && a[i] <= a[j]) ? a[i++] : a[j++]);
    for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
    return count;
  };
  return sortCount(0, a.length - 1);
}`,
      },
      problems: ["0493-reverse-pairs", "0315-count-of-smaller-numbers-after-self"],
    },
    {
      id: "quickselect",
      name: "Quickselect (kth without a full sort)",
      clues: "\"kth smallest/largest\", \"k closest\", \"median\", when an average O(n) beats O(n log k)",
      how: "Partition around a random pivot: it lands at its sorted position p. If p is the position you want, stop; otherwise repeat on the one side that contains it. Random pivots make the bad O(n²) case very unlikely.",
      solves: "The kth smallest number (1 ≤ k ≤ n). The array is reordered.",
      cost: "O(n) average time, O(n²) worst · O(1) extra space",
      code: {
        pseudo: `function kthSmallest(a, k)   // 1 ≤ k ≤ n
    lo ← 0, hi ← n - 1, want ← k - 1
    while true
        p ← partition(a, lo, hi)
        if p = want
            return a[p]
        if p < want
            lo ← p + 1
        else
            hi ← p - 1

function partition(a, lo, hi)
    swap a[random index in lo..hi] and a[hi]
    pivot ← a[hi], store ← lo
    for i ← lo to hi - 1
        if a[i] < pivot
            swap a[i] and a[store]
            store += 1
    swap a[store] and a[hi]   // pivot's final place
    return store`,
        py: `import random

def kth_smallest(a, k):               # 1 <= k <= len(a)
    lo, hi, want = 0, len(a) - 1, k - 1
    while True:
        p = partition(a, lo, hi)
        if p == want:
            return a[p]
        if p < want:
            lo = p + 1
        else:
            hi = p - 1

def partition(a, lo, hi):
    r = random.randint(lo, hi)
    a[r], a[hi] = a[hi], a[r]
    pivot, store = a[hi], lo
    for i in range(lo, hi):
        if a[i] < pivot:
            a[i], a[store] = a[store], a[i]
            store += 1
    a[store], a[hi] = a[hi], a[store]  # the pivot's final place
    return store`,
        java: `Random rng = new Random();

int kthSmallest(int[] a, int k) {             // 1 <= k <= n
    int lo = 0, hi = a.length - 1, want = k - 1;
    while (true) {
        int p = partition(a, lo, hi);
        if (p == want) return a[p];
        if (p < want) lo = p + 1;
        else hi = p - 1;
    }
}

int partition(int[] a, int lo, int hi) {
    swap(a, lo + rng.nextInt(hi - lo + 1), hi);
    int pivot = a[hi], store = lo;
    for (int i = lo; i < hi; i++)
        if (a[i] < pivot) swap(a, i, store++);
    swap(a, store, hi);                       // the pivot's final place
    return store;
}

void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }`,
        cpp: `int partitionAt(vector<int>& a, int lo, int hi) {
    swap(a[lo + rand() % (hi - lo + 1)], a[hi]);
    int pivot = a[hi], store = lo;
    for (int i = lo; i < hi; i++)
        if (a[i] < pivot) swap(a[i], a[store++]);
    swap(a[store], a[hi]);                    // the pivot's final place
    return store;
}

int kthSmallest(vector<int> a, int k) {       // 1 <= k <= n
    int lo = 0, hi = (int)a.size() - 1, want = k - 1;
    while (true) {
        int p = partitionAt(a, lo, hi);
        if (p == want) return a[p];
        if (p < want) lo = p + 1;
        else hi = p - 1;
    }
}`,
        js: `function kthSmallest(a, k) {                // 1 <= k <= n
  let lo = 0, hi = a.length - 1;
  const want = k - 1;
  while (true) {
    const p = partition(a, lo, hi);
    if (p === want) return a[p];
    if (p < want) lo = p + 1;
    else hi = p - 1;
  }
}

function partition(a, lo, hi) {
  const r = lo + Math.floor(Math.random() * (hi - lo + 1));
  [a[r], a[hi]] = [a[hi], a[r]];
  const pivot = a[hi];
  let store = lo;
  for (let i = lo; i < hi; i++)
    if (a[i] < pivot) { [a[i], a[store]] = [a[store], a[i]]; store++; }
  [a[store], a[hi]] = [a[hi], a[store]];    // the pivot's final place
  return store;
}`,
      },
      problems: ["0215-kth-largest-element-in-an-array", "0973-k-closest-points-to-origin"],
    },
  ],
  notFor: [
    "When the original positions matter (Two Sum asks for indexes): sorting loses them unless you sort (value, index) pairs.",
    "Only the minimum, maximum or one kth item: a single pass, a heap or quickselect does less work than a full sort.",
    "Data that keeps changing: re-sorting after each change is O(n log n) each time. Use a heap or a sorted set.",
  ],
  mistakes: [
    "JavaScript's default sort compares numbers as text ([10, 9, 1] → [1, 10, 9]). Always pass (a, b) => a − b.",
    "Java comparators that subtract (a − b) can overflow for big values; use Integer.compare(a, b).",
    "C++ comparators must be a strict \"less than\": returning true for equal items breaks std::sort.",
    "Expecting stability from C++'s std::sort: equal items may swap places. Use std::stable_sort when the order of ties matters.",
    "Counting pairs during merge sort after merging instead of before (the halves must still be separate).",
  ],
};
