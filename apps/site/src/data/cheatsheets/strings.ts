import type { PatternSheet } from "./types";

export const strings: PatternSheet = {
  topic: "Strings",
  start: {
    easy: "0014-longest-common-prefix",
    medium: "0005-longest-palindromic-substring",
    hard: "0214-shortest-palindrome",
  },
  terms: [
    { term: "Character", meaning: "One letter, digit or symbol. A string is a list of them, so array patterns (counting, two pointers, windows) work on strings too." },
    { term: "Immutable string", meaning: "In Java, Python and JavaScript a string can't be changed; s += x can copy the whole string each time, so doing it n times can cost O(n²). Java always copies; Python and JavaScript often avoid it, but don't rely on that. Collect pieces in a list or StringBuilder and join once." },
    { term: "Substring", meaning: "A contiguous piece of a string, s[i..j]. A string of length n has about n² / 2 of them." },
    { term: "Subsequence", meaning: "Letters taken in order but not necessarily next to each other. Usually a dynamic programming problem, not a string trick." },
    { term: "Prefix / suffix", meaning: "The start of a string / the end of a string. \"ab\" is a prefix of \"abc\", \"bc\" a suffix." },
    { term: "Palindrome", meaning: "Reads the same both ways. Every palindrome grows outward from a centre: one letter (odd length) or the gap between two (even length)." },
    { term: "One-to-one mapping", meaning: "Each letter of s always pairs with the same letter of t, and no two letters of s share one. Needs a map in each direction." },
    { term: "Border (KMP)", meaning: "A piece that is both a prefix and a suffix of the pattern so far. On a mismatch, KMP falls back to the longest border instead of starting over." },
  ],
  patterns: [
    {
      id: "build",
      name: "Split, transform, join",
      clues: "\"reverse the words\", \"reverse each word\", \"remove extra spaces\", building an output string piece by piece",
      how: "Split into words (or walk letters), change the pieces, and join once at the end. Joining a list is O(n); adding to a string in a loop can be O(n²).",
      solves: "Reverse the order of words, with single spaces between them and none at the ends.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function reverseWords(s)
    words ← split s on spaces, drop empty ones
    reverse words
    return words joined with " "`,
        py: `def reverse_words(s):
    return " ".join(reversed(s.split()))   # split() drops extra spaces`,
        java: `String reverseWords(String s) {
    String[] words = s.trim().split("\\\\s+");
    Collections.reverse(Arrays.asList(words));
    return String.join(" ", words);
}`,
        cpp: `string reverseWords(const string& s) {
    istringstream in(s);
    vector<string> words;
    for (string w; in >> w; ) words.push_back(w);  // >> skips extra spaces
    reverse(words.begin(), words.end());
    string out;
    for (auto& w : words) out += (out.empty() ? "" : " ") + w;
    return out;
}`,
        js: `function reverseWords(s) {
  return s.trim().split(/\\s+/).filter(Boolean).reverse().join(" ");
}`,
      },
      problems: ["0344-reverse-string", "0557-reverse-words-in-a-string-iii", "0151-reverse-words-in-a-string"],
    },
    {
      id: "mapping",
      name: "Letter maps (one-to-one and counts)",
      clues: "\"isomorphic\", \"follows the same pattern\", \"first unique character\", \"each letter maps to…\"",
      how: "Walk both strings together and remember what each letter has been paired with. A one-to-one match needs a map in both directions: a → b and b → a must never change.",
      solves: "Are s and t isomorphic: can each letter of s be swapped for one letter of t, the same way every time, with no two letters sharing one?",
      cost: "O(n) time · O(alphabet) space",
      code: {
        pseudo: `function isIsomorphic(s, t)   // same length
    sToT ← empty map, tToS ← empty map
    for i ← 0 to n - 1
        a ← s[i], b ← t[i]
        if a in sToT and sToT[a] ≠ b
            return false
        if b in tToS and tToS[b] ≠ a
            return false
        sToT[a] ← b, tToS[b] ← a
    return true`,
        py: `def is_isomorphic(s, t):            # same length
    s_to_t, t_to_s = {}, {}
    for a, b in zip(s, t):
        if s_to_t.get(a, b) != b or t_to_s.get(b, a) != a:
            return False              # a pairing changed
        s_to_t[a], t_to_s[b] = b, a
    return True`,
        java: `boolean isIsomorphic(String s, String t) {   // same length
    Map<Character, Character> sToT = new HashMap<>(), tToS = new HashMap<>();
    for (int i = 0; i < s.length(); i++) {
        char a = s.charAt(i), b = t.charAt(i);
        if (sToT.getOrDefault(a, b) != b || tToS.getOrDefault(b, a) != a)
            return false;                        // a pairing changed
        sToT.put(a, b);
        tToS.put(b, a);
    }
    return true;
}`,
        cpp: `bool isIsomorphic(const string& s, const string& t) {  // same length
    unordered_map<char, char> sToT, tToS;
    for (size_t i = 0; i < s.size(); i++) {
        char a = s[i], b = t[i];
        if ((sToT.count(a) && sToT[a] != b) || (tToS.count(b) && tToS[b] != a))
            return false;                        // a pairing changed
        sToT[a] = b;
        tToS[b] = a;
    }
    return true;
}`,
        js: `function isIsomorphic(s, t) {               // same length
  const sToT = new Map(), tToS = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = t[i];
    if ((sToT.get(a) ?? b) !== b || (tToS.get(b) ?? a) !== a)
      return false;                          // a pairing changed
    sToT.set(a, b);
    tToS.set(b, a);
  }
  return true;
}`,
      },
      problems: ["0205-isomorphic-strings", "0387-first-unique-character-in-a-string"],
    },
    {
      id: "parse",
      name: "Parse left to right",
      clues: "\"convert a string to a number\", \"Roman numerals\", \"evaluate\", \"atoi\", reading symbols in order with a rule about neighbours",
      how: "Walk once, keeping a running result. Decide each symbol from itself and, when the rule needs it, the next symbol (look one ahead).",
      solves: "Roman numeral to integer: a smaller value before a larger one is subtracted (IV = 4).",
      cost: "O(n) time · O(1) space",
      code: {
        pseudo: `function romanToInt(s)
    value ← the value of each Roman letter
    total ← 0
    for i ← 0 to n - 1
        v ← value[s[i]]
        if i + 1 < n and v < value[s[i + 1]]
            total -= v   // IV, IX, XL…: subtract
        else
            total += v
    return total`,
        py: `VALUE = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}

def roman_to_int(s):
    total = 0
    for i, ch in enumerate(s):
        v = VALUE[ch]
        if i + 1 < len(s) and v < VALUE[s[i + 1]]:
            total -= v                # IV, IX, XL...: subtract
        else:
            total += v
    return total`,
        java: `int romanToInt(String s) {
    Map<Character, Integer> value = Map.of('I', 1, 'V', 5, 'X', 10, 'L', 50,
                                           'C', 100, 'D', 500, 'M', 1000);
    int total = 0;
    for (int i = 0; i < s.length(); i++) {
        int v = value.get(s.charAt(i));
        if (i + 1 < s.length() && v < value.get(s.charAt(i + 1)))
            total -= v;                         // IV, IX, XL...: subtract
        else
            total += v;
    }
    return total;
}`,
        cpp: `int romanToInt(const string& s) {
    unordered_map<char, int> value = {{'I', 1}, {'V', 5}, {'X', 10}, {'L', 50},
                                      {'C', 100}, {'D', 500}, {'M', 1000}};
    int total = 0;
    for (size_t i = 0; i < s.size(); i++) {
        int v = value[s[i]];
        if (i + 1 < s.size() && v < value[s[i + 1]])
            total -= v;                         // IV, IX, XL...: subtract
        else
            total += v;
    }
    return total;
}`,
        js: `const VALUE = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function romanToInt(s) {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = VALUE[s[i]];
    if (i + 1 < s.length && v < VALUE[s[i + 1]]) total -= v;   // IV, IX...
    else total += v;
  }
  return total;
}`,
      },
      problems: ["0013-roman-to-integer", "0008-string-to-integer-atoi"],
    },
    {
      id: "centre",
      name: "Expand around the centre",
      clues: "\"palindromic substring\", \"longest palindrome inside s\", \"count palindromic substrings\"",
      how: "There are 2n − 1 centres: each letter and each gap between two letters. From each, grow outward while the two ends match; every step out is one more palindrome.",
      solves: "Count every palindromic substring (each position counts separately).",
      cost: "O(n²) time · O(1) space",
      code: {
        pseudo: `function countPalindromes(s)
    count ← 0
    for c ← 0 to 2n - 2     // n letters, n - 1 gaps
        lo ← floor(c / 2), hi ← lo + c mod 2
        while lo ≥ 0 and hi < n and s[lo] = s[hi]
            count += 1      // s[lo..hi] is one
            lo -= 1, hi += 1
    return count`,
        py: `def count_palindromes(s):
    n, count = len(s), 0
    for c in range(2 * n - 1):        # n letters, n - 1 gaps
        lo, hi = c // 2, c // 2 + c % 2
        while lo >= 0 and hi < n and s[lo] == s[hi]:
            count += 1                # s[lo..hi] is a palindrome
            lo, hi = lo - 1, hi + 1
    return count`,
        java: `int countPalindromes(String s) {
    int n = s.length(), count = 0;
    for (int c = 0; c < 2 * n - 1; c++) {         // n letters, n - 1 gaps
        int lo = c / 2, hi = lo + c % 2;
        while (lo >= 0 && hi < n && s.charAt(lo) == s.charAt(hi)) {
            count++;                              // s[lo..hi] is a palindrome
            lo--; hi++;
        }
    }
    return count;
}`,
        cpp: `int countPalindromes(const string& s) {
    int n = s.size(), count = 0;
    for (int c = 0; c < 2 * n - 1; c++) {         // n letters, n - 1 gaps
        int lo = c / 2, hi = lo + c % 2;
        while (lo >= 0 && hi < n && s[lo] == s[hi]) {
            count++;                              // s[lo..hi] is a palindrome
            lo--; hi++;
        }
    }
    return count;
}`,
        js: `function countPalindromes(s) {
  const n = s.length;
  let count = 0;
  for (let c = 0; c < 2 * n - 1; c++) {         // n letters, n - 1 gaps
    let lo = c >> 1, hi = lo + (c % 2);
    while (lo >= 0 && hi < n && s[lo] === s[hi]) {
      count++;                                  // s[lo..hi] is a palindrome
      lo--; hi++;
    }
  }
  return count;
}`,
      },
      problems: ["0647-palindromic-substrings", "0005-longest-palindromic-substring"],
    },
    {
      id: "prefix",
      name: "Common prefix (compare column by column)",
      clues: "\"longest common prefix\", \"starts with\", \"is a prefix of any word\"",
      how: "Compare the words one position at a time. Stop at the first position where some word ends or disagrees with the first word: everything before it is shared.",
      solves: "The longest prefix shared by every word (at least one word).",
      cost: "O(total letters) time · O(1) extra space",
      code: {
        pseudo: `function longestCommonPrefix(words)
    first ← words[0]
    for i ← 0 to length(first) - 1
        for each w in words
            if i = length(w) or w[i] ≠ first[i]
                return first[0..i - 1]
    return first`,
        py: `def longest_common_prefix(words):
    first = words[0]
    for i, ch in enumerate(first):
        for w in words:
            if i == len(w) or w[i] != ch:
                return first[:i]      # the first i letters are shared
    return first`,
        java: `String longestCommonPrefix(String[] words) {
    String first = words[0];
    for (int i = 0; i < first.length(); i++)
        for (String w : words)
            if (i == w.length() || w.charAt(i) != first.charAt(i))
                return first.substring(0, i);   // the first i are shared
    return first;
}`,
        cpp: `string longestCommonPrefix(const vector<string>& words) {
    const string& first = words[0];
    for (size_t i = 0; i < first.size(); i++)
        for (auto& w : words)
            if (i == w.size() || w[i] != first[i])
                return first.substr(0, i);      // the first i are shared
    return first;
}`,
        js: `function longestCommonPrefix(words) {
  const first = words[0];
  for (let i = 0; i < first.length; i++)
    for (const w of words)
      if (i === w.length || w[i] !== first[i])
        return first.slice(0, i);               // the first i are shared
  return first;
}`,
      },
      problems: ["0014-longest-common-prefix", "1455-check-if-a-word-occurs-as-a-prefix-of-any-word-in-a-sentence"],
    },
    {
      id: "kmp",
      name: "Pattern search (KMP)",
      clues: "\"find the first occurrence\", \"is p inside s\", \"shortest palindrome by adding in front\", the pattern repeats parts of itself",
      how: "First build lps: for each prefix of the pattern, the length of its longest border. Then scan the text keeping k letters matched; on a mismatch fall back to lps[k − 1] instead of restarting, so the text pointer never moves backwards.",
      solves: "The first index where pat appears in text, or −1 (pat is not empty).",
      cost: "O(n + m) time · O(m) space",
      code: {
        pseudo: `function find(text, pat)   // m = length(pat)
    lps ← array of m, all 0
    k ← 0
    for i ← 1 to m - 1
        while k > 0 and pat[i] ≠ pat[k]
            k ← lps[k - 1]
        if pat[i] = pat[k]
            k += 1
        lps[i] ← k  // border of pat[0..i]
    k ← 0
    for i ← 0 to n - 1
        while k > 0 and text[i] ≠ pat[k]
            k ← lps[k - 1]  // keep what matches
        if text[i] = pat[k]
            k += 1
        if k = m
            return i - m + 1
    return -1`,
        py: `def find(text, pat):                # pat is not empty
    m = len(pat)
    lps, k = [0] * m, 0
    for i in range(1, m):
        while k and pat[i] != pat[k]:
            k = lps[k - 1]
        if pat[i] == pat[k]:
            k += 1
        lps[i] = k                    # longest border of pat[:i + 1]
    k = 0
    for i, ch in enumerate(text):
        while k and ch != pat[k]:
            k = lps[k - 1]            # keep what still matches
        if ch == pat[k]:
            k += 1
        if k == m:
            return i - m + 1
    return -1`,
        java: `int find(String text, String pat) {          // pat is not empty
    int m = pat.length(), k = 0;
    int[] lps = new int[m];
    for (int i = 1; i < m; i++) {
        while (k > 0 && pat.charAt(i) != pat.charAt(k)) k = lps[k - 1];
        if (pat.charAt(i) == pat.charAt(k)) k++;
        lps[i] = k;                              // longest border so far
    }
    k = 0;
    for (int i = 0; i < text.length(); i++) {
        while (k > 0 && text.charAt(i) != pat.charAt(k)) k = lps[k - 1];
        if (text.charAt(i) == pat.charAt(k)) k++;
        if (k == m) return i - m + 1;
    }
    return -1;
}`,
        cpp: `int find(const string& text, const string& pat) {   // pat not empty
    int m = pat.size(), k = 0;
    vector<int> lps(m, 0);
    for (int i = 1; i < m; i++) {
        while (k > 0 && pat[i] != pat[k]) k = lps[k - 1];
        if (pat[i] == pat[k]) k++;
        lps[i] = k;                              // longest border so far
    }
    k = 0;
    for (int i = 0; i < (int)text.size(); i++) {
        while (k > 0 && text[i] != pat[k]) k = lps[k - 1];
        if (text[i] == pat[k]) k++;
        if (k == m) return i - m + 1;
    }
    return -1;
}`,
        js: `function find(text, pat) {                   // pat is not empty
  const m = pat.length, lps = new Array(m).fill(0);
  let k = 0;
  for (let i = 1; i < m; i++) {
    while (k > 0 && pat[i] !== pat[k]) k = lps[k - 1];
    if (pat[i] === pat[k]) k++;
    lps[i] = k;                                // longest border so far
  }
  k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== pat[k]) k = lps[k - 1];
    if (text[i] === pat[k]) k++;
    if (k === m) return i - m + 1;
  }
  return -1;
}`,
      },
      problems: ["0028-find-the-index-of-the-first-occurrence-in-a-string", "0214-shortest-palindrome"],
    },
  ],
  notFor: [
    "Subsequence questions (\"longest common subsequence\", \"edit distance\"): letters can be skipped, which needs dynamic programming.",
    "Longest or shortest substring with a rule (\"no repeats\", \"contains every letter of t\"): use a sliding window.",
    "Many words sharing prefixes (autocomplete, word lists): a trie answers prefix questions faster than comparing strings.",
  ],
  mistakes: [
    "Building a long string with += in a loop: in Java that's O(n²) (and Python and JavaScript can be too). Use a list or StringBuilder and join.",
    "Isomorphic strings with one map only: \"ab\" → \"aa\" passes s → t but breaks t → s.",
    "Palindromes: only trying odd-length centres, which misses \"abba\".",
    "Comparing strings with == in Java (that compares references); use equals.",
    "Forgetting the empty and one-letter cases, and words shorter than the first one in a prefix scan.",
  ],
};
