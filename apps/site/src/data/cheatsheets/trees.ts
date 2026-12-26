import type { PatternSheet } from "./types";

const NODE = "a node has val, left and right (LeetCode's TreeNode); none / None / null / nullptr is an empty tree.";

export const trees: PatternSheet = {
  topic: "Trees",
  start: {
    easy: "0104-maximum-depth-of-binary-tree",
    medium: "0102-binary-tree-level-order-traversal",
    hard: "0124-binary-tree-maximum-path-sum",
  },
  terms: [
    { term: "Binary tree", meaning: "Each node has at most two children, left and right. The top node is the root; nodes with no children are leaves." },
    { term: "Depth / height", meaning: "Depth counts nodes from the root down to a node; height counts from a node down to its deepest leaf. The tree's height is its root's height." },
    { term: "Subtree", meaning: "A node together with everything below it. Most tree solutions solve each subtree first, then combine the answers." },
    { term: "DFS orders", meaning: "Preorder visits a node before its children, inorder between them (left, node, right), postorder after them. In a BST, inorder gives the values sorted." },
    { term: "BFS / level order", meaning: "Visit the tree one level at a time with a queue: first the root, then its children, then theirs." },
    { term: "Binary search tree (BST)", meaning: "Every value in a node's left subtree is smaller than it and every value in its right subtree is larger, for every node, not just its children." },
    { term: "Lowest common ancestor (LCA)", meaning: "The deepest node that has both of two given nodes below it (a node counts as below itself)." },
    { term: "Serialize", meaning: "Write a tree out as a string (or list) that holds enough to rebuild the exact same tree, gaps included." },
    { term: "Fenwick tree (binary indexed tree)", meaning: "An array where each slot holds the sum of a block of positions, sized by the slot's lowest 1 bit. Prefix sums and updates both take O(log n)." },
    { term: "Segment tree", meaning: "A tree over an array where each node holds a value (sum, min, max) for a range, split in half at each level. Any range query or update touches O(log n) nodes." },
  ],
  patterns: [
    {
      id: "bottom-up",
      name: "Bottom-up: ask the children, then combine",
      clues: "\"maximum depth\", \"is it balanced\", \"count the nodes\", \"diameter\", anything a node can work out from its children's answers",
      how: "Write a function that returns the answer for one subtree. An empty tree is the base case; otherwise call it on left and right and combine the two answers with this node. Trust the recursion for the children.",
      solves: "The maximum depth of a binary tree (the number of nodes on the longest root-to-leaf path).",
      note: NODE,
      cost: "O(n) time · O(h) stack space, h = the tree's height",
      code: {
        pseudo: `function maxDepth(node)
    if node is none
        return 0              // an empty tree
    left ← maxDepth(node.left)
    right ← maxDepth(node.right)
    return 1 + max(left, right)`,
        py: `def max_depth(node):
    if node is None:
        return 0                          # an empty tree
    left = max_depth(node.left)
    right = max_depth(node.right)
    return 1 + max(left, right)`,
        java: `int maxDepth(TreeNode node) {
    if (node == null) return 0;                // an empty tree
    int left = maxDepth(node.left);
    int right = maxDepth(node.right);
    return 1 + Math.max(left, right);
}`,
        cpp: `int maxDepth(TreeNode* node) {
    if (!node) return 0;                       // an empty tree
    int left = maxDepth(node->left);
    int right = maxDepth(node->right);
    return 1 + max(left, right);
}`,
        js: `function maxDepth(node) {
  if (!node) return 0;                       // an empty tree
  const left = maxDepth(node.left);
  const right = maxDepth(node.right);
  return 1 + Math.max(left, right);
}`,
      },
      problems: ["0104-maximum-depth-of-binary-tree", "0110-balanced-binary-tree", "0543-diameter-of-binary-tree"],
    },
    {
      id: "global-best",
      name: "Return one thing, record another",
      clues: "\"maximum path sum\", \"diameter\", \"longest path\" where the best path can bend through any node",
      how: "A path may bend at a node (down the left, through the node, down the right), but a parent can only extend a straight path. So each call updates a global best with the bent path, and returns only the best straight path down to its parent.",
      solves: "The largest sum of any path between two nodes (values may be negative).",
      note: NODE,
      cost: "O(n) time · O(h) stack space",
      code: {
        pseudo: `function maxPathSum(root)
    best ← -∞
    function down(node)   // best straight path down
        if node is none
            return 0
        left ← max(0, down(node.left))  // drop < 0
        right ← max(0, down(node.right))
        best ← max(best, node.val + left + right)
        return node.val + max(left, right)
    down(root)
    return best`,
        py: `def max_path_sum(root):
    best = float("-inf")
    def down(node):                   # best straight path down
        nonlocal best
        if node is None:
            return 0
        left = max(0, down(node.left))    # drop a negative side
        right = max(0, down(node.right))
        best = max(best, node.val + left + right)   # bend here
        return node.val + max(left, right)
    down(root)
    return best`,
        java: `int best;

int maxPathSum(TreeNode root) {
    best = Integer.MIN_VALUE;
    down(root);
    return best;
}

int down(TreeNode node) {                      // best straight path down
    if (node == null) return 0;
    int left = Math.max(0, down(node.left));   // drop a negative side
    int right = Math.max(0, down(node.right));
    best = Math.max(best, node.val + left + right);   // bend here
    return node.val + Math.max(left, right);
}`,
        cpp: `int maxPathSum(TreeNode* root) {
    int best = INT_MIN;
    function<int(TreeNode*)> down = [&](TreeNode* node) {   // straight path down
        if (!node) return 0;
        int left = max(0, down(node->left));   // drop a negative side
        int right = max(0, down(node->right));
        best = max(best, node->val + left + right);   // bend here
        return node->val + max(left, right);
    };
    down(root);
    return best;
}`,
        js: `function maxPathSum(root) {
  let best = -Infinity;
  const down = (node) => {                   // best straight path down
    if (!node) return 0;
    const left = Math.max(0, down(node.left));   // drop a negative side
    const right = Math.max(0, down(node.right));
    best = Math.max(best, node.val + left + right);   // bend here
    return node.val + Math.max(left, right);
  };
  down(root);
  return best;
}`,
      },
      problems: ["0124-binary-tree-maximum-path-sum", "0543-diameter-of-binary-tree", "0687-longest-univalue-path"],
    },
    {
      id: "tree-dp",
      name: "With or without this node (DP on trees)",
      clues: "\"house robber III\", \"binary tree cameras\", \"no two chosen nodes are parent and child\", the best answer depends on a choice made at each node",
      how: "When a node's choice (take it or not, a camera here or not) limits its children's choices, have each subtree return one answer per choice. The parent combines them: taking a node rules out taking its children, so it adds their \"without\" answers.",
      solves: "House Robber III: the most money from the nodes of a tree if no two chosen nodes are joined by an edge.",
      note: NODE,
      cost: "O(n) time · O(h) stack space",
      code: {
        pseudo: `function rob(root)
    function best(node)  // (with node, without it)
        if node is none
            return (0, 0)
        (lw, lo) ← best(node.left)
        (rw, ro) ← best(node.right)
        take ← node.val + lo + ro  // kids skipped
        skip ← max(lw, lo) + max(rw, ro)
        return (take, skip)
    return the larger of best(root)`,
        py: `def rob(root):
    def best(node):                   # (with this node, without it)
        if node is None:
            return 0, 0
        lw, lo = best(node.left)
        rw, ro = best(node.right)
        take = node.val + lo + ro     # its children must be skipped
        skip = max(lw, lo) + max(rw, ro)
        return take, skip
    return max(best(root))`,
        java: `int rob(TreeNode root) {
    int[] r = best(root);
    return Math.max(r[0], r[1]);
}

int[] best(TreeNode node) {                      // {with this node, without it}
    if (node == null) return new int[] { 0, 0 };
    int[] l = best(node.left), r = best(node.right);
    int take = node.val + l[1] + r[1];           // its children must be skipped
    int skip = Math.max(l[0], l[1]) + Math.max(r[0], r[1]);
    return new int[] { take, skip };
}`,
        cpp: `pair<int, int> best(TreeNode* node) {           // {with this node, without it}
    if (!node) return {0, 0};
    auto [lw, lo] = best(node->left);
    auto [rw, ro] = best(node->right);
    int take = node->val + lo + ro;              // its children must be skipped
    int skip = max(lw, lo) + max(rw, ro);
    return {take, skip};
}

int rob(TreeNode* root) {
    auto [take, skip] = best(root);
    return max(take, skip);
}`,
        js: `function rob(root) {
  const best = (node) => {                       // [with this node, without it]
    if (node === null) return [0, 0];
    const [lw, lo] = best(node.left);
    const [rw, ro] = best(node.right);
    const take = node.val + lo + ro;             // its children must be skipped
    const skip = Math.max(lw, lo) + Math.max(rw, ro);
    return [take, skip];
  };
  return Math.max(...best(root));
}`,
      },
      problems: ["0337-house-robber-iii", "0968-binary-tree-cameras"],
    },
    {
      id: "top-down",
      name: "Top-down: pass what you know to the children",
      clues: "\"root-to-leaf path\", \"path sum\", \"good nodes\" (nothing bigger above it), the answer at a node depends on its ancestors",
      how: "Add a parameter carrying what the path so far tells you (the running sum, the largest value above). Each call updates it with its own node and hands it down; leaves or every node check the condition.",
      solves: "Count the good nodes: those with no larger value on the path from the root to them.",
      note: NODE,
      cost: "O(n) time · O(h) stack space",
      code: {
        pseudo: `function goodNodes(root)
    return count(root, -∞)

function count(node, maxAbove)
    if node is none
        return 0
    good ← 1 if node.val ≥ maxAbove else 0
    m ← max(maxAbove, node.val)  // pass it down
    return good + count(node.left, m)
                + count(node.right, m)`,
        py: `def good_nodes(root):
    def count(node, max_above):
        if node is None:
            return 0
        good = 1 if node.val >= max_above else 0
        m = max(max_above, node.val)      # pass it down
        return good + count(node.left, m) + count(node.right, m)
    return count(root, float("-inf"))`,
        java: `int goodNodes(TreeNode root) {
    return count(root, Integer.MIN_VALUE);
}

int count(TreeNode node, int maxAbove) {
    if (node == null) return 0;
    int good = node.val >= maxAbove ? 1 : 0;
    int m = Math.max(maxAbove, node.val);      // pass it down
    return good + count(node.left, m) + count(node.right, m);
}`,
        cpp: `int count(TreeNode* node, int maxAbove) {
    if (!node) return 0;
    int good = node->val >= maxAbove ? 1 : 0;
    int m = max(maxAbove, node->val);          // pass it down
    return good + count(node->left, m) + count(node->right, m);
}

int goodNodes(TreeNode* root) {
    return count(root, INT_MIN);
}`,
        js: `function goodNodes(root) {
  const count = (node, maxAbove) => {
    if (!node) return 0;
    const good = node.val >= maxAbove ? 1 : 0;
    const m = Math.max(maxAbove, node.val);  // pass it down
    return good + count(node.left, m) + count(node.right, m);
  };
  return count(root, -Infinity);
}`,
      },
      problems: ["1448-count-good-nodes-in-binary-tree", "0112-path-sum", "0129-sum-root-to-leaf-numbers"],
    },
    {
      id: "level-order",
      name: "Level by level (BFS)",
      clues: "\"level order\", \"each level\", \"right side view\", \"average of each level\", \"zigzag\", \"minimum depth\"",
      how: "Start a queue with the root. Each round, note how many nodes are in the queue: exactly that many belong to the current level. Take them out, record them, and queue their children for the next round.",
      solves: "The values of each level, top to bottom, left to right.",
      note: NODE,
      cost: "O(n) time · O(w) space, w = the widest level",
      code: {
        pseudo: `function levelOrder(root)
    levels ← empty list
    if root is none
        return levels
    q ← queue of [root]
    while q not empty
        level ← empty list
        repeat length(q) times  // this level only
            node ← q.popFront()
            level.push(node.val)
            if node.left is not none
                q.push(node.left)
            if node.right is not none
                q.push(node.right)
        levels.push(level)
    return levels`,
        py: `from collections import deque

def level_order(root):
    levels = []
    q = deque([root] if root else [])
    while q:
        level = []
        for _ in range(len(q)):           # this level only
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        levels.append(level)
    return levels`,
        java: `List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> levels = new ArrayList<>();
    Deque<TreeNode> q = new ArrayDeque<>();
    if (root != null) q.add(root);
    while (!q.isEmpty()) {
        List<Integer> level = new ArrayList<>();
        for (int k = q.size(); k > 0; k--) {   // this level only
            TreeNode node = q.poll();
            level.add(node.val);
            if (node.left != null) q.add(node.left);
            if (node.right != null) q.add(node.right);
        }
        levels.add(level);
    }
    return levels;
}`,
        cpp: `vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> levels;
    queue<TreeNode*> q;
    if (root) q.push(root);
    while (!q.empty()) {
        vector<int> level;
        for (int k = q.size(); k > 0; k--) {   // this level only
            TreeNode* node = q.front(); q.pop();
            level.push_back(node->val);
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        levels.push_back(level);
    }
    return levels;
}`,
        js: `function levelOrder(root) {
  const levels = [];
  let q = root ? [root] : [];
  while (q.length) {
    const next = [];                         // the level below
    levels.push(q.map((node) => node.val));
    for (const node of q) {
      if (node.left) next.push(node.left);
      if (node.right) next.push(node.right);
    }
    q = next;
  }
  return levels;
}`,
      },
      problems: ["0102-binary-tree-level-order-traversal", "0199-binary-tree-right-side-view", "0637-average-of-levels-in-binary-tree", "0103-binary-tree-zigzag-level-order-traversal"],
    },
    {
      id: "bst-bounds",
      name: "BST: carry the allowed range",
      clues: "\"validate a BST\", \"kth smallest in a BST\", \"closest value\", the tree is a binary search tree",
      how: "Every node must sit inside a range set by its ancestors: going left, the node's value becomes the new upper bound; going right, the new lower bound. Checking only a node against its children misses a grandchild on the wrong side.",
      solves: "Is this binary tree a valid BST (values strictly increasing in order)?",
      note: NODE,
      cost: "O(n) time · O(h) stack space",
      code: {
        pseudo: `function isValidBST(root)
    return check(root, -∞, +∞)

function check(node, low, high)
    if node is none
        return true
    if node.val ≤ low or node.val ≥ high
        return false          // outside its range
    return check(node.left, low, node.val)
       and check(node.right, node.val, high)`,
        py: `def is_valid_bst(root):
    def check(node, low, high):
        if node is None:
            return True
        if not low < node.val < high:
            return False              # outside its range
        return (check(node.left, low, node.val)
                and check(node.right, node.val, high))
    return check(root, float("-inf"), float("inf"))`,
        java: `boolean isValidBST(TreeNode root) {
    return check(root, Long.MIN_VALUE, Long.MAX_VALUE);
}

boolean check(TreeNode node, long low, long high) {
    if (node == null) return true;
    if (node.val <= low || node.val >= high) return false;   // outside its range
    return check(node.left, low, node.val) && check(node.right, node.val, high);
}`,
        cpp: `bool check(TreeNode* node, long long low, long long high) {
    if (!node) return true;
    if (node->val <= low || node->val >= high) return false;   // outside its range
    return check(node->left, low, node->val) && check(node->right, node->val, high);
}

bool isValidBST(TreeNode* root) {
    return check(root, LLONG_MIN, LLONG_MAX);
}`,
        js: `function isValidBST(root) {
  const check = (node, low, high) => {
    if (!node) return true;
    if (node.val <= low || node.val >= high) return false;   // outside its range
    return check(node.left, low, node.val) && check(node.right, node.val, high);
  };
  return check(root, -Infinity, Infinity);
}`,
      },
      problems: ["0098-validate-binary-search-tree", "0230-kth-smallest-element-in-a-bst", "0530-minimum-absolute-difference-in-bst"],
    },
    {
      id: "inorder",
      name: "BST in order (a stack walk)",
      clues: "\"kth smallest in a BST\", \"BST iterator\", \"two nodes were swapped by mistake\", \"minimum difference in a BST\", the BST's values in sorted order",
      how: "In a BST the in-order walk (left, node, right) meets the values in increasing order. With a stack: go left as far as you can, pop the next node, then turn to its right subtree. You can stop as soon as you have what you need: the kth pop is the kth smallest.",
      solves: "The kth smallest value in a BST (1 ≤ k ≤ the number of nodes).",
      note: NODE,
      cost: "O(h + k) time · O(h) space",
      code: {
        pseudo: `function kthSmallest(root, k)
    stack ← empty stack, node ← root
    while true
        while node ≠ none   // go left first
            stack.push(node)
            node ← node.left
        node ← stack.pop()  // the next in order
        k -= 1
        if k = 0
            return node.val
        node ← node.right`,
        py: `def kth_smallest(root, k):           # 1 <= k <= number of nodes
    stack, node = [], root
    while True:
        while node:                   # go left as far as possible
            stack.append(node)
            node = node.left
        node = stack.pop()            # the next value in order
        k -= 1
        if k == 0:
            return node.val
        node = node.right`,
        java: `int kthSmallest(TreeNode root, int k) {          // 1 <= k <= n
    ArrayDeque<TreeNode> stack = new ArrayDeque<>();
    TreeNode node = root;
    while (true) {
        while (node != null) { stack.push(node); node = node.left; }  // go left
        node = stack.pop();                      // the next value in order
        if (--k == 0) return node.val;
        node = node.right;
    }
}`,
        cpp: `int kthSmallest(TreeNode* root, int k) {         // 1 <= k <= n
    vector<TreeNode*> stack;
    TreeNode* node = root;
    while (true) {
        while (node) { stack.push_back(node); node = node->left; }  // go left
        node = stack.back(); stack.pop_back();   // the next value in order
        if (--k == 0) return node->val;
        node = node->right;
    }
}`,
        js: `function kthSmallest(root, k) {                // 1 <= k <= n
  const stack = [];
  let node = root;
  while (true) {
    while (node !== null) { stack.push(node); node = node.left; }  // go left
    node = stack.pop();                          // the next value in order
    if (--k === 0) return node.val;
    node = node.right;
  }
}`,
      },
      problems: ["0094-binary-tree-inorder-traversal", "0230-kth-smallest-element-in-a-bst", "0501-find-mode-in-binary-search-tree", "0173-binary-search-tree-iterator", "0099-recover-binary-search-tree"],
    },
    {
      id: "lca",
      name: "Lowest common ancestor",
      clues: "\"lowest common ancestor\", \"the first node both are under\", \"distance between two nodes\"",
      how: "Search both subtrees for p or q. If each side finds one, this node is where their paths split: it's the answer. If only one side finds something, pass that up. A node that is p or q returns itself straight away.",
      solves: "The lowest common ancestor of two nodes p and q that are both in the tree.",
      note: NODE,
      cost: "O(n) time · O(h) stack space",
      code: {
        pseudo: `function lca(node, p, q)
    if node is none or node = p or node = q
        return node
    left ← lca(node.left, p, q)
    right ← lca(node.right, p, q)
    if left is not none and right is not none
        return node     // p and q split here
    if left is not none
        return left
    return right`,
        py: `def lca(node, p, q):
    if node is None or node is p or node is q:
        return node
    left = lca(node.left, p, q)
    right = lca(node.right, p, q)
    if left and right:
        return node                   # p and q split here
    return left or right`,
        java: `TreeNode lca(TreeNode node, TreeNode p, TreeNode q) {
    if (node == null || node == p || node == q) return node;
    TreeNode left = lca(node.left, p, q);
    TreeNode right = lca(node.right, p, q);
    if (left != null && right != null) return node;   // p and q split here
    return left != null ? left : right;
}`,
        cpp: `TreeNode* lca(TreeNode* node, TreeNode* p, TreeNode* q) {
    if (!node || node == p || node == q) return node;
    TreeNode* left = lca(node->left, p, q);
    TreeNode* right = lca(node->right, p, q);
    if (left && right) return node;            // p and q split here
    return left ? left : right;
}`,
        js: `function lca(node, p, q) {
  if (!node || node === p || node === q) return node;
  const left = lca(node.left, p, q);
  const right = lca(node.right, p, q);
  if (left && right) return node;            // p and q split here
  return left ?? right;
}`,
      },
      problems: ["0236-lowest-common-ancestor-of-a-binary-tree", "0235-lowest-common-ancestor-of-a-binary-search-tree"],
    },
    {
      id: "build",
      name: "Rebuild a tree from two traversals",
      clues: "\"construct from preorder and inorder\", \"from inorder and postorder\", \"from preorder and postorder\", \"build a BST from its preorder\"",
      how: "Preorder lists each root before its subtrees, so the next preorder value is the root of the part being built. Its position in inorder splits that part: everything to its left is the left subtree, everything to its right the right one. A map from value to inorder position makes each split O(1). Build the left side first, because preorder lists it first.",
      solves: "Build the tree from its preorder and inorder lists (all values distinct).",
      note: NODE,
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function buildTree(preorder, inorder)
    where ← map value → its index in inorder
    next ← 0           // the next root in preorder
    function build(lo, hi)  // inorder[lo..hi]
        if lo > hi
            return none
        val ← preorder[next]
        next += 1
        node ← new node(val)
        mid ← where[val]
        node.left ← build(lo, mid - 1)
        node.right ← build(mid + 1, hi)
        return node
    return build(0, n - 1)`,
        py: `def build_tree(preorder, inorder):    # values are distinct
    where = {v: i for i, v in enumerate(inorder)}
    nxt = 0                           # the next root in preorder
    def build(lo, hi):                # builds inorder[lo..hi]
        nonlocal nxt
        if lo > hi:
            return None
        val = preorder[nxt]
        nxt += 1
        node = TreeNode(val)
        mid = where[val]
        node.left = build(lo, mid - 1)
        node.right = build(mid + 1, hi)
        return node
    return build(0, len(inorder) - 1)`,
        java: `TreeNode buildTree(int[] preorder, int[] inorder) {   // distinct values
    Map<Integer, Integer> where = new HashMap<>();
    for (int i = 0; i < inorder.length; i++) where.put(inorder[i], i);
    return build(preorder, where, new int[] { 0 }, 0, inorder.length - 1);
}

TreeNode build(int[] preorder, Map<Integer, Integer> where, int[] next, int lo, int hi) {
    if (lo > hi) return null;                    // builds inorder[lo..hi]
    int val = preorder[next[0]++];               // the next root in preorder
    TreeNode node = new TreeNode(val);
    int mid = where.get(val);
    node.left = build(preorder, where, next, lo, mid - 1);
    node.right = build(preorder, where, next, mid + 1, hi);
    return node;
}`,
        cpp: `TreeNode* build(const vector<int>& preorder, unordered_map<int, int>& where,
                int& next, int lo, int hi) {     // builds inorder[lo..hi]
    if (lo > hi) return nullptr;
    int val = preorder[next++];                  // the next root in preorder
    TreeNode* node = new TreeNode(val);
    int mid = where[val];
    node->left = build(preorder, where, next, lo, mid - 1);
    node->right = build(preorder, where, next, mid + 1, hi);
    return node;
}

TreeNode* buildTree(const vector<int>& preorder, const vector<int>& inorder) {
    unordered_map<int, int> where;               // values are distinct
    for (int i = 0; i < (int)inorder.size(); i++) where[inorder[i]] = i;
    int next = 0;
    return build(preorder, where, next, 0, (int)inorder.size() - 1);
}`,
        js: `function buildTree(preorder, inorder) {        // values are distinct
  const where = new Map(inorder.map((v, i) => [v, i]));
  let next = 0;                                  // the next root in preorder
  const build = (lo, hi) => {                    // builds inorder[lo..hi]
    if (lo > hi) return null;
    const val = preorder[next++];
    const node = new TreeNode(val);
    const mid = where.get(val);
    node.left = build(lo, mid - 1);
    node.right = build(mid + 1, hi);
    return node;
  };
  return build(0, inorder.length - 1);
}`,
      },
      problems: ["0105-construct-binary-tree-from-preorder-and-inorder-traversal", "0106-construct-binary-tree-from-inorder-and-postorder-traversal", "1008-construct-binary-search-tree-from-preorder-traversal", "0889-construct-binary-tree-from-preorder-and-postorder-traversal"],
    },
    {
      id: "serialize",
      name: "Write a tree out and read it back",
      clues: "\"serialize and deserialize\", \"encode a tree as a string\", \"find duplicate subtrees\", comparing tree shapes by a key",
      how: "Write the tree in preorder, with a marker (#) for every missing child. The markers pin down the shape exactly, so reading the tokens back in the same order, with the same recursion, rebuilds the same tree. The same strings work as keys for spotting equal subtrees.",
      solves: "Turn a tree into a string and back into an identical tree.",
      note: NODE,
      cost: "O(n) time · O(n) space for each direction",
      code: {
        pseudo: `function serialize(root)
    out ← empty list
    function walk(node)    // preorder
        if node is none
            out.push("#")  // mark the gap
            return
        out.push(node.val)
        walk(node.left)
        walk(node.right)
    walk(root)
    return out joined with ","

function deserialize(data)
    tokens ← data split on ","
    i ← 0
    function read()        // the same preorder
        t ← tokens[i]
        i += 1
        if t = "#"
            return none
        node ← new node(t as a number)
        node.left ← read()
        node.right ← read()
        return node
    return read()`,
        py: `def serialize(root):
    out = []
    def walk(node):                   # preorder, "#" for a gap
        if node is None:
            out.append("#")
            return
        out.append(str(node.val))
        walk(node.left)
        walk(node.right)
    walk(root)
    return ",".join(out)

def deserialize(data):
    tokens = iter(data.split(","))
    def read():                       # the same preorder
        t = next(tokens)
        if t == "#":
            return None
        node = TreeNode(int(t))
        node.left = read()
        node.right = read()
        return node
    return read()`,
        java: `String serialize(TreeNode root) {
    StringBuilder out = new StringBuilder();
    walk(root, out);
    return out.toString();
}

void walk(TreeNode node, StringBuilder out) {    // preorder, "#" for a gap
    if (out.length() > 0) out.append(',');
    if (node == null) { out.append('#'); return; }
    out.append(node.val);
    walk(node.left, out);
    walk(node.right, out);
}

TreeNode deserialize(String data) {
    return read(data.split(","), new int[] { 0 });
}

TreeNode read(String[] tokens, int[] i) {        // the same preorder
    String t = tokens[i[0]++];
    if (t.equals("#")) return null;
    TreeNode node = new TreeNode(Integer.parseInt(t));
    node.left = read(tokens, i);
    node.right = read(tokens, i);
    return node;
}`,
        cpp: `void walk(TreeNode* node, string& out) {         // preorder, "#" for a gap
    if (!out.empty()) out += ',';
    if (!node) { out += '#'; return; }
    out += to_string(node->val);
    walk(node->left, out);
    walk(node->right, out);
}

string serialize(TreeNode* root) {
    string out;
    walk(root, out);
    return out;
}

TreeNode* readTree(const vector<string>& tokens, size_t& i) {  // same preorder
    const string& t = tokens[i++];
    if (t == "#") return nullptr;
    TreeNode* node = new TreeNode(stoi(t));
    node->left = readTree(tokens, i);
    node->right = readTree(tokens, i);
    return node;
}

TreeNode* deserialize(const string& data) {
    vector<string> tokens;
    stringstream ss(data);
    for (string t; getline(ss, t, ',');) tokens.push_back(t);
    size_t i = 0;
    return readTree(tokens, i);
}`,
        js: `function serialize(root) {
  const out = [];
  const walk = (node) => {                       // preorder, "#" for a gap
    if (node === null) { out.push("#"); return; }
    out.push(node.val);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return out.join(",");
}

function deserialize(data) {
  const tokens = data.split(",");
  let i = 0;
  const read = () => {                           // the same preorder
    const t = tokens[i++];
    if (t === "#") return null;
    const node = new TreeNode(Number(t));
    node.left = read();
    node.right = read();
    return node;
  };
  return read();
}`,
      },
      problems: ["0297-serialize-and-deserialize-binary-tree", "0449-serialize-and-deserialize-bst"],
    },
    {
      id: "fenwick",
      name: "Range sums that change (Fenwick tree)",
      clues: "\"range sum query, mutable\", \"update a value, then ask for a sum\", \"count smaller numbers after self\", \"reverse pairs\", prefix sums that keep changing",
      how: "tree[j] holds the sum of a block of positions ending at j, as long as j's lowest 1 bit. A prefix sum adds up O(log n) blocks, dropping the lowest bit of j each time; an update fixes the O(log n) blocks that cover a position, adding the lowest bit each time. A segment tree does the same job for minimums, maximums or any value that combines, with about twice the code.",
      solves: "Range Sum Query, Mutable: set nums[i] to a new value, and ask for the sum of nums[l..r], both many times.",
      note: "Positions in tree are 1-based: nums[i] lives at i + 1. j & −j is j's lowest 1 bit (see the bit manipulation sheet).",
      cost: "O(n log n) to build, O(log n) per update or query · O(n) space",
      code: {
        pseudo: `class NumArray(nums)
    tree ← array of n + 1, all 0  // 1-based
    a ← array of n, all 0         // current values
    for i ← 0 to n - 1
        update(i, nums[i])

    function update(i, val)  // nums[i] becomes val
        delta ← val - a[i]
        a[i] ← val
        j ← i + 1
        while j ≤ n
            tree[j] += delta
            j += j & (-j)  // the next block over i

    function prefix(j)       // nums[0..j - 1]
        total ← 0
        while j > 0
            total += tree[j]
            j -= j & (-j)  // drop the lowest 1 bit
        return total

    function sumRange(l, r)
        return prefix(r + 1) - prefix(l)`,
        py: `class NumArray:
    def __init__(self, nums):
        self.n = len(nums)
        self.tree = [0] * (self.n + 1)    # 1-based blocks
        self.a = [0] * self.n             # the current values
        for i, x in enumerate(nums):
            self.update(i, x)

    def update(self, i, val):         # nums[i] becomes val
        delta = val - self.a[i]
        self.a[i] = val
        j = i + 1
        while j <= self.n:
            self.tree[j] += delta
            j += j & -j               # the next block over i

    def prefix(self, j):              # sum of nums[0..j - 1]
        total = 0
        while j > 0:
            total += self.tree[j]
            j -= j & -j               # drop the lowest 1 bit
        return total

    def sum_range(self, l, r):
        return self.prefix(r + 1) - self.prefix(l)`,
        java: `class NumArray {
    private final int n;
    private final int[] tree, a;                 // 1-based blocks, current values

    NumArray(int[] nums) {
        n = nums.length;
        tree = new int[n + 1];
        a = new int[n];
        for (int i = 0; i < n; i++) update(i, nums[i]);
    }

    void update(int i, int val) {                // nums[i] becomes val
        int delta = val - a[i];
        a[i] = val;
        for (int j = i + 1; j <= n; j += j & -j) tree[j] += delta;
    }

    int prefix(int j) {                          // sum of nums[0..j - 1]
        int total = 0;
        for (; j > 0; j -= j & -j) total += tree[j];  // drop the lowest 1 bit
        return total;
    }

    int sumRange(int l, int r) { return prefix(r + 1) - prefix(l); }
}`,
        cpp: `class NumArray {
    int n;
    vector<int> tree, a;                         // 1-based blocks, current values
public:
    NumArray(const vector<int>& nums) : n(nums.size()), tree(n + 1, 0), a(n, 0) {
        for (int i = 0; i < n; i++) update(i, nums[i]);
    }

    void update(int i, int val) {                // nums[i] becomes val
        int delta = val - a[i];
        a[i] = val;
        for (int j = i + 1; j <= n; j += j & -j) tree[j] += delta;
    }

    int prefix(int j) {                          // sum of nums[0..j - 1]
        int total = 0;
        for (; j > 0; j -= j & -j) total += tree[j];  // drop the lowest 1 bit
        return total;
    }

    int sumRange(int l, int r) { return prefix(r + 1) - prefix(l); }
};`,
        js: `class NumArray {
  constructor(nums) {
    this.n = nums.length;
    this.tree = new Array(this.n + 1).fill(0);   // 1-based blocks
    this.a = new Array(this.n).fill(0);          // the current values
    nums.forEach((x, i) => this.update(i, x));
  }

  update(i, val) {                               // nums[i] becomes val
    const delta = val - this.a[i];
    this.a[i] = val;
    for (let j = i + 1; j <= this.n; j += j & -j) this.tree[j] += delta;
  }

  prefix(j) {                                    // sum of nums[0..j - 1]
    let total = 0;
    for (; j > 0; j -= j & -j) total += this.tree[j];  // drop the lowest 1 bit
    return total;
  }

  sumRange(l, r) { return this.prefix(r + 1) - this.prefix(l); }
}`,
      },
      problems: ["0307-range-sum-query-mutable", "0315-count-of-smaller-numbers-after-self", "0493-reverse-pairs"],
    },
  ],
  notFor: [
    "Very deep trees (a long chain of 10⁵ nodes) in a language with a small call stack: switch the recursion to an explicit stack or a BFS.",
    "Graphs with cycles or shared children: a tree walk would loop or count twice; track visited nodes (see the graphs sheet).",
    "Finding a value in a plain binary tree: without the BST order there is no shortcut, so it's an O(n) search.",
  ],
  mistakes: [
    "Forgetting the empty-tree base case, or returning the wrong value for it (0 for a sum or depth, true for a check).",
    "Validating a BST by comparing each node with its children only; the whole range from the ancestors matters.",
    "Max path sum: returning the bent path to the parent, or keeping a negative side instead of dropping it with max(0, …).",
    "Level order: reading the queue's length inside the loop while children are being added, mixing two levels.",
    "DP on trees: returning only the best answer from a subtree, when the parent needs to know whether the child itself was taken.",
    "Rebuilding from traversals: building the right subtree before the left one while reading preorder, or searching inorder for the root each time (O(n²)).",
    "Serializing without markers for missing children: different trees then give the same string.",
    "Fenwick tree: starting at index 0 (j & −j is 0, so the loop never moves) instead of the 1-based i + 1.",
    "Using a Java or C++ int for bounds that must sit beyond every node value (a node can hold the int limit itself); use long, or ±∞ in Python and JavaScript.",
  ],
};
