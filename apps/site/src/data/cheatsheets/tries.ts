import type { PatternSheet } from "./types";

export const tries: PatternSheet = {
  topic: "Tries",
  start: {
    easy: "2185-counting-words-with-a-given-prefix",
    medium: "0208-implement-trie-prefix-tree",
    hard: "0212-word-search-ii",
  },
  terms: [
    { term: "Trie (prefix tree)", meaning: "A tree of characters: each path down from the root spells a prefix, so words that share a start share a path. Pronounced \"try\"." },
    { term: "Node", meaning: "One position in a word. It holds its children (one per next character) and a few facts, such as whether a word ends here." },
    { term: "End-of-word mark", meaning: "A flag on the node where a stored word ends. Without it, \"app\" would look stored just because \"apple\" passes through." },
    { term: "Prefix count", meaning: "How many stored words pass through a node, which is how many words start with the prefix that leads there." },
    { term: "L", meaning: "The length of the word being added or looked up. Each operation costs O(L), however many words are stored." },
    { term: "Binary trie", meaning: "A trie over the bits of numbers (top bit first), with two children, 0 and 1. It answers \"which stored number has the biggest XOR with x?\"" },
  ],
  patterns: [
    {
      id: "trie",
      name: "The basic trie",
      clues: "\"starts with\", \"prefix\", \"autocomplete\", \"dictionary of words\", many lookups that share beginnings",
      how: "To add a word, walk down from the root one character at a time, creating a child when it's missing, and mark the last node as a word's end. A lookup walks the same way: falling off means it's not there.",
      solves: "A trie with insert(word), search(word) (a whole stored word) and startsWith(prefix).",
      cost: "O(L) per call · O(total characters) space",
      code: {
        pseudo: `class Trie
    root ← new node  // node: children, isWord

    function insert(word)
        node ← root
        for each ch in word
            if ch not in node.children
                node.children[ch] ← new node
            node ← node.children[ch]
        node.isWord ← true

    function walk(s)      // the node s leads to
        node ← root
        for each ch in s
            if ch not in node.children
                return none   // fell off
            node ← node.children[ch]
        return node

    function search(word)
        node ← walk(word)
        return node is not none and node.isWord

    function startsWith(prefix)
        return walk(prefix) is not none`,
        py: `class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_word = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
        node.is_word = True

    def walk(self, s):                # the node s leads to
        node = self.root
        for ch in s:
            if ch not in node.children:
                return None           # fell off
            node = node.children[ch]
        return node

    def search(self, word):
        node = self.walk(word)
        return node is not None and node.is_word

    def starts_with(self, prefix):
        return self.walk(prefix) is not None`,
        java: `class Trie {
    class Node {
        Node[] children = new Node[26];        // 'a' to 'z'
        boolean isWord;
    }
    Node root = new Node();

    void insert(String word) {
        Node node = root;
        for (char ch : word.toCharArray()) {
            int c = ch - 'a';
            if (node.children[c] == null) node.children[c] = new Node();
            node = node.children[c];
        }
        node.isWord = true;
    }

    Node walk(String s) {                      // the node s leads to
        Node node = root;
        for (char ch : s.toCharArray()) {
            node = node.children[ch - 'a'];
            if (node == null) return null;     // fell off
        }
        return node;
    }

    boolean search(String word) {
        Node node = walk(word);
        return node != null && node.isWord;
    }

    boolean startsWith(String prefix) {
        return walk(prefix) != null;
    }
}`,
        cpp: `struct TrieNode {
    TrieNode* children[26] = {};               // 'a' to 'z'
    bool isWord = false;
};

class Trie {
    TrieNode* root = new TrieNode();

    TrieNode* walk(const string& s) {          // the node s leads to
        TrieNode* node = root;
        for (char ch : s) {
            node = node->children[ch - 'a'];
            if (!node) return nullptr;         // fell off
        }
        return node;
    }

public:
    void insert(const string& word) {
        TrieNode* node = root;
        for (char ch : word) {
            TrieNode*& next = node->children[ch - 'a'];
            if (!next) next = new TrieNode();
            node = next;
        }
        node->isWord = true;
    }

    bool search(const string& word) {
        TrieNode* node = walk(word);
        return node && node->isWord;
    }

    bool startsWith(const string& prefix) {
        return walk(prefix) != nullptr;
    }
};`,
        js: `class Trie {
  constructor() {
    this.root = { children: {}, isWord: false };
  }

  insert(word) {
    let node = this.root;
    for (const ch of word) {
      node.children[ch] ??= { children: {}, isWord: false };
      node = node.children[ch];
    }
    node.isWord = true;
  }

  walk(s) {                                  // the node s leads to
    let node = this.root;
    for (const ch of s) {
      node = node.children[ch];
      if (!node) return null;                // fell off
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null && node.isWord;
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}`,
      },
      problems: ["0208-implement-trie-prefix-tree", "2185-counting-words-with-a-given-prefix", "0648-replace-words", "1268-search-suggestions-system", "0720-longest-word-in-dictionary"],
    },
    {
      id: "prefix-count",
      name: "Count words through each node",
      clues: "\"how many words start with\", \"sum of prefix scores\", \"longest common prefix between two lists\", numbers attached to prefixes",
      how: "Give every node a count and add 1 to it each time a word passes through. Then a node's count is the number of words starting with its prefix, and walking a word adds up the scores of all its prefixes.",
      solves: "For each word, the sum over all its prefixes of how many words start with that prefix.",
      cost: "O(total characters) time and space",
      code: {
        pseudo: `function prefixScores(words)
    root ← new node   // node: children, count
    for each w in words
        node ← root
        for each ch in w
            if ch not in node.children
                node.children[ch] ← new node
            node ← node.children[ch]
            node.count += 1   // one more word here
    answer ← empty list
    for each w in words
        node ← root
        total ← 0
        for each ch in w
            node ← node.children[ch]
            total += node.count
        answer.push(total)
    return answer`,
        py: `class CountNode:
    def __init__(self):
        self.children = {}
        self.count = 0

def prefix_scores(words):
    root = CountNode()
    for w in words:
        node = root
        for ch in w:
            node = node.children.setdefault(ch, CountNode())
            node.count += 1               # one more word passes here
    answer = []
    for w in words:
        node, total = root, 0
        for ch in w:
            node = node.children[ch]
            total += node.count
        answer.append(total)
    return answer`,
        java: `class CountNode {
    CountNode[] children = new CountNode[26];
    int count;
}

int[] prefixScores(String[] words) {
    CountNode root = new CountNode();
    for (String w : words) {
        CountNode node = root;
        for (char ch : w.toCharArray()) {
            int c = ch - 'a';
            if (node.children[c] == null) node.children[c] = new CountNode();
            node = node.children[c];
            node.count++;                      // one more word passes here
        }
    }
    int[] answer = new int[words.length];
    for (int i = 0; i < words.length; i++) {
        CountNode node = root;
        for (char ch : words[i].toCharArray()) {
            node = node.children[ch - 'a'];
            answer[i] += node.count;
        }
    }
    return answer;
}`,
        cpp: `struct CountNode {
    CountNode* children[26] = {};
    int count = 0;
};

vector<int> prefixScores(const vector<string>& words) {
    CountNode* root = new CountNode();
    for (const string& w : words) {
        CountNode* node = root;
        for (char ch : w) {
            CountNode*& next = node->children[ch - 'a'];
            if (!next) next = new CountNode();
            node = next;
            node->count++;                     // one more word passes here
        }
    }
    vector<int> answer;
    for (const string& w : words) {
        CountNode* node = root;
        int total = 0;
        for (char ch : w) {
            node = node->children[ch - 'a'];
            total += node->count;
        }
        answer.push_back(total);
    }
    return answer;
}`,
        js: `function prefixScores(words) {
  const root = { children: {}, count: 0 };
  for (const w of words) {
    let node = root;
    for (const ch of w) {
      node.children[ch] ??= { children: {}, count: 0 };
      node = node.children[ch];
      node.count++;                          // one more word passes here
    }
  }
  return words.map((w) => {
    let node = root, total = 0;
    for (const ch of w) {
      node = node.children[ch];
      total += node.count;
    }
    return total;
  });
}`,
      },
      problems: ["2416-sum-of-prefix-scores-of-strings", "0677-map-sum-pairs", "3043-find-the-length-of-the-longest-common-prefix"],
    },
    {
      id: "wildcard",
      name: "Wildcard search (branch on '.')",
      clues: "\"'.' matches any letter\", \"search with a wildcard\", \"find words in a grid\" (the grid walk branches the same way)",
      how: "Search recursively with a position in the word. A normal letter follows its one child; a '.' tries every child and succeeds if any of them does. At the end of the word, the node must be a word's end.",
      solves: "A word dictionary with addWord(word) and search(pattern), where '.' in the pattern matches any one letter.",
      cost: "addWord O(L) · search O(L) without dots, up to O(26^dots × L)",
      code: {
        pseudo: `class WordDictionary
    root ← new node  // node: children, isWord

    function addWord(word)
        node ← root
        for each ch in word
            if ch not in node.children
                node.children[ch] ← new node
            node ← node.children[ch]
        node.isWord ← true

    function search(word)
        return match(root, word, 0)

    function match(node, word, i)
        if i = length(word)
            return node.isWord
        ch ← word[i]
        if ch = "."          // try every child
            for each child in node.children
                if match(child, word, i + 1)
                    return true
            return false
        if ch not in node.children
            return false
        return match(node.children[ch], word, i + 1)`,
        py: `class WordNode:
    def __init__(self):
        self.children = {}
        self.is_word = False

class WordDictionary:
    def __init__(self):
        self.root = WordNode()

    def add_word(self, word):
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, WordNode())
        node.is_word = True

    def search(self, word):
        def match(node, i):
            if i == len(word):
                return node.is_word
            if word[i] == ".":            # try every child
                return any(match(c, i + 1) for c in node.children.values())
            nxt = node.children.get(word[i])
            return nxt is not None and match(nxt, i + 1)
        return match(self.root, 0)`,
        java: `class WordDictionary {
    class Node {
        Node[] children = new Node[26];
        boolean isWord;
    }
    Node root = new Node();

    void addWord(String word) {
        Node node = root;
        for (char ch : word.toCharArray()) {
            int c = ch - 'a';
            if (node.children[c] == null) node.children[c] = new Node();
            node = node.children[c];
        }
        node.isWord = true;
    }

    boolean search(String word) {
        return match(root, word, 0);
    }

    boolean match(Node node, String word, int i) {
        if (i == word.length()) return node.isWord;
        char ch = word.charAt(i);
        if (ch == '.') {                       // try every child
            for (Node child : node.children)
                if (child != null && match(child, word, i + 1)) return true;
            return false;
        }
        Node next = node.children[ch - 'a'];
        return next != null && match(next, word, i + 1);
    }
}`,
        cpp: `struct WordNode {
    WordNode* children[26] = {};
    bool isWord = false;
};

class WordDictionary {
    WordNode* root = new WordNode();

    bool match(WordNode* node, const string& word, int i) {
        if (i == (int)word.size()) return node->isWord;
        if (word[i] == '.') {                  // try every child
            for (WordNode* child : node->children)
                if (child && match(child, word, i + 1)) return true;
            return false;
        }
        WordNode* next = node->children[word[i] - 'a'];
        return next && match(next, word, i + 1);
    }

public:
    void addWord(const string& word) {
        WordNode* node = root;
        for (char ch : word) {
            WordNode*& next = node->children[ch - 'a'];
            if (!next) next = new WordNode();
            node = next;
        }
        node->isWord = true;
    }

    bool search(const string& word) {
        return match(root, word, 0);
    }
};`,
        js: `class WordDictionary {
  constructor() {
    this.root = { children: {}, isWord: false };
  }

  addWord(word) {
    let node = this.root;
    for (const ch of word) {
      node.children[ch] ??= { children: {}, isWord: false };
      node = node.children[ch];
    }
    node.isWord = true;
  }

  search(word) {
    const match = (node, i) => {
      if (i === word.length) return node.isWord;
      if (word[i] === ".")                   // try every child
        return Object.values(node.children).some((c) => match(c, i + 1));
      const next = node.children[word[i]];
      return next !== undefined && match(next, i + 1);
    };
    return match(this.root, 0);
  }
}`,
      },
      problems: ["0211-design-add-and-search-words-data-structure", "0212-word-search-ii"],
    },
    {
      id: "binary-trie",
      name: "Binary trie for maximum XOR",
      clues: "\"maximum XOR of two numbers\", \"XOR with an element\", pairing numbers bit by bit",
      how: "Store each number's bits, top bit first, in a trie with children 0 and 1. To find x's best partner, walk down choosing the opposite bit whenever it exists: a 1 in a higher bit beats anything in the lower bits.",
      solves: "The maximum value of a XOR b over all pairs in an array of non-negative numbers (below 2³¹).",
      cost: "O(n × 31) time · O(n × 31) space",
      code: {
        pseudo: `function findMaximumXOR(nums)
    root ← new node   // node: child[0], child[1]
    best ← 0
    for each x in nums
        node ← root          // add x, top bit first
        for b ← 30 down to 0
            bit ← (x >> b) & 1
            if node.child[bit] is none
                node.child[bit] ← new node
            node ← node.child[bit]
        node ← root      // x's best partner so far
        cur ← 0
        for b ← 30 down to 0
            bit ← (x >> b) & 1
            if node.child[1 - bit] is not none
                cur ← cur + (1 << b)  // bit b is 1
                node ← node.child[1 - bit]
            else
                node ← node.child[bit]
        best ← max(best, cur)
    return best`,
        py: `def find_maximum_xor(nums):
    root = [None, None]               # a node is [child0, child1]
    best = 0
    for x in nums:
        node = root                   # add x, top bit first
        for b in range(30, -1, -1):
            bit = (x >> b) & 1
            if node[bit] is None:
                node[bit] = [None, None]
            node = node[bit]
        node, cur = root, 0           # x's best partner so far
        for b in range(30, -1, -1):
            bit = (x >> b) & 1
            if node[1 - bit] is not None:
                cur |= 1 << b         # bit b of the XOR is 1
                node = node[1 - bit]
            else:
                node = node[bit]
        best = max(best, cur)
    return best`,
        java: `class BitNode {
    BitNode[] child = new BitNode[2];
}

int findMaximumXOR(int[] nums) {
    BitNode root = new BitNode();
    int best = 0;
    for (int x : nums) {
        BitNode node = root;                   // add x, top bit first
        for (int b = 30; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (node.child[bit] == null) node.child[bit] = new BitNode();
            node = node.child[bit];
        }
        node = root;                           // x's best partner so far
        int cur = 0;
        for (int b = 30; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (node.child[1 - bit] != null) {
                cur |= 1 << b;                 // bit b of the XOR is 1
                node = node.child[1 - bit];
            } else node = node.child[bit];
        }
        best = Math.max(best, cur);
    }
    return best;
}`,
        cpp: `struct BitNode {
    BitNode* child[2] = {};
};

int findMaximumXOR(const vector<int>& nums) {
    BitNode* root = new BitNode();
    int best = 0;
    for (int x : nums) {
        BitNode* node = root;                  // add x, top bit first
        for (int b = 30; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (!node->child[bit]) node->child[bit] = new BitNode();
            node = node->child[bit];
        }
        node = root;                           // x's best partner so far
        int cur = 0;
        for (int b = 30; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (node->child[1 - bit]) {
                cur |= 1 << b;                 // bit b of the XOR is 1
                node = node->child[1 - bit];
            } else node = node->child[bit];
        }
        best = max(best, cur);
    }
    return best;
}`,
        js: `function findMaximumXOR(nums) {
  const root = [null, null];                 // a node is [child0, child1]
  let best = 0;
  for (const x of nums) {
    let node = root;                         // add x, top bit first
    for (let b = 30; b >= 0; b--) {
      const bit = (x >> b) & 1;
      node[bit] ??= [null, null];
      node = node[bit];
    }
    node = root;                             // x's best partner so far
    let cur = 0;
    for (let b = 30; b >= 0; b--) {
      const bit = (x >> b) & 1;
      if (node[1 - bit]) {
        cur |= 1 << b;                       // bit b of the XOR is 1
        node = node[1 - bit];
      } else node = node[bit];
    }
    best = Math.max(best, cur);
  }
  return best;
}`,
      },
      problems: ["0421-maximum-xor-of-two-numbers-in-an-array", "1707-maximum-xor-with-an-element-from-array"],
    },
  ],
  notFor: [
    "Checking whether whole words exist, with no prefix questions: a hash set is simpler and just as fast.",
    "Matching a pattern inside one long text (substring search): use KMP or rolling hashes from the strings sheet.",
    "Memory-tight inputs with long, unrelated words: a trie stores a node per character, so a sorted list with binary search on prefixes may fit better.",
  ],
  mistakes: [
    "Forgetting the end-of-word mark, so a prefix of a stored word counts as stored (search(\"app\") after only insert(\"apple\")).",
    "Recreating a child that already exists, wiping out the words below it.",
    "Word search II: not removing found words (or pruning empty branches), so the same word is reported twice or the search is slow.",
    "Binary trie: walking bits from the bottom instead of the top, or using too few bits for the input range.",
    "Counting a prefix at the root: the root is the empty prefix, so only count nodes below it.",
  ],
};
