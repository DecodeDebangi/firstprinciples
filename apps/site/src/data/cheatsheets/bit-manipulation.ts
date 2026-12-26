import type { PatternSheet } from "./types";

export const bitManipulation: PatternSheet = {
  topic: "Bit manipulation",
  start: {
    easy: "0136-single-number",
    medium: "1310-xor-queries-of-a-subarray",
  },
  terms: [
    { term: "Bit", meaning: "One binary digit, 0 or 1. Bit k of a number is worth 2^k; 13 is 1101 in binary: 8 + 4 + 1." },
    { term: "AND, OR (&, |)", meaning: "Compare two numbers bit by bit. & gives 1 where both bits are 1; | gives 1 where either is." },
    { term: "XOR", meaning: "1 where exactly one of the two bits is 1. x xor x = 0 and x xor 0 = x, and the order doesn't matter, so pairs cancel out." },
    { term: "Shifts (<<, >>)", meaning: "Move every bit k places: x << k multiplies by 2^k, x >> k divides by 2^k, rounding down. 1 << k is a number with only bit k set." },
    { term: "Lowest set bit", meaning: "The rightmost 1. x & (x − 1) clears it: 12 (1100) & 11 (1011) = 8 (1000)." },
    { term: "Bitmask", meaning: "A number used as a set of small items: bit k is 1 when item k is in the set. Union is |, intersection is &." },
    { term: "Unsigned 32-bit", meaning: "Treating all 32 bits as value, with no sign bit. Java and JavaScript ints are signed, so use >>> (and >>> 0 in JavaScript) to shift in zeros." },
  ],
  patterns: [
    {
      id: "xor-cancel",
      name: "XOR cancels pairs",
      clues: "\"every number appears twice except one\", \"the missing number\", \"find the duplicate and the missing\", pairs that should cancel",
      how: "XOR everything together. Each value that appears twice cancels itself out (x xor x = 0), and only the odd one out is left. For a missing number, also XOR in 0..n so every present number pairs up.",
      solves: "Every number appears twice except one; find it in O(1) extra space.",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function singleNumber(nums)
    x ← 0
    for each v in nums
        x ← x xor v    // pairs cancel to 0
    return x`,
        py: `def single_number(nums):
    x = 0
    for v in nums:
        x ^= v                        # pairs cancel to 0
    return x`,
        java: `int singleNumber(int[] nums) {
    int x = 0;
    for (int v : nums) x ^= v;                 // pairs cancel to 0
    return x;
}`,
        cpp: `int singleNumber(const vector<int>& nums) {
    int x = 0;
    for (int v : nums) x ^= v;                 // pairs cancel to 0
    return x;
}`,
        js: `function singleNumber(nums) {
  let x = 0;
  for (const v of nums) x ^= v;              // pairs cancel to 0
  return x;
}`,
      },
      problems: ["0136-single-number", "0268-missing-number", "0645-set-mismatch"],
    },
    {
      id: "lowest-bit",
      name: "Clear the lowest 1 bit",
      clues: "\"number of 1 bits\", \"Hamming distance\", \"is it a power of two\", \"count bits for every number up to n\"",
      how: "x & (x − 1) removes x's lowest 1 bit, so a loop of it runs once per 1 bit, not once per bit. A power of two has exactly one 1 bit, so x & (x − 1) = 0. For every number up to n: bits[i] = bits[i & (i − 1)] + 1.",
      solves: "How many 1 bits does a non-negative number have?",
      cost: "O(number of 1 bits) time · O(1) space",
      code: {
        pseudo: `function hammingWeight(n)
    count ← 0
    while n ≠ 0
        n ← n & (n - 1)  // clear the lowest 1
        count += 1
    return count`,
        py: `def hamming_weight(n):
    count = 0
    while n:
        n &= n - 1                    # clear the lowest 1 bit
        count += 1
    return count`,
        java: `int hammingWeight(int n) {
    int count = 0;
    while (n != 0) {
        n &= n - 1;                            // clear the lowest 1 bit
        count++;
    }
    return count;
}`,
        cpp: `int hammingWeight(uint32_t n) {
    int count = 0;
    while (n) {
        n &= n - 1;                            // clear the lowest 1 bit
        count++;
    }
    return count;
}`,
        js: `function hammingWeight(n) {
  let count = 0;
  while (n !== 0) {
    n &= n - 1;                              // clear the lowest 1 bit
    count++;
  }
  return count;
}`,
      },
      problems: ["0191-number-of-1-bits", "0231-power-of-two", "0461-hamming-distance", "0338-counting-bits"],
    },
    {
      id: "prefix-xor",
      name: "Prefix XOR",
      clues: "\"XOR of a subarray\", many range queries, \"substrings where each vowel appears an even number of times\"",
      how: "Like prefix sums: pre[i] is the XOR of the first i numbers. Because XOR undoes itself, the XOR of arr[l..r] is pre[r + 1] xor pre[l]. Equal prefix values mean the part between them XORs to 0.",
      solves: "Answer many queries [l, r]: the XOR of arr[l..r].",
      cost: "O(n + q) time · O(n) space",
      code: {
        pseudo: `function xorQueries(arr, queries)
    pre ← array of n + 1, all 0
    for i ← 0 to n - 1   // pre[i + 1]: arr[0..i]
        pre[i + 1] ← pre[i] xor arr[i]
    answer ← empty list
    for each [l, r] in queries
        // the part before l cancels out
        answer.push(pre[r + 1] xor pre[l])
    return answer`,
        py: `def xor_queries(arr, queries):
    pre = [0]                         # pre[i]: XOR of arr[0..i-1]
    for x in arr:
        pre.append(pre[-1] ^ x)
    return [pre[r + 1] ^ pre[l] for l, r in queries]   # the part before l cancels`,
        java: `int[] xorQueries(int[] arr, int[][] queries) {
    int[] pre = new int[arr.length + 1];       // pre[i]: XOR of arr[0..i-1]
    for (int i = 0; i < arr.length; i++) pre[i + 1] = pre[i] ^ arr[i];
    int[] answer = new int[queries.length];
    for (int k = 0; k < queries.length; k++)
        answer[k] = pre[queries[k][1] + 1] ^ pre[queries[k][0]];   // the part before l cancels
    return answer;
}`,
        cpp: `vector<int> xorQueries(const vector<int>& arr, const vector<vector<int>>& queries) {
    vector<int> pre(arr.size() + 1, 0);        // pre[i]: XOR of arr[0..i-1]
    for (size_t i = 0; i < arr.size(); i++) pre[i + 1] = pre[i] ^ arr[i];
    vector<int> answer;
    for (auto& q : queries)
        answer.push_back(pre[q[1] + 1] ^ pre[q[0]]);   // the part before l cancels
    return answer;
}`,
        js: `function xorQueries(arr, queries) {
  const pre = [0];                           // pre[i]: XOR of arr[0..i-1]
  for (const x of arr) pre.push(pre[pre.length - 1] ^ x);
  return queries.map(([l, r]) => pre[r + 1] ^ pre[l]);   // the part before l cancels
}`,
      },
      problems: ["1310-xor-queries-of-a-subarray", "1371-find-the-longest-substring-containing-vowels-in-even-counts"],
    },
    {
      id: "bitmask-set",
      name: "A bitmask as a set",
      clues: "\"only uses allowed letters\", \"which letters / items are present\", \"even or odd count of each vowel\", at most ~20 kinds of item",
      how: "Give each item a bit (letter ch gets bit ch − 'a') and build a number with those bits set. Set questions become one operation: m is inside mask when m & mask = m; two sets share nothing when a & b = 0.",
      solves: "Count the words that use only letters from allowed.",
      cost: "O(total letters) time · O(1) space",
      code: {
        pseudo: `function countConsistentStrings(allowed, words)
    mask ← 0
    for each ch in allowed
        mask ← mask | (1 << (ch - "a"))
    count ← 0
    for each w in words
        m ← 0           // w's letters as a set
        for each ch in w
            m ← m | (1 << (ch - "a"))
        if m & mask = m // nothing outside mask
            count += 1
    return count`,
        py: `def count_consistent_strings(allowed, words):
    bits = lambda s: sum(1 << (ord(ch) - 97) for ch in set(s))   # a set of letters
    mask = bits(allowed)
    return sum(1 for w in words if bits(w) & mask == bits(w))   # nothing outside mask`,
        java: `int countConsistentStrings(String allowed, String[] words) {
    int mask = 0;
    for (char ch : allowed.toCharArray()) mask |= 1 << (ch - 'a');
    int count = 0;
    for (String w : words) {
        int m = 0;                             // w's letters as a set
        for (char ch : w.toCharArray()) m |= 1 << (ch - 'a');
        if ((m & mask) == m) count++;          // nothing outside mask
    }
    return count;
}`,
        cpp: `int countConsistentStrings(const string& allowed, const vector<string>& words) {
    int mask = 0;
    for (char ch : allowed) mask |= 1 << (ch - 'a');
    int count = 0;
    for (auto& w : words) {
        int m = 0;                             // w's letters as a set
        for (char ch : w) m |= 1 << (ch - 'a');
        if ((m & mask) == m) count++;          // nothing outside mask
    }
    return count;
}`,
        js: `function countConsistentStrings(allowed, words) {
  const bits = (s) => {                      // a set of letters
    let m = 0;
    for (const ch of s) m |= 1 << (ch.charCodeAt(0) - 97);
    return m;
  };
  const mask = bits(allowed);
  return words.filter((w) => (bits(w) & mask) === bits(w)).length;   // nothing outside mask
}`,
      },
      problems: ["1684-count-the-number-of-consistent-strings", "1371-find-the-longest-substring-containing-vowels-in-even-counts"],
    },
    {
      id: "bit-by-bit",
      name: "Walk the bits one at a time",
      clues: "\"reverse the bits\", \"add two binary strings\", \"build the number bit by bit\", a fixed width like 32 bits",
      how: "Read the lowest bit with n & 1, then shift n right to bring the next one down. Build the result by shifting it left and adding the bit. Do exactly 32 rounds so leading zeros count.",
      solves: "Reverse the 32 bits of an unsigned number.",
      note: "Java and JavaScript have no unsigned int: shift with >>> and, in JavaScript, finish with >>> 0.",
      cost: "O(32) time · O(1) space",
      code: {
        pseudo: `function reverseBits(n)   // 32 bits, unsigned
    out ← 0
    repeat 32 times
        // move n's last bit onto out's end
        out ← (out << 1) | (n & 1)
        n ← n >> 1
    return out`,
        py: `def reverse_bits(n):
    out = 0
    for _ in range(32):
        out = (out << 1) | (n & 1)    # move n's last bit onto out's end
        n >>= 1
    return out`,
        java: `int reverseBits(int n) {                       // n is read as unsigned
    int out = 0;
    for (int k = 0; k < 32; k++) {
        out = (out << 1) | (n & 1);            // move n's last bit onto out's end
        n >>>= 1;                              // shift in a 0, not the sign
    }
    return out;
}`,
        cpp: `uint32_t reverseBits(uint32_t n) {
    uint32_t out = 0;
    for (int k = 0; k < 32; k++) {
        out = (out << 1) | (n & 1);            // move n's last bit onto out's end
        n >>= 1;
    }
    return out;
}`,
        js: `function reverseBits(n) {
  let out = 0;
  for (let k = 0; k < 32; k++) {
    out = ((out << 1) | (n & 1)) >>> 0;      // move n's last bit; stay unsigned
    n >>>= 1;
  }
  return out;
}`,
      },
      problems: ["0190-reverse-bits", "0067-add-binary"],
    },
  ],
  notFor: [
    "Sets of more than about 20 to 60 items: a mask no longer fits a machine word; use a hash set or a bitset class.",
    "Code where a plain loop or arithmetic is just as fast: bit tricks that save nothing only make code harder to read.",
    "Negative numbers in Python: ints there have no fixed width, so mask with & 0xFFFFFFFF when you need 32-bit behaviour.",
  ],
  mistakes: [
    "Precedence: in C++ and JavaScript, & binds more loosely than ==, so x & 1 == 0 means x & (1 == 0); in Java it doesn't even compile. Write (x & 1) == 0.",
    "Using >> on a negative Java or JavaScript int, which copies the sign bit forever; use >>> for unsigned shifts.",
    "Writing 1 << 31 or 1 << 32 in a 32-bit int: the first is negative; the second is undefined in C++, and in Java and JavaScript it's 1, because the shift count is taken mod 32. Use a 64-bit type (1L << 32).",
    "Forgetting to loop exactly 32 times when reversing, so leading zeros are lost.",
    "Hamming distance counted with ≠ on whole numbers instead of the 1 bits of a xor b.",
  ],
};
