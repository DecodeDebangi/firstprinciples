/**
 * The teaching content of each topic (shown in the topic's first read), keyed by the topic's name in roadmap.ts.
 * Written in our own words. A topic page is generated only once at least one problem practises it.
 */
export interface TopicGuide {
  /** One sentence: what the pattern does. */
  idea: string;
  /** Clues in a problem statement that this pattern applies. */
  signals: string[];
  /** A short pseudocode skeleton of the pattern (same notation as the code panels). */
  template: string;
  /** Why it beats the obvious approach, in one or two sentences. */
  payoff: string;
}

export const topicGuides: Record<string, TopicGuide> = {
  "Arrays & hashing": {
    idea: "Trade memory for speed: store what you've seen in a hash map or set, so \"have I met this before?\" costs O(1) instead of another scan.",
    signals: [
      "You need to find a partner, a duplicate or a count",
      "The brute force compares every pair",
      "Order doesn't matter, only membership or frequency",
      "Prefix or running totals would answer range questions",
    ],
    template: `seen ← empty map  // value → index
for each index i, value x in nums
    need ← target - x
    if need in seen  // O(1) lookup
        return seen[need], i
    seen[x] ← i`,
    payoff: "An O(n²) \"compare every pair\" becomes one O(n) pass, at the cost of O(n) memory.",
  },
  Strings: {
    idea: "A string is a list of characters, so array moves work on it: count characters in a map, walk two pointers in from the ends, slide a window along it. Most string problems are one of those, plus care with how text is built and compared.",
    signals: [
      "Same letters, anagrams, or the first character that doesn't repeat",
      "Reading the same forwards and backwards (palindromes)",
      "Finding a word or pattern inside a longer text",
      "Splitting text into words, or reading a number out of it",
    ],
    template: `count ← empty map
for each ch in s
    count[ch] ← (count[ch] or 0) + 1
for each index i, value ch in s
    if count[ch] = 1
        return i
return -1`,
    payoff: "Counting first turns \"compare every pair of characters\" (O(n²)) into two passes (O(n)), with at most one entry per different character.",
  },
  Sorting: {
    idea: "Put items in order so equal or related values sit together and binary search, two pointers and merging become possible. Which sort to use depends on the data and on what you need to preserve.",
    signals: [
      "Pairs, duplicates or neighbours are easier to spot in order",
      "You need the kth smallest, a median, or ranks",
      "Merging, scheduling or sweeping over intervals",
      "The input is almost sorted already, or has a small value range",
    ],
    template: `// use your language's built-in sort
sort items  // O(n log n)
sort intervals by end
sort people by score, highest first`,
    payoff: "A comparison sort costs O(n log n) once, and then many questions about the data become O(n) or O(log n).",
  },
  "Two pointers": {
    idea: "Walk two indices through the data, either inward from both ends or one reading and one writing, so each step rules something out for good.",
    signals: [
      "The input is sorted, or sorting it is allowed",
      "You compare a pair and can tell which side to move",
      "You must rearrange in place with O(1) extra space",
      "Palindromes, merging, or squeezing from both ends",
    ],
    template: `lo, hi ← 0, length(nums) - 1
while lo < hi
    s ← nums[lo] + nums[hi]
    if s = target
        return lo, hi
    else if s < target
        lo += 1  // drop nums[lo]
    else
        hi -= 1  // drop nums[hi]`,
    payoff: "Each comparison eliminates one element permanently, so a pair search drops from O(n²) to O(n) with O(1) space.",
  },
  Stack: {
    idea: "Keep unfinished items on a stack: the most recent one is always the next to be resolved.",
    signals: [
      "Matching pairs: brackets, tags, open and close",
      "Undo, nested structure, or evaluating expressions",
      "The newest item cancels or combines with the one before it",
      "A queue or a minimum built out of stacks",
    ],
    template: `stack ← empty stack  // unclosed
for each c in s
    if c opens a pair
        stack.push(c)
    else if stack is empty
        return false
    else if stack.pop() ≠ partner(c)
        return false
return stack is empty`,
    payoff: "The item you need is always on top, so every push, pop and look is O(1), and one pass handles any depth of nesting.",
  },
  "Monotonic stack": {
    idea: "Keep the items still waiting for an answer on a stack in sorted order; each new item settles the ones it beats.",
    signals: [
      "\"The next or previous greater (or smaller) element\" for each position",
      "How long until something bigger arrives, or how far back a run goes",
      "How far each item reaches before a shorter or taller one blocks it: spans, widths, areas",
      "The same question on an array that wraps round",
    ],
    template: `stack ← empty stack  // waiting
for each index i, value x in nums
    while stack not empty and
            nums[stack.top()] < x
        j ← stack.pop()  // x settles j
        answer[j] ← i - j
    stack.push(i)`,
    payoff: "Each item is pushed once and popped once, so \"look ahead from every position\" in O(n²) becomes O(n).",
  },
  "Binary search": {
    idea: "In sorted data, one comparison with the middle rules out half of what's left, so the search shrinks n → n/2 → n/4 → … → 1.",
    signals: [
      "The input is sorted",
      "You're asked for O(log n)",
      "Find a position, a first or last occurrence, or an insertion point",
      "A yes/no condition flips once as the value grows",
    ],
    template: `lo, hi ← 0, length(nums) - 1
while lo ≤ hi
    mid ← floor((lo + hi) / 2)
    if nums[mid] = target
        return mid
    else if nums[mid] < target
        lo ← mid + 1
    else
        hi ← mid - 1
return lo  // insert position`,
    payoff: "About log₂ n comparisons instead of n: 20 checks for a million items.",
  },
  "Sliding window": {
    idea: "Keep a range [left, right] that you grow on the right and shrink on the left, updating its contents incrementally instead of recomputing them.",
    signals: [
      "Longest, shortest or best contiguous subarray or substring",
      "A condition on the window: no repeats, sum at most k, at most k distinct",
      "The brute force tries every start and every end",
    ],
    template: `left ← 0
for each index right, value x in s
    add(x)  // grow
    while not valid()  // shrink
        remove(s[left])
        left += 1
    best ← max(best, right - left + 1)`,
    payoff: "Each element enters and leaves the window at most once, so O(n²) start-and-end pairs become O(n).",
  },
  "Linked lists": {
    idea: "Rewire next pointers instead of copying values, and use a dummy head so the first node needs no special case.",
    signals: [
      "Reverse, merge, reorder or remove nodes",
      "O(1) extra space is required",
      "You need the node before the one you're changing",
    ],
    template: `prev, curr ← none, head
while curr ≠ none
    nxt ← curr.next  // save the rest
    curr.next ← prev  // flip one
    prev, curr ← curr, nxt
return prev`,
    payoff: "Relinking nodes in place takes O(n) time and O(1) space; copying into an array costs O(n) space.",
  },
  Trees: {
    idea: "Solve the left subtree and the right subtree recursively, then combine their answers at the node.",
    signals: ["Depth, height, balance or paths", "Compare, invert or validate a tree", "Level-by-level questions (use BFS instead)"],
    template: `function solve(node)
    if node = none
        return baseCase
    left ← solve(node.left)
    right ← solve(node.right)
    return combine(node, left, right)`,
    payoff: "Each node is visited once: O(n) time, with O(h) stack space for a tree of height h.",
  },
  Tries: {
    idea: "A trie is a tree of letters: each path from the root spells the start of some word, and words that begin the same way share their path. Looking up a word or a prefix takes one step per letter, however many words are stored.",
    signals: [
      "Many words, and questions about their beginnings (prefixes)",
      "Autocomplete, or \"does any word start with …\"",
      "Matching words with wildcards, letter by letter",
      "Searching a grid or text for many words at once",
    ],
    template: `node ← root
for each ch in word
    if ch not in node.children
        node.children[ch] ← new node
    node ← node.children[ch]
node.isEnd ← true`,
    payoff: "A lookup costs O(length of the word), not O(number of words), and shared beginnings are stored only once.",
  },
  Heaps: {
    idea: "A heap always hands you the smallest (or largest) item in O(log n), without sorting everything.",
    signals: ["Top k, kth largest or smallest", "Repeatedly take the best remaining option", "Merging k sorted sources"],
    template: `heap ← empty min-heap
for each x in nums
    heap.push(x)
    if length(heap) > k
        heap.popMin()  // keep k largest
return heap.min()`,
    payoff: "Top k in O(n log k) instead of sorting everything in O(n log n).",
  },
  Backtracking: {
    idea: "Build a candidate one choice at a time, recurse, then undo the choice and try the next.",
    signals: ["Generate all subsets, permutations or combinations", "Place items under constraints", "The answer is a list of every valid arrangement"],
    template: `function backtrack(path, choices)
    if done(path)
        results.push(copy(path))
        return
    for each c in choices
        path.push(c)  // choose
        backtrack(path, next(c))
        path.pop()  // undo`,
    payoff: "Pruning invalid branches early avoids exploring arrangements that can never work.",
  },
  Graphs: {
    idea: "Explore connections with BFS (level by level) or DFS (as deep as possible), marking nodes as visited.",
    signals: ["Grids, networks, dependencies or connections", "Shortest number of steps (BFS)", "Count connected regions"],
    template: `seen ← set {start}
queue ← queue of [start]
while queue not empty
    node ← queue.popFront()
    for each nxt in neighbours(node)
        if nxt not in seen
            seen.add(nxt)
            queue.push(nxt)`,
    payoff: "Every node and edge is handled once: O(V + E).",
  },
  "Union-find": {
    idea: "Keep every item in a group, stored as a tree where each item points towards its group's root. find(x) follows the pointers to the root, which names the group; union(a, b) joins two groups by pointing one root at the other.",
    signals: [
      "Links arrive one by one, and you ask \"are these connected?\"",
      "Counting groups (components) as connections are added",
      "Finding the link that first creates a cycle",
      "Merging things that turn out to be the same",
    ],
    template: `function find(x)
    if parent[x] ≠ x
        parent[x] ← find(parent[x])
    return parent[x]
function union(a, b)
    ra, rb ← find(a), find(b)
    if ra ≠ rb
        parent[rb] ← ra`,
    payoff: "With union by size and path compression, each operation is almost O(1), so n links take about O(n), with no graph search.",
  },
  "Dynamic programming": {
    idea: "Build each answer from smaller answers you've already computed, storing them so nothing is solved twice.",
    signals: ["Count the ways, or find the best value", "The answer for n depends on answers for smaller n", "A recursive solution repeats the same subproblems"],
    template: `dp ← array of n + 1, all base
for i ← 1 to n
    dp[i] ← best(dp[i - 1], dp[i - 2])
return dp[n]`,
    payoff: "Overlapping subproblems are solved once each, turning exponential recursion into polynomial time.",
  },
  "Bit manipulation": {
    idea: "Every whole number is stored as bits, 0s and 1s. Operators like AND, OR, XOR and shifts work on all the bits at once, so questions about parity, powers of two, pairs and missing values often have an O(1)-space answer.",
    signals: [
      "Every value appears twice except one",
      "Powers of two, or counting the 1s in a number",
      "Constant extra space is required where a set would be easy",
      "Small sets of choices that fit in one number's bits",
    ],
    template: `count ← 0
while x > 0
    x ← x & (x - 1)  // drop lowest 1
    count += 1
return count`,
    payoff: "Bit operations take O(1) each and need no extra memory, so a set or map can often be replaced by one number.",
  },
  "Greedy & intervals": {
    idea: "Make the locally best choice at each step when you can show it never rules out the best overall answer.",
    signals: ["Maximise or minimise with one pass", "Intervals to merge, schedule or count", "A running best that can be reset safely"],
    template: `best ← nums[0], cur ← nums[0]
for each x in nums[1..end]
    cur ← max(x, cur + x)
    best ← max(best, cur)
return best`,
    payoff: "One pass, O(n), when the greedy choice is provably safe.",
  },
};
