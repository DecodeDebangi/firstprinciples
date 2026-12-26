import type { PatternSheet } from "./types";

export const arraysAndHashing: PatternSheet = {
  topic: "Arrays & hashing",
  start: {
    easy: "0001-two-sum",
    medium: "0560-subarray-sum-equals-k",
    hard: "0041-first-missing-positive",
  },
  terms: [
    { term: "Hash map", meaning: "Stores key → value pairs. Looking up, adding or removing a key takes O(1) on average, whatever the size." },
    { term: "Hash set", meaning: "A hash map with keys only: \"have I seen this?\" in O(1) on average." },
    { term: "Complement", meaning: "The value that would finish the job, such as target − x in Two Sum. Look it up instead of searching for it." },
    { term: "Count map", meaning: "A map from each item to how many times it appears. Two things are anagrams exactly when their count maps match." },
    { term: "Prefix sum", meaning: "prefix[i] is the total of the first i items, so prefix[0] = 0. Any stretch sum is a difference of two prefix sums." },
    { term: "Range sum", meaning: "The total of a[l..r]: prefix[r + 1] − prefix[l], in O(1) after one O(n) pass." },
    { term: "Running total", meaning: "The sum so far while you walk the array; it's the prefix sum you're standing on." },
    { term: "Index as a key", meaning: "When the values are 1 to n, value v can point at position v − 1. Marking that position (making it negative) works like a set with no extra memory." },
    { term: "Bucket", meaning: "A list kept at index c. When the key is a count from 0 to n, putting values in buckets sorts them by count in O(n), with no comparisons." },
    { term: "Transpose", meaning: "Swap m[i][j] with m[j][i], so rows become columns. Reversing each row afterwards turns the matrix 90° clockwise." },
    { term: "Trade-off", meaning: "A map turns O(n²) \"search again\" loops into O(n) by spending O(n) memory." },
  ],
  patterns: [
    {
      id: "lookup",
      name: "Seen it before? (lookup)",
      clues: "\"two numbers that add up to…\", \"any duplicate\", \"does a pair exist\", the brute force scans the rest of the array for each item",
      how: "Walk once. For each item, ask the map whether its partner was already seen, then add the item. Asking first stops an item pairing with itself.",
      solves: "Two Sum: the positions of two numbers that add up to target (an empty list if none).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function twoSum(nums, target)
    seen ← empty map  // value → index
    for each index i, value x in nums
        need ← target - x
        if need in seen      // look before you add
            return [seen[need], i]
        seen[x] ← i
    return []`,
        py: `def two_sum(nums, target):
    seen = {}                       # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:            # look before you add
            return [seen[need], i]
        seen[x] = i
    return []`,
        java: `int[] twoSum(int[] nums, int target) {
    Map<Integer, Integer> seen = new HashMap<>();  // value -> index
    for (int i = 0; i < nums.length; i++) {
        int need = target - nums[i];
        if (seen.containsKey(need))         // look before you add
            return new int[] { seen.get(need), i };
        seen.put(nums[i], i);
    }
    return new int[0];
}`,
        cpp: `vector<int> twoSum(const vector<int>& nums, int target) {
    unordered_map<int, int> seen;           // value -> index
    for (int i = 0; i < (int)nums.size(); i++) {
        auto it = seen.find(target - nums[i]);
        if (it != seen.end())               // look before you add
            return {it->second, i};
        seen[nums[i]] = i;
    }
    return {};
}`,
        js: `function twoSum(nums, target) {
  const seen = new Map();                 // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need))                   // look before you add
      return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
      },
      problems: ["0001-two-sum", "0217-contains-duplicate", "0128-longest-consecutive-sequence"],
    },
    {
      id: "counting",
      name: "Counting",
      clues: "\"anagram\", \"same letters\", \"most frequent\", \"appears more than…\", \"group things that match\"",
      how: "Count every item in a map. To compare two collections, add for one and subtract for the other: they match when every count ends at 0.",
      solves: "Valid Anagram: do two strings use exactly the same letters?",
      cost: "O(n) time · O(distinct items) space",
      code: {
        pseudo: `function isAnagram(s, t)
    if length(s) ≠ length(t)
        return false
    count ← empty map
    for each ch in s
        count[ch] += 1
    for each ch in t
        count[ch] -= 1
        if count[ch] < 0     // t has an extra ch
            return false
    return true`,
        py: `from collections import defaultdict

def is_anagram(s, t):
    if len(s) != len(t):
        return False
    count = defaultdict(int)    # or: Counter(s) == Counter(t)
    for ch in s:
        count[ch] += 1
    for ch in t:
        count[ch] -= 1
        if count[ch] < 0:       # t has an extra ch
            return False
    return True`,
        java: `boolean isAnagram(String s, String t) {
    if (s.length() != t.length()) return false;
    Map<Character, Integer> count = new HashMap<>();
    for (char ch : s.toCharArray()) count.merge(ch, 1, Integer::sum);
    for (char ch : t.toCharArray()) {
        if (count.merge(ch, -1, Integer::sum) < 0)
            return false;               // t has an extra ch
    }
    return true;
}`,
        cpp: `bool isAnagram(const string& s, const string& t) {
    if (s.size() != t.size()) return false;
    unordered_map<char, int> count;
    for (char ch : s) count[ch]++;
    for (char ch : t)
        if (--count[ch] < 0) return false;  // t has an extra ch
    return true;
}`,
        js: `function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const count = new Map();
  for (const ch of s) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const ch of t) {
    const c = (count.get(ch) ?? 0) - 1;
    if (c < 0) return false;              // t has an extra ch
    count.set(ch, c);
  }
  return true;
}`,
      },
      problems: ["0242-valid-anagram", "0884-uncommon-words-from-two-sentences", "0049-group-anagrams"],
    },
    {
      id: "bucket",
      name: "Bucket by count (top k frequent in O(n))",
      clues: "\"k most frequent\", \"sort by frequency\", \"better than O(n log n)\", counts that can't be bigger than n",
      how: "Count every value, then drop each value into the bucket numbered by its count. A count is never bigger than n, so there are only n + 1 buckets and no sorting. Walk the buckets from the biggest count down and take values until you have k.",
      solves: "The k values that appear most often (any order; k ≤ the number of distinct values).",
      note: "A heap of size k also works in O(n log k), and it's the better choice when the values arrive as a stream: see the top-k pattern on the Heaps sheet.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function topKFrequent(nums, k)
    count ← count map of nums
    buckets ← n + 1 empty lists  // index = count
    for each (x, c) in count
        buckets[c].push(x)
    out ← []
    for c ← n down to 1   // biggest counts first
        for each x in buckets[c]
            out.push(x)
            if length(out) = k
                return out
    return out`,
        py: `def top_k_frequent(nums, k):
    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    buckets = [[] for _ in range(len(nums) + 1)]   # index = count
    for x, c in count.items():
        buckets[c].append(x)
    out = []
    for c in range(len(nums), 0, -1):              # biggest counts first
        for x in buckets[c]:
            out.append(x)
            if len(out) == k:
                return out
    return out`,
        java: `List<Integer> topKFrequent(int[] nums, int k) {
    Map<Integer, Integer> count = new HashMap<>();
    for (int x : nums) count.merge(x, 1, Integer::sum);
    List<List<Integer>> buckets = new ArrayList<>();   // index = count
    for (int i = 0; i <= nums.length; i++) buckets.add(new ArrayList<>());
    for (Map.Entry<Integer, Integer> e : count.entrySet())
        buckets.get(e.getValue()).add(e.getKey());
    List<Integer> out = new ArrayList<>();
    for (int c = nums.length; c >= 1; c--)             // biggest counts first
        for (int x : buckets.get(c)) {
            out.add(x);
            if (out.size() == k) return out;
        }
    return out;
}`,
        cpp: `vector<int> topKFrequent(const vector<int>& nums, int k) {
    unordered_map<int, int> count;
    for (int x : nums) count[x]++;
    vector<vector<int>> buckets(nums.size() + 1);     // index = count
    for (auto& [x, c] : count) buckets[c].push_back(x);
    vector<int> out;
    for (int c = nums.size(); c >= 1; c--)            // biggest counts first
        for (int x : buckets[c]) {
            out.push_back(x);
            if ((int)out.size() == k) return out;
        }
    return out;
}`,
        js: `function topKFrequent(nums, k) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) || 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []);  // index = count
  for (const [x, c] of count) buckets[c].push(x);
  const out = [];
  for (let c = nums.length; c >= 1; c--)          // biggest counts first
    for (const x of buckets[c]) {
      out.push(x);
      if (out.length === k) return out;
    }
  return out;
}`,
      },
      problems: ["0347-top-k-frequent-elements", "0451-sort-characters-by-frequency"],
    },
    {
      id: "majority",
      name: "Majority vote (Boyer–Moore)",
      clues: "\"appears more than n / 2 times\", \"more than n / 3 times\", \"majority element\", \"O(1) extra space\"",
      how: "Keep one candidate and a counter. A matching value adds a vote, any other value takes one away, and when the counter hits 0 the next value becomes the candidate. Each lost vote cancels one majority copy against one other value, and the majority has more copies than everything else put together, so it is the one left standing.",
      solves: "The value that appears more than n / 2 times (one is promised to exist).",
      note: "When a majority isn't promised, count the candidate in a second pass before returning it. For \"more than n / 3 times\" (229) keep two candidates and two counters, and check both with a second pass: at most two values can pass that bar.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function majority(nums)   // one value > n / 2
    cand ← none, votes ← 0
    for each x in nums
        if votes = 0
            cand ← x        // start a new candidate
        if x = cand
            votes += 1
        else
            votes -= 1      // x cancels one vote
    return cand`,
        py: `def majority(nums):                   # one value > n / 2
    cand, votes = None, 0
    for x in nums:
        if votes == 0:
            cand = x                      # start a new candidate
        votes += 1 if x == cand else -1   # others cancel one vote
    return cand`,
        java: `int majority(int[] nums) {                   // one value > n / 2
    int cand = 0, votes = 0;
    for (int x : nums) {
        if (votes == 0) cand = x;                // start a new candidate
        votes += x == cand ? 1 : -1;             // others cancel one vote
    }
    return cand;
}`,
        cpp: `int majority(const vector<int>& nums) {      // one value > n / 2
    int cand = 0, votes = 0;
    for (int x : nums) {
        if (votes == 0) cand = x;                // start a new candidate
        votes += x == cand ? 1 : -1;             // others cancel one vote
    }
    return cand;
}`,
        js: `function majority(nums) {                    // one value > n / 2
  let cand = null, votes = 0;
  for (const x of nums) {
    if (votes === 0) cand = x;                 // start a new candidate
    votes += x === cand ? 1 : -1;              // others cancel one vote
  }
  return cand;
}`,
      },
      problems: ["0169-majority-element", "0229-majority-element-ii"],
    },
    {
      id: "prefix",
      name: "Prefix sums",
      clues: "\"sum of the range from i to j\", many sum questions about one array, \"pivot\" or \"balance point\", \"product of everything except…\"",
      how: "One pass builds prefix, one longer than the array, with prefix[0] = 0. Then any stretch a[l..r] adds up to prefix[r + 1] − prefix[l], with no loop.",
      solves: "Answer many \"sum of a[l..r]\" questions about the same array.",
      cost: "O(n) to build, then O(1) per question · O(n) space",
      code: {
        pseudo: `function rangeSums(a, queries)
    prefix ← array of n + 1, all 0
    for i ← 0 to n - 1
        prefix[i + 1] ← prefix[i] + a[i]
    out ← []
    for each [l, r] in queries   // sum of a[l..r]
        out.push(prefix[r + 1] - prefix[l])
    return out`,
        py: `def range_sums(a, queries):
    prefix = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        prefix[i + 1] = prefix[i] + x
    # sum of a[l..r] for each query
    return [prefix[r + 1] - prefix[l] for l, r in queries]`,
        java: `int[] rangeSums(int[] a, int[][] queries) {
    int[] prefix = new int[a.length + 1];
    for (int i = 0; i < a.length; i++)
        prefix[i + 1] = prefix[i] + a[i];
    int[] out = new int[queries.length];
    for (int q = 0; q < queries.length; q++)   // sum of a[l..r]
        out[q] = prefix[queries[q][1] + 1] - prefix[queries[q][0]];
    return out;
}`,
        cpp: `vector<int> rangeSums(const vector<int>& a,
                      const vector<vector<int>>& queries) {
    vector<int> prefix(a.size() + 1, 0);
    for (size_t i = 0; i < a.size(); i++)
        prefix[i + 1] = prefix[i] + a[i];
    vector<int> out;
    for (auto& q : queries)                    // sum of a[l..r]
        out.push_back(prefix[q[1] + 1] - prefix[q[0]]);
    return out;
}`,
        js: `function rangeSums(a, queries) {
  const prefix = new Array(a.length + 1).fill(0);
  for (let i = 0; i < a.length; i++) prefix[i + 1] = prefix[i] + a[i];
  // sum of a[l..r] for each query
  return queries.map(([l, r]) => prefix[r + 1] - prefix[l]);
}`,
      },
      problems: ["0303-range-sum-query-immutable", "0724-find-pivot-index", "0238-product-of-array-except-self"],
    },
    {
      id: "prefix-map",
      name: "Prefix sum + hash map",
      clues: "\"number of subarrays that add up to k\", negative numbers allowed, \"exactly k\", \"divisible by k\"",
      how: "Keep a running total and a map of how often each total has appeared (start with 0 seen once). A stretch ending here adds up to k exactly when an earlier total equals total − k.",
      solves: "How many contiguous stretches add up to exactly k (negative numbers allowed).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function countSumK(a, k)
    seen ← empty map  // running total → times seen
    seen[0] ← 1       // the empty start
    total ← 0, count ← 0
    for each x in a
        total += x
        count += seen[total - k]  // 0 if missing
        seen[total] += 1
    return count`,
        py: `from collections import defaultdict

def count_sum_k(a, k):
    seen = defaultdict(int)   # running total -> times seen
    seen[0] = 1               # the empty start
    total = count = 0
    for x in a:
        total += x
        count += seen[total - k]
        seen[total] += 1
    return count`,
        java: `int countSumK(int[] a, int k) {
    Map<Integer, Integer> seen = new HashMap<>();  // total -> times
    seen.put(0, 1);                                 // the empty start
    int total = 0, count = 0;
    for (int x : a) {
        total += x;
        count += seen.getOrDefault(total - k, 0);
        seen.merge(total, 1, Integer::sum);
    }
    return count;
}`,
        cpp: `int countSumK(const vector<int>& a, int k) {
    unordered_map<int, int> seen;     // running total -> times seen
    seen[0] = 1;                      // the empty start
    int total = 0, count = 0;
    for (int x : a) {
        total += x;
        auto it = seen.find(total - k);
        if (it != seen.end()) count += it->second;
        seen[total]++;
    }
    return count;
}`,
        js: `function countSumK(a, k) {
  const seen = new Map([[0, 1]]);  // running total -> times; empty start
  let total = 0, count = 0;
  for (const x of a) {
    total += x;
    count += seen.get(total - k) ?? 0;
    seen.set(total, (seen.get(total) ?? 0) + 1);
  }
  return count;
}`,
      },
      problems: ["0560-subarray-sum-equals-k", "0930-binary-subarrays-with-sum", "0437-path-sum-iii"],
    },
    {
      id: "index-marking",
      name: "Index as a key (mark in place)",
      clues: "\"values are in the range 1 to n\", \"O(1) extra space\", \"missing\" or \"duplicate\" numbers",
      how: "Value v points at position v − 1. Make that position negative to mark v as seen; the sign is the mark and abs() still gives the original value. Positions left positive are the missing values.",
      solves: "Every value from 1 to n that never appears (the array is changed).",
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function missingNumbers(nums)  // values 1..n
    for each x in nums
        i ← abs(x) - 1
        if nums[i] > 0
            nums[i] ← -nums[i]   // mark i + 1 seen
    out ← []
    for i ← 0 to n - 1
        if nums[i] > 0           // never marked
            out.push(i + 1)
    return out`,
        py: `def missing_numbers(nums):        # values 1..n
    for x in nums:
        i = abs(x) - 1
        if nums[i] > 0:
            nums[i] = -nums[i]         # mark i + 1 seen
    return [i + 1 for i, v in enumerate(nums) if v > 0]`,
        java: `List<Integer> missingNumbers(int[] nums) {   // values 1..n
    for (int x : nums) {
        int i = Math.abs(x) - 1;
        if (nums[i] > 0) nums[i] = -nums[i];     // mark i + 1 seen
    }
    List<Integer> out = new ArrayList<>();
    for (int i = 0; i < nums.length; i++)
        if (nums[i] > 0) out.add(i + 1);         // never marked
    return out;
}`,
        cpp: `vector<int> missingNumbers(vector<int> nums) {  // values 1..n
    for (int x : nums) {
        int i = abs(x) - 1;
        if (nums[i] > 0) nums[i] = -nums[i];     // mark i + 1 seen
    }
    vector<int> out;
    for (int i = 0; i < (int)nums.size(); i++)
        if (nums[i] > 0) out.push_back(i + 1);   // never marked
    return out;
}`,
        js: `function missingNumbers(nums) {           // values 1..n
  for (const x of nums) {
    const i = Math.abs(x) - 1;
    if (nums[i] > 0) nums[i] = -nums[i];   // mark i + 1 seen
  }
  const out = [];
  for (let i = 0; i < nums.length; i++)
    if (nums[i] > 0) out.push(i + 1);      // never marked
  return out;
}`,
      },
      problems: ["0448-find-all-numbers-disappeared-in-an-array", "0041-first-missing-positive"],
    },
    {
      id: "matrix",
      name: "Matrix in place: rotate, spiral, mark",
      clues: "\"rotate the image by 90 degrees\", \"in place\", \"spiral order\", \"set the whole row and column to 0\", an n × n grid with O(1) extra space",
      how: "Rotating is two simple moves: transpose (swap m[i][j] with m[j][i], so rows become columns), then reverse each row. Each move swaps pairs, so no value is overwritten before it's read, and nothing extra is stored.",
      solves: "Turn an n × n matrix 90° clockwise, in place.",
      note: "Counter-clockwise: transpose, then reverse each column instead. Spiral order (54): keep four walls (top, bottom, left, right), walk along one wall, move it in by one, and stop when the walls cross. Set matrix zeroes (73) in O(1) space: use the first row and the first column as the marks, with one extra flag for whether the first column itself needs zeroing, and clear the first row and column last.",
      cost: "O(n²) time · O(1) extra space",
      code: {
        pseudo: `function rotate(m)   // n × n, 90° clockwise
    for i ← 0 to n - 1
        for j ← i + 1 to n - 1
            swap m[i][j] and m[j][i]  // transpose
    for each row in m
        reverse row
    return m`,
        py: `def rotate(m):                        # n x n, 90 degrees clockwise
    n = len(m)
    for i in range(n):
        for j in range(i + 1, n):
            m[i][j], m[j][i] = m[j][i], m[i][j]   # transpose
    for row in m:
        row.reverse()
    return m`,
        java: `int[][] rotate(int[][] m) {                  // n x n, 90 degrees clockwise
    int n = m.length;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {        // transpose
            int t = m[i][j]; m[i][j] = m[j][i]; m[j][i] = t;
        }
    for (int[] row : m)
        for (int l = 0, r = n - 1; l < r; l++, r--) {   // reverse the row
            int t = row[l]; row[l] = row[r]; row[r] = t;
        }
    return m;
}`,
        cpp: `vector<vector<int>> rotate(vector<vector<int>> m) {  // n x n, clockwise
    int n = m.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            swap(m[i][j], m[j][i]);              // transpose
    for (auto& row : m) reverse(row.begin(), row.end());
    return m;
}`,
        js: `function rotate(m) {                         // n x n, 90 degrees clockwise
  const n = m.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      [m[i][j], m[j][i]] = [m[j][i], m[i][j]];   // transpose
  for (const row of m) row.reverse();
  return m;
}`,
      },
      problems: ["0048-rotate-image", "0054-spiral-matrix", "0073-set-matrix-zeroes"],
    },
  ],
  notFor: [
    "Questions about order, such as \"the next bigger value\" or \"the closest value\": a hash map has no order. Sort, or use a sorted map, a stack or two pointers.",
    "O(1) extra space: a map costs O(n). Sorting first and walking with two pointers often fits instead.",
    "Keys that change after you store them, such as a Python list: use a tuple or a string as the key.",
  ],
  mistakes: [
    "Two Sum: adding x to the map before looking for its partner, so x pairs with itself.",
    "Prefix sum + map: forgetting seen[0] = 1, which misses every stretch that starts at index 0.",
    "Range sums off by one: a[l..r] is prefix[r + 1] − prefix[l], not prefix[r] − prefix[l].",
    "Sums overflowing a 32-bit int in Java or C++: use long / long long for big totals.",
    "Index marking: reading nums[x − 1] instead of nums[abs(x) − 1] after the sign has been flipped.",
    "Majority vote: trusting the candidate when a majority isn't promised. Count it in a second pass first.",
    "Rotating in place by copying m[i][j] straight to its new spot, which overwrites a value you still need. Transpose, then reverse each row.",
  ],
};
