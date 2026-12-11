import type { PatternSheet } from "./types";

export const twoPointers: PatternSheet = {
  topic: "Two pointers",
  start: {
    easy: "0125-valid-palindrome",
    medium: "0015-3sum",
    hard: "0042-trapping-rain-water",
  },
  terms: [
    { term: "Pointer", meaning: "Here, just an index into the array (lo, hi, read, write). Moving it is an O(1) step." },
    { term: "Opposite ends", meaning: "One pointer starts at the front and one at the back, and they walk toward each other until they meet." },
    { term: "Read / write pointers", meaning: "Both start at the front: read visits every item, write marks where the next kept item goes. Rewrites an array in place." },
    { term: "Ruling out", meaning: "In a sorted array, if a[lo] + a[hi] is too small, a[lo] is too small with every remaining partner, so lo can move on. Each step drops one candidate for good." },
    { term: "In place", meaning: "Changing the input array instead of building a new one: O(1) extra space." },
    { term: "Partition", meaning: "Rearranging so items of one kind come before items of another (evens before odds, 0s then 1s then 2s)." },
    { term: "Skipping repeats", meaning: "After using a value, move past equal neighbours so the same answer isn't reported twice." },
  ],
  patterns: [
    {
      id: "opposite",
      name: "Opposite ends (sorted array)",
      clues: "\"sorted array\", \"pair that adds up to target\", \"palindrome\", \"container with the most water\", \"reverse in place\"",
      how: "Start at both ends. Compare, then move the pointer whose value can't be part of any better answer: if the sum is too small, the left value is too small with every partner left, so lo moves right.",
      solves: "Positions of two numbers in a sorted array that add up to target (an empty list if none).",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function pairWithSum(a, target)  // a is sorted
    lo ← 0, hi ← n - 1
    while lo < hi
        sum ← a[lo] + a[hi]
        if sum = target
            return [lo, hi]
        if sum < target
            lo += 1    // a[lo] is too small for all
        else
            hi -= 1    // a[hi] is too big for all
    return []`,
        py: `def pair_with_sum(a, target):     # a is sorted
    lo, hi = 0, len(a) - 1
    while lo < hi:
        s = a[lo] + a[hi]
        if s == target:
            return [lo, hi]
        if s < target:
            lo += 1          # a[lo] is too small for every partner
        else:
            hi -= 1          # a[hi] is too big for every partner
    return []`,
        java: `int[] pairWithSum(int[] a, int target) {      // a is sorted
    int lo = 0, hi = a.length - 1;
    while (lo < hi) {
        int sum = a[lo] + a[hi];
        if (sum == target) return new int[] { lo, hi };
        if (sum < target) lo++;    // a[lo] is too small for every partner
        else hi--;                 // a[hi] is too big for every partner
    }
    return new int[0];
}`,
        cpp: `vector<int> pairWithSum(const vector<int>& a, int target) {  // sorted
    int lo = 0, hi = (int)a.size() - 1;
    while (lo < hi) {
        int sum = a[lo] + a[hi];
        if (sum == target) return {lo, hi};
        if (sum < target) lo++;    // a[lo] is too small for every partner
        else hi--;                 // a[hi] is too big for every partner
    }
    return {};
}`,
        js: `function pairWithSum(a, target) {           // a is sorted
  let lo = 0, hi = a.length - 1;
  while (lo < hi) {
    const sum = a[lo] + a[hi];
    if (sum === target) return [lo, hi];
    if (sum < target) lo++;      // a[lo] is too small for every partner
    else hi--;                   // a[hi] is too big for every partner
  }
  return [];
}`,
      },
      problems: ["0125-valid-palindrome", "2824-count-pairs-whose-sum-is-less-than-target", "0167-two-sum-ii-input-array-is-sorted", "0011-container-with-most-water"],
    },
    {
      id: "read-write",
      name: "Read and write pointers (in place)",
      clues: "\"remove … in place\", \"move zeroes\", \"remove duplicates\", \"return the new length\", O(1) extra space",
      how: "read walks every item; write is where the next item you keep goes. When read finds a keeper, copy it to write and move write on. Everything before write is the answer.",
      solves: "Remove duplicates from a sorted array in place; return how many distinct values are now at the front.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function removeDuplicates(a)  // a is sorted
    if n = 0
        return 0
    write ← 1
    for read ← 1 to n - 1
        if a[read] ≠ a[write - 1]   // a new value
            a[write] ← a[read]
            write += 1
    return write  // a[0..write - 1] is the answer`,
        py: `def remove_duplicates(a):          # a is sorted
    if not a:
        return 0
    write = 1
    for read in range(1, len(a)):
        if a[read] != a[write - 1]:   # a new value
            a[write] = a[read]
            write += 1
    return write                      # a[:write] is the answer`,
        java: `int removeDuplicates(int[] a) {               // a is sorted
    if (a.length == 0) return 0;
    int write = 1;
    for (int read = 1; read < a.length; read++)
        if (a[read] != a[write - 1])            // a new value
            a[write++] = a[read];
    return write;                               // a[0..write-1] is the answer
}`,
        cpp: `int removeDuplicates(vector<int>& a) {        // a is sorted
    if (a.empty()) return 0;
    int write = 1;
    for (int read = 1; read < (int)a.size(); read++)
        if (a[read] != a[write - 1])            // a new value
            a[write++] = a[read];
    return write;                               // a[0..write-1] is the answer
}`,
        js: `function removeDuplicates(a) {              // a is sorted
  if (a.length === 0) return 0;
  let write = 1;
  for (let read = 1; read < a.length; read++)
    if (a[read] !== a[write - 1])           // a new value
      a[write++] = a[read];
  return write;                             // a[0..write-1] is the answer
}`,
      },
      problems: ["0026-remove-duplicates-from-sorted-array", "0027-remove-element", "0283-move-zeroes", "1089-duplicate-zeros"],
    },
    {
      id: "fix-one",
      name: "Fix one, then two pointers on the rest",
      clues: "\"three numbers that add up to…\", \"3Sum\", \"4Sum\", \"unique triplets\"",
      how: "Sort. For each first value (skipping repeats), run the opposite-ends search on everything after it. That turns O(n³) triples into O(n²).",
      solves: "Every distinct triplet of values that adds up to 0.",
      cost: "O(n²) time · O(1) extra space besides the output (plus the sort)",
      code: {
        pseudo: `function threeSum(a)
    sort a
    out ← []
    for i ← 0 to n - 3
        if i > 0 and a[i] = a[i - 1]
            continue        // same first value
        lo ← i + 1, hi ← n - 1
        while lo < hi
            sum ← a[i] + a[lo] + a[hi]
            if sum < 0
                lo += 1
            else if sum > 0
                hi -= 1
            else
                out.push([a[i], a[lo], a[hi]])
                lo += 1
                while lo < hi and a[lo] = a[lo - 1]
                    lo += 1   // skip repeats
    return out`,
        py: `def three_sum(a):
    a = sorted(a)
    out = []
    for i in range(len(a) - 2):
        if i > 0 and a[i] == a[i - 1]:
            continue                  # same first value
        lo, hi = i + 1, len(a) - 1
        while lo < hi:
            s = a[i] + a[lo] + a[hi]
            if s < 0:
                lo += 1
            elif s > 0:
                hi -= 1
            else:
                out.append([a[i], a[lo], a[hi]])
                lo += 1
                while lo < hi and a[lo] == a[lo - 1]:
                    lo += 1           # skip repeats
    return out`,
        java: `List<List<Integer>> threeSum(int[] nums) {
    int[] a = nums.clone();
    Arrays.sort(a);
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i + 2 < a.length; i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;   // same first value
        int lo = i + 1, hi = a.length - 1;
        while (lo < hi) {
            int sum = a[i] + a[lo] + a[hi];
            if (sum < 0) lo++;
            else if (sum > 0) hi--;
            else {
                out.add(List.of(a[i], a[lo], a[hi]));
                lo++;
                while (lo < hi && a[lo] == a[lo - 1]) lo++;   // skip repeats
            }
        }
    }
    return out;
}`,
        cpp: `vector<vector<int>> threeSum(vector<int> a) {
    sort(a.begin(), a.end());
    vector<vector<int>> out;
    for (int i = 0; i + 2 < (int)a.size(); i++) {
        if (i > 0 && a[i] == a[i - 1]) continue;   // same first value
        int lo = i + 1, hi = (int)a.size() - 1;
        while (lo < hi) {
            int sum = a[i] + a[lo] + a[hi];
            if (sum < 0) lo++;
            else if (sum > 0) hi--;
            else {
                out.push_back({a[i], a[lo], a[hi]});
                lo++;
                while (lo < hi && a[lo] == a[lo - 1]) lo++;   // skip repeats
            }
        }
    }
    return out;
}`,
        js: `function threeSum(nums) {
  const a = [...nums].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i + 2 < a.length; i++) {
    if (i > 0 && a[i] === a[i - 1]) continue;    // same first value
    let lo = i + 1, hi = a.length - 1;
    while (lo < hi) {
      const sum = a[i] + a[lo] + a[hi];
      if (sum < 0) lo++;
      else if (sum > 0) hi--;
      else {
        out.push([a[i], a[lo], a[hi]]);
        lo++;
        while (lo < hi && a[lo] === a[lo - 1]) lo++;   // skip repeats
      }
    }
  }
  return out;
}`,
      },
      problems: ["0015-3sum", "0018-4sum"],
    },
    {
      id: "from-back",
      name: "Fill from the back",
      clues: "\"merge into the first array\", \"it has room at the end\", \"squares of a sorted array\", the biggest items are at the ends",
      how: "Write the result from the last position backwards, taking the larger of the two candidates each time. Writing from the back never overwrites an item that hasn't been read yet.",
      solves: "Merge sorted b (n items) into sorted a, which holds m items followed by n spare slots.",
      cost: "O(m + n) time · O(1) space",
      code: {
        pseudo: `function mergeInto(a, m, b, n)  // a has n spare
    i ← m - 1, j ← n - 1
    for w ← m + n - 1 down to 0
        if j < 0
            break      // the rest of a is in place
        if i ≥ 0 and a[i] > b[j]
            a[w] ← a[i], i -= 1
        else
            a[w] ← b[j], j -= 1
    return a`,
        py: `def merge_into(a, m, b, n):        # a has n spare slots at the end
    i, j = m - 1, n - 1
    for w in range(m + n - 1, -1, -1):
        if j < 0:
            break                     # the rest of a is in place
        if i >= 0 and a[i] > b[j]:
            a[w] = a[i]; i -= 1
        else:
            a[w] = b[j]; j -= 1
    return a`,
        java: `int[] mergeInto(int[] a, int m, int[] b, int n) {   // a has n spare
    int i = m - 1, j = n - 1;
    for (int w = m + n - 1; w >= 0 && j >= 0; w--)  // j < 0: a is in place
        a[w] = (i >= 0 && a[i] > b[j]) ? a[i--] : b[j--];
    return a;
}`,
        cpp: `vector<int> mergeInto(vector<int> a, int m, const vector<int>& b, int n) {
    int i = m - 1, j = n - 1;                       // a has n spare slots
    for (int w = m + n - 1; w >= 0 && j >= 0; w--)  // j < 0: a is in place
        a[w] = (i >= 0 && a[i] > b[j]) ? a[i--] : b[j--];
    return a;
}`,
        js: `function mergeInto(a, m, b, n) {            // a has n spare slots
  let i = m - 1, j = n - 1;
  for (let w = m + n - 1; w >= 0 && j >= 0; w--)  // j < 0: a is in place
    a[w] = i >= 0 && a[i] > b[j] ? a[i--] : b[j--];
  return a;
}`,
      },
      problems: ["0088-merge-sorted-array", "0977-squares-of-a-sorted-array", "0986-interval-list-intersections"],
    },
    {
      id: "three-way",
      name: "Partition in place (three pointers)",
      clues: "\"sort colours\", \"0s, 1s and 2s\", \"evens before odds\", \"group by sign\", one pass",
      how: "lo marks where the next 0 goes, hi where the next 2 goes, mid scans. A 0 swaps to lo, a 1 stays, a 2 swaps to hi. After swapping with hi, check mid again: the value that came back hasn't been looked at.",
      solves: "Sort an array of 0s, 1s and 2s in one pass.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function sortColors(a)   // values 0, 1, 2
    lo ← 0, mid ← 0, hi ← n - 1
    while mid ≤ hi
        if a[mid] = 0
            swap a[lo] and a[mid]
            lo += 1, mid += 1
        else if a[mid] = 1
            mid += 1
        else
            swap a[mid] and a[hi]
            hi -= 1    // look at the new a[mid]
    return a`,
        py: `def sort_colors(a):                # values 0, 1, 2
    lo = mid = 0
    hi = len(a) - 1
    while mid <= hi:
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]
            lo += 1; mid += 1
        elif a[mid] == 1:
            mid += 1
        else:
            a[mid], a[hi] = a[hi], a[mid]
            hi -= 1                   # look at the new a[mid]
    return a`,
        java: `int[] sortColors(int[] a) {                 // values 0, 1, 2
    int lo = 0, mid = 0, hi = a.length - 1;
    while (mid <= hi) {
        if (a[mid] == 0) { int t = a[lo]; a[lo++] = a[mid]; a[mid++] = t; }
        else if (a[mid] == 1) mid++;
        else { int t = a[hi]; a[hi--] = a[mid]; a[mid] = t; }   // recheck mid
    }
    return a;
}`,
        cpp: `vector<int> sortColors(vector<int> a) {     // values 0, 1, 2
    int lo = 0, mid = 0, hi = (int)a.size() - 1;
    while (mid <= hi) {
        if (a[mid] == 0) swap(a[lo++], a[mid++]);
        else if (a[mid] == 1) mid++;
        else swap(a[mid], a[hi--]);                 // recheck mid
    }
    return a;
}`,
        js: `function sortColors(a) {                    // values 0, 1, 2
  let lo = 0, mid = 0, hi = a.length - 1;
  while (mid <= hi) {
    if (a[mid] === 0) { [a[lo], a[mid]] = [a[mid], a[lo]]; lo++; mid++; }
    else if (a[mid] === 1) mid++;
    else { [a[mid], a[hi]] = [a[hi], a[mid]]; hi--; }   // recheck mid
  }
  return a;
}`,
      },
      problems: ["0905-sort-array-by-parity", "0075-sort-colors", "2149-rearrange-array-elements-by-sign"],
    },
    {
      id: "running-max",
      name: "Two pointers with running maxima",
      clues: "\"trapping rain water\", \"water held between bars\", an answer that depends on the tallest thing on each side",
      how: "Water above a bar is set by the shorter of the tallest bar on its left and on its right. Move the side whose wall is lower: that side's running max is already the limit, so its water is known.",
      solves: "How much rain water collects between bars of the given heights.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function trap(h)
    lo ← 0, hi ← n - 1
    leftMax ← 0, rightMax ← 0, water ← 0
    while lo < hi
        if h[lo] < h[hi]   // left side is lower
            leftMax ← max(leftMax, h[lo])
            water += leftMax - h[lo]
            lo += 1
        else
            rightMax ← max(rightMax, h[hi])
            water += rightMax - h[hi]
            hi -= 1
    return water`,
        py: `def trap(h):
    lo, hi = 0, len(h) - 1
    left_max = right_max = water = 0
    while lo < hi:
        if h[lo] < h[hi]:             # the left side is lower
            left_max = max(left_max, h[lo])
            water += left_max - h[lo]
            lo += 1
        else:
            right_max = max(right_max, h[hi])
            water += right_max - h[hi]
            hi -= 1
    return water`,
        java: `int trap(int[] h) {
    int lo = 0, hi = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
    while (lo < hi) {
        if (h[lo] < h[hi]) {                    // the left side is lower
            leftMax = Math.max(leftMax, h[lo]);
            water += leftMax - h[lo++];
        } else {
            rightMax = Math.max(rightMax, h[hi]);
            water += rightMax - h[hi--];
        }
    }
    return water;
}`,
        cpp: `int trap(const vector<int>& h) {
    int lo = 0, hi = (int)h.size() - 1, leftMax = 0, rightMax = 0, water = 0;
    while (lo < hi) {
        if (h[lo] < h[hi]) {                    // the left side is lower
            leftMax = max(leftMax, h[lo]);
            water += leftMax - h[lo++];
        } else {
            rightMax = max(rightMax, h[hi]);
            water += rightMax - h[hi--];
        }
    }
    return water;
}`,
        js: `function trap(h) {
  let lo = 0, hi = h.length - 1, leftMax = 0, rightMax = 0, water = 0;
  while (lo < hi) {
    if (h[lo] < h[hi]) {                    // the left side is lower
      leftMax = Math.max(leftMax, h[lo]);
      water += leftMax - h[lo++];
    } else {
      rightMax = Math.max(rightMax, h[hi]);
      water += rightMax - h[hi--];
    }
  }
  return water;
}`,
      },
      problems: ["0042-trapping-rain-water"],
    },
  ],
  notFor: [
    "Unsorted data for pair sums: either sort first (O(n log n), loses the original positions) or use a hash map.",
    "Contiguous stretches with a rule (\"longest substring with…\"): that's a sliding window, where both pointers move the same way.",
    "Linked lists that need the kth from the end or a cycle: see the fast & slow and n-apart pointers on the linked lists sheet.",
  ],
  mistakes: [
    "Using two pointers on an unsorted array for a pair sum: ruling out only works when the order tells you which way to move.",
    "3Sum: not skipping repeated values, so the same triplet appears more than once.",
    "Partition: moving mid after swapping with hi, which skips the value that just came back.",
    "Merging into a from the front, which overwrites values not yet read. Fill from the back.",
    "Loop condition lo ≤ hi where the two pointers must be different items: use lo < hi.",
  ],
};
