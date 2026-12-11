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
  ],
};
