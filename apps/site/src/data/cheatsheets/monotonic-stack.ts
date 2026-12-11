import type { PatternSheet } from "./types";

export const monotonicStack: PatternSheet = {
  topic: "Monotonic stack",
  start: {
    easy: "0496-next-greater-element-i",
    medium: "0739-daily-temperatures",
    hard: "0084-largest-rectangle-in-histogram",
  },
  terms: [
    { term: "Monotonic stack", meaning: "A stack whose values only rise (or only fall) from bottom to top. Before pushing, pop everything that would break the order." },
    { term: "Waiting item", meaning: "An item on the stack hasn't found its answer yet (its next bigger value, its warmer day). It waits until a new item settles it." },
    { term: "Settling", meaning: "When a new item pops an old one, the new item is the old one's answer: its next greater (or smaller) element." },
    { term: "Store indexes", meaning: "Push positions, not values: you need the position to fill in an answer or measure a distance, and a[index] still gives the value." },
    { term: "Previous / next smaller", meaning: "For each item, the nearest smaller item on its left and on its right. Between them, this item is the minimum: the basis of rectangle and \"sum of minimums\" problems." },
    { term: "Sentinel", meaning: "An extra pretend item at the end (height 0, or −∞) that pops everything still waiting, so no clean-up loop is needed." },
    { term: "Amortised O(1)", meaning: "One push might trigger many pops, but each item is pushed once and popped at most once, so the whole pass is O(n)." },
  ],
  patterns: [
    {
      id: "next-greater",
      name: "Next greater element",
      clues: "\"next warmer day\", \"next greater element\", \"how many days until…\", \"stock span\", for every item, the nearest bigger one",
      how: "Keep the indexes still waiting for a bigger value; their values fall from bottom to top. Each new value pops every smaller one, and for each popped item the new value is its answer. Then it waits too.",
      solves: "Daily Temperatures: for each day, how many days until a warmer one (0 if none).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function dailyTemps(t)
    answer ← array of n, all 0
    st ← empty stack   // days still waiting
    for i ← 0 to n - 1
        while st not empty and t[st.top()] < t[i]
            j ← st.pop()
            answer[j] ← i - j  // i is warmer
        st.push(i)
    return answer`,
        py: `def daily_temps(t):
    answer = [0] * len(t)
    st = []                           # days still waiting
    for i, x in enumerate(t):
        while st and t[st[-1]] < x:
            j = st.pop()
            answer[j] = i - j         # i is j's warmer day
        st.append(i)
    return answer`,
        java: `int[] dailyTemps(int[] t) {
    int[] answer = new int[t.length];
    Deque<Integer> st = new ArrayDeque<>();    // days still waiting
    for (int i = 0; i < t.length; i++) {
        while (!st.isEmpty() && t[st.peek()] < t[i]) {
            int j = st.pop();
            answer[j] = i - j;                 // i is j's warmer day
        }
        st.push(i);
    }
    return answer;
}`,
        cpp: `vector<int> dailyTemps(const vector<int>& t) {
    vector<int> answer(t.size(), 0);
    stack<int> st;                             // days still waiting
    for (int i = 0; i < (int)t.size(); i++) {
        while (!st.empty() && t[st.top()] < t[i]) {
            answer[st.top()] = i - st.top();   // i is its warmer day
            st.pop();
        }
        st.push(i);
    }
    return answer;
}`,
        js: `function dailyTemps(t) {
  const answer = new Array(t.length).fill(0);
  const st = [];                             // days still waiting
  for (let i = 0; i < t.length; i++) {
    while (st.length && t[st[st.length - 1]] < t[i]) {
      const j = st.pop();
      answer[j] = i - j;                     // i is j's warmer day
    }
    st.push(i);
  }
  return answer;
}`,
      },
      problems: ["0496-next-greater-element-i", "1475-final-prices-with-a-special-discount-in-a-shop", "0739-daily-temperatures", "0901-online-stock-span"],
    },
    {
      id: "circular",
      name: "Circular array: walk twice",
      clues: "\"circular array\", \"the next greater number, wrapping around\", the end connects back to the start",
      how: "Walk the indexes 0 … 2n − 1 and use k mod n, so items near the end can find answers at the start. Only push during the first lap; the second lap only settles.",
      solves: "The next greater number for each item in a circular array (−1 if none).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function nextGreaterCircular(a)
    answer ← array of n, all -1
    st ← empty stack
    for k ← 0 to 2n - 1     // walk the array twice
        i ← k mod n
        while st not empty and a[st.top()] < a[i]
            answer[st.pop()] ← a[i]
        if k < n     // push on lap 1 only
            st.push(i)
    return answer`,
        py: `def next_greater_circular(a):
    n = len(a)
    answer = [-1] * n
    st = []
    for k in range(2 * n):            # walk the array twice
        i = k % n
        while st and a[st[-1]] < a[i]:
            answer[st.pop()] = a[i]
        if k < n:                     # push on the first lap only
            st.append(i)
    return answer`,
        java: `int[] nextGreaterCircular(int[] a) {
    int n = a.length;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);
    Deque<Integer> st = new ArrayDeque<>();
    for (int k = 0; k < 2 * n; k++) {          // walk the array twice
        int i = k % n;
        while (!st.isEmpty() && a[st.peek()] < a[i]) answer[st.pop()] = a[i];
        if (k < n) st.push(i);                 // push on the first lap only
    }
    return answer;
}`,
        cpp: `vector<int> nextGreaterCircular(const vector<int>& a) {
    int n = a.size();
    vector<int> answer(n, -1);
    stack<int> st;
    for (int k = 0; k < 2 * n; k++) {          // walk the array twice
        int i = k % n;
        while (!st.empty() && a[st.top()] < a[i]) { answer[st.top()] = a[i]; st.pop(); }
        if (k < n) st.push(i);                 // push on the first lap only
    }
    return answer;
}`,
        js: `function nextGreaterCircular(a) {
  const n = a.length, answer = new Array(n).fill(-1), st = [];
  for (let k = 0; k < 2 * n; k++) {          // walk the array twice
    const i = k % n;
    while (st.length && a[st[st.length - 1]] < a[i]) answer[st.pop()] = a[i];
    if (k < n) st.push(i);                   // push on the first lap only
  }
  return answer;
}`,
      },
      problems: ["0503-next-greater-element-ii"],
    },
    {
      id: "rectangle",
      name: "Largest rectangle (previous and next smaller)",
      clues: "\"largest rectangle in a histogram\", \"maximal rectangle of 1s\", \"widest stretch where this bar is the shortest\"",
      how: "Keep bars with rising heights. When a shorter bar arrives, each taller bar popped has found its right limit (this bar) and its left limit (the bar under it on the stack): it's the shortest across that whole width. A height-0 bar at the end pops everything left.",
      solves: "The area of the largest rectangle that fits under the bars.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function largestRectangle(h)
    st ← empty stack   // indexes, heights rising
    best ← 0
    for i ← 0 to n       // i = n is a height-0 bar
        if i = n
            cur ← 0
        else
            cur ← h[i]
        while st not empty and h[st.top()] ≥ cur
            height ← h[st.pop()]
            left ← -1 if st is empty else st.top()
            width ← i - left - 1
            best ← max(best, height × width)
        st.push(i)
    return best`,
        py: `def largest_rectangle(h):
    st, best = [], 0                  # indexes, heights rising
    for i in range(len(h) + 1):
        cur = h[i] if i < len(h) else 0   # a height-0 bar at the end
        while st and h[st[-1]] >= cur:
            height = h[st.pop()]
            left = st[-1] if st else -1   # the nearest shorter bar
            best = max(best, height * (i - left - 1))
        st.append(i)
    return best`,
        java: `int largestRectangle(int[] h) {
    Deque<Integer> st = new ArrayDeque<>();    // indexes, heights rising
    int best = 0;
    for (int i = 0; i <= h.length; i++) {
        int cur = i < h.length ? h[i] : 0;     // a height-0 bar at the end
        while (!st.isEmpty() && h[st.peek()] >= cur) {
            int height = h[st.pop()];
            int left = st.isEmpty() ? -1 : st.peek();   // the nearest shorter bar
            best = Math.max(best, height * (i - left - 1));
        }
        st.push(i);
    }
    return best;
}`,
        cpp: `int largestRectangle(const vector<int>& h) {
    stack<int> st;                             // indexes, heights rising
    int best = 0, n = h.size();
    for (int i = 0; i <= n; i++) {
        int cur = i < n ? h[i] : 0;            // a height-0 bar at the end
        while (!st.empty() && h[st.top()] >= cur) {
            int height = h[st.top()]; st.pop();
            int left = st.empty() ? -1 : st.top();   // the nearest shorter bar
            best = max(best, height * (i - left - 1));
        }
        st.push(i);
    }
    return best;
}`,
        js: `function largestRectangle(h) {
  const st = [];                             // indexes, heights rising
  let best = 0;
  for (let i = 0; i <= h.length; i++) {
    const cur = i < h.length ? h[i] : 0;     // a height-0 bar at the end
    while (st.length && h[st[st.length - 1]] >= cur) {
      const height = h[st.pop()];
      const left = st.length ? st[st.length - 1] : -1;   // nearest shorter bar
      best = Math.max(best, height * (i - left - 1));
    }
    st.push(i);
  }
  return best;
}`,
      },
      problems: ["0084-largest-rectangle-in-histogram", "0085-maximal-rectangle"],
    },
    {
      id: "contribution",
      name: "Sum over all subarrays (each item's share)",
      clues: "\"sum of the minimums of every subarray\", \"sum of subarray ranges\", adding something up over all O(n²) subarrays",
      how: "Instead of visiting every subarray, ask for each item: in how many subarrays is it the minimum? If the nearest smaller item on its left is at left and the next smaller-or-equal on its right is at i, that's (j − left) × (i − j). Popping from a rising stack finds both at once.",
      solves: "The sum of the minimum of every contiguous subarray (LeetCode also takes it mod 10⁹ + 7).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function sumOfMins(a)
    st ← empty stack, total ← 0
    for i ← 0 to n     // i = n flushes it
        if i = n
            cur ← -∞
        else
            cur ← a[i]
        while st not empty and a[st.top()] ≥ cur
            j ← st.pop()   // a[j]: span's min
            left ← -1 if st is empty else st.top()
            total += a[j] × (j - left) × (i - j)
        st.push(i)
    return total`,
        py: `def sum_of_mins(a):
    st, total = [], 0
    for i in range(len(a) + 1):
        cur = a[i] if i < len(a) else float("-inf")   # flushes at the end
        while st and a[st[-1]] >= cur:
            j = st.pop()                  # a[j] is the min of a span
            left = st[-1] if st else -1
            total += a[j] * (j - left) * (i - j)
        st.append(i)
    return total`,
        java: `long sumOfMins(int[] a) {
    Deque<Integer> st = new ArrayDeque<>();
    long total = 0;
    for (int i = 0; i <= a.length; i++) {
        long cur = i < a.length ? a[i] : Long.MIN_VALUE;   // flushes at the end
        while (!st.isEmpty() && a[st.peek()] >= cur) {
            int j = st.pop();                       // a[j] is the min of a span
            int left = st.isEmpty() ? -1 : st.peek();
            total += (long) a[j] * (j - left) * (i - j);
        }
        st.push(i);
    }
    return total;
}`,
        cpp: `long long sumOfMins(const vector<int>& a) {
    stack<int> st;
    long long total = 0;
    int n = a.size();
    for (int i = 0; i <= n; i++) {
        long long cur = i < n ? a[i] : LLONG_MIN;  // flushes at the end
        while (!st.empty() && a[st.top()] >= cur) {
            int j = st.top(); st.pop();            // a[j] is the min of a span
            int left = st.empty() ? -1 : st.top();
            total += (long long)a[j] * (j - left) * (i - j);
        }
        st.push(i);
    }
    return total;
}`,
        js: `function sumOfMins(a) {
  const st = [];
  let total = 0;
  for (let i = 0; i <= a.length; i++) {
    const cur = i < a.length ? a[i] : -Infinity;   // flushes at the end
    while (st.length && a[st[st.length - 1]] >= cur) {
      const j = st.pop();                          // a[j] is the min of a span
      const left = st.length ? st[st.length - 1] : -1;
      total += a[j] * (j - left) * (i - j);
    }
    st.push(i);
  }
  return total;
}`,
      },
      problems: ["0907-sum-of-subarray-minimums", "2104-sum-of-subarray-ranges"],
    },
    {
      id: "smallest-result",
      name: "Build the smallest result (greedy pops)",
      clues: "\"remove k digits to make the smallest number\", \"smallest subsequence\", \"remove duplicate letters\", keep the order but drop some items",
      how: "Walk left to right building the answer on a stack. While you can still remove and the top is bigger than the new item, pop it: a smaller digit earlier always wins. If removals are left at the end, drop them from the top.",
      solves: "Remove k digits from a number (as a string) to make it as small as possible.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function removeKdigits(num, k)
    st ← empty stack
    for each d in num
        while k > 0 and st not empty
                and st.top() > d
            st.pop()   // smaller digit first
            k -= 1
        st.push(d)
    pop k more times     // what's left rises
    drop leading zeros from st
    if st is empty
        return "0"
    return st joined, bottom to top`,
        py: `def remove_k_digits(num, k):
    st = []
    for d in num:
        while k and st and st[-1] > d:
            st.pop()                  # a smaller digit earlier wins
            k -= 1
        st.append(d)
    if k:
        st = st[:-k]                  # still rising: drop from the end
    return "".join(st).lstrip("0") or "0"`,
        java: `String removeKdigits(String num, int k) {
    StringBuilder st = new StringBuilder();    // the top is the last char
    for (char d : num.toCharArray()) {
        while (k > 0 && st.length() > 0 && st.charAt(st.length() - 1) > d) {
            st.deleteCharAt(st.length() - 1);  // a smaller digit earlier wins
            k--;
        }
        st.append(d);
    }
    st.setLength(st.length() - k);             // still rising: drop from the end
    int z = 0;
    while (z < st.length() && st.charAt(z) == '0') z++;
    String out = st.substring(z);
    return out.isEmpty() ? "0" : out;
}`,
        cpp: `string removeKdigits(const string& num, int k) {
    string st;                                 // the top is st.back()
    for (char d : num) {
        while (k > 0 && !st.empty() && st.back() > d) {
            st.pop_back();                     // a smaller digit earlier wins
            k--;
        }
        st.push_back(d);
    }
    st.resize(st.size() - k);                  // still rising: drop from the end
    size_t z = st.find_first_not_of('0');
    return z == string::npos ? "0" : st.substr(z);
}`,
        js: `function removeKdigits(num, k) {
  const st = [];
  for (const d of num) {
    while (k > 0 && st.length && st[st.length - 1] > d) {
      st.pop();                              // a smaller digit earlier wins
      k--;
    }
    st.push(d);
  }
  st.length -= k;                            // still rising: drop from the end
  return st.join("").replace(/^0+/, "") || "0";
}`,
      },
      problems: ["0402-remove-k-digits", "0316-remove-duplicate-letters"],
    },
  ],
  notFor: [
    "The maximum of every window of size k: items also leave from the front, so use a monotonic deque (on the sliding window sheet).",
    "Questions about all earlier items, not the nearest bigger one: a sorted structure or a heap fits better.",
    "Plain matching and nesting (brackets, decoding): an ordinary stack, no ordering rule needed.",
  ],
  mistakes: [
    "Pushing values instead of indexes, then having no way to fill in the answer or measure a width.",
    "Getting < and ≤ mixed up: \"strictly greater\" pops on <; with duplicates, one side must use ≤ or equal items are counted twice.",
    "Forgetting the items still on the stack at the end: they have no answer (−1 or 0), or need a sentinel to flush them.",
    "Rectangle width off by one: from the bar below on the stack (left) to i, the width is i − left − 1.",
    "Remove k digits: forgetting leftover removals, leading zeros, or the empty result \"0\".",
  ],
};
