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
    "Using a Java or C++ int for bounds that must sit beyond every node value (a node can hold the int limit itself); use long, or ±∞ in Python and JavaScript.",
  ],
};
