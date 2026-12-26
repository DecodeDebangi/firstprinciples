import type { PatternSheet } from "./types";

const NODE = "a node has val and next (LeetCode's ListNode); none / None / null / nullptr ends the list.";

export const linkedLists: PatternSheet = {
  topic: "Linked lists",
  start: {
    easy: "0206-reverse-linked-list",
    medium: "0019-remove-nth-node-from-end-of-list",
    hard: "0025-reverse-nodes-in-k-group",
  },
  terms: [
    { term: "Node", meaning: "One box in the chain: a value (val) and a pointer to the next box (next)." },
    { term: "Head / tail", meaning: "The first node, which is how you hold the list, and the last node, whose next is none." },
    { term: "Pointer", meaning: "A variable that refers to a node. Moving a pointer (cur ← cur.next) walks the list; changing a node's next rewires it." },
    { term: "Dummy node", meaning: "A spare node placed before the head, so the first real node is handled like every other one. Return dummy.next at the end." },
    { term: "In place", meaning: "Rewiring the existing nodes instead of building new ones: O(1) extra space." },
    { term: "Fast & slow pointers", meaning: "Two pointers from the head, one moving two steps per turn and one moving one. When fast reaches the end, slow is in the middle; if they ever meet, the list has a cycle." },
    { term: "Cycle", meaning: "Some node's next points back to an earlier node, so walking never reaches none." },
    { term: "Gap", meaning: "Two pointers kept exactly n nodes apart. When the front one reaches the end, the back one is n from the end." },
    { term: "Doubly linked list", meaning: "Each node also points back to the one before it (prev), so a node can be unhooked in O(1) once you hold it, without walking from the head." },
  ],
  patterns: [
    {
      id: "dummy",
      name: "Dummy node (build or edit a list)",
      clues: "\"merge\", \"remove all nodes that…\", \"add two numbers\", anything that might change or replace the head",
      how: "Start from a dummy node and keep a pointer to the last node of the result. Attach nodes to it one at a time. The real list starts at dummy.next, so an empty or changed head needs no special case.",
      solves: "Merge two sorted lists into one sorted list.",
      note: NODE,
      cost: "O(n + m) time · O(1) extra space",
      code: {
        pseudo: `function merge(a, b)
    dummy ← new node, tail ← dummy
    while a ≠ none and b ≠ none
        if a.val ≤ b.val
            tail.next ← a, a ← a.next
        else
            tail.next ← b, b ← b.next
        tail ← tail.next
    if a ≠ none
        tail.next ← a  // the rest is sorted
    else
        tail.next ← b
    return dummy.next`,
        py: `def merge(a, b):
    dummy = tail = ListNode(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b          # the rest is sorted already
    return dummy.next`,
        java: `ListNode merge(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;   // the rest is sorted already
    return dummy.next;
}`,
        cpp: `ListNode* merge(ListNode* a, ListNode* b) {
    ListNode dummy(0);
    ListNode* tail = &dummy;
    while (a && b) {
        if (a->val <= b->val) { tail->next = a; a = a->next; }
        else { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;          // the rest is sorted already
    return dummy.next;
}`,
        js: `function merge(a, b) {
  const dummy = new ListNode(0);
  let tail = dummy;
  while (a && b) {
    if (a.val <= b.val) { tail.next = a; a = a.next; }
    else { tail.next = b; b = b.next; }
    tail = tail.next;
  }
  tail.next = a ?? b;                 // the rest is sorted already
  return dummy.next;
}`,
      },
      problems: ["0021-merge-two-sorted-lists", "0203-remove-linked-list-elements", "0002-add-two-numbers"],
    },
    {
      id: "reverse",
      name: "Reverse in place",
      clues: "\"reverse\", \"in groups of k\", \"between positions left and right\", reading a list backwards",
      how: "Walk with prev and cur. Save cur.next first, point cur back at prev, then step both forward. At the end prev is the new head.",
      solves: "Reverse the whole list and return its new head.",
      note: NODE,
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function reverseList(head)
    prev ← none, cur ← head
    while cur ≠ none
        nxt ← cur.next   // save before rewiring
        cur.next ← prev
        prev ← cur
        cur ← nxt
    return prev`,
        py: `def reverse_list(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next          # save before rewiring
        cur.next = prev
        prev, cur = cur, nxt
    return prev`,
        java: `ListNode reverseList(ListNode head) {
    ListNode prev = null, cur = head;
    while (cur != null) {
        ListNode nxt = cur.next;   // save before rewiring
        cur.next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}`,
        cpp: `ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *cur = head;
    while (cur) {
        ListNode* nxt = cur->next;  // save before rewiring
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}`,
        js: `function reverseList(head) {
  let prev = null, cur = head;
  while (cur) {
    const nxt = cur.next;            // save before rewiring
    cur.next = prev;
    prev = cur;
    cur = nxt;
  }
  return prev;
}`,
      },
      problems: ["0206-reverse-linked-list", "0092-reverse-linked-list-ii", "0025-reverse-nodes-in-k-group"],
    },
    {
      id: "fast-slow",
      name: "Fast & slow pointers",
      clues: "\"middle of the list\", \"is there a cycle\", \"where does the cycle start\", one pass with no length known",
      how: "Move slow one step and fast two. When fast runs out, slow is at the middle. For a cycle, stop when they meet: a list without a cycle lets fast reach none.",
      solves: "Find the middle node (the second of the two middles when the length is even).",
      note: NODE,
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function middle(head)
    slow ← head, fast ← head
    while fast ≠ none and fast.next ≠ none
        slow ← slow.next        // 1 step
        fast ← fast.next.next   // 2 steps
        // a cycle: slow = fast at some point
    return slow`,
        py: `def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next            # 1 step
        fast = fast.next.next       # 2 steps
        # a cycle: slow is fast at some point
    return slow`,
        java: `ListNode middle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;           // 1 step
        fast = fast.next.next;      // 2 steps
        // a cycle: slow == fast at some point
    }
    return slow;
}`,
        cpp: `ListNode* middle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;          // 1 step
        fast = fast->next->next;    // 2 steps
        // a cycle: slow == fast at some point
    }
    return slow;
}`,
        js: `function middle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;                // 1 step
    fast = fast.next.next;           // 2 steps
    // a cycle: slow === fast at some point
  }
  return slow;
}`,
      },
      problems: ["0876-middle-of-the-linked-list", "0141-linked-list-cycle", "0142-linked-list-cycle-ii"],
    },
    {
      id: "cycle-start",
      name: "Where the cycle starts (Floyd, phase two)",
      clues: "\"where does the cycle begin\", \"linked list cycle II\", \"find the duplicate number\" (each value points to the next index), O(1) extra space",
      how: "Phase one is fast & slow: if there's a loop they meet inside it. Phase two: start a new pointer at the head and move it and slow one step at a time; they meet exactly at the loop's first node. That works because the head is as far from the loop's start as the meeting point is, going forward round the loop (give or take whole laps).",
      solves: "The node where the list's cycle starts, or none if the list has no cycle.",
      note: NODE,
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function cycleStart(head)
    slow ← head, fast ← head
    while fast ≠ none and fast.next ≠ none
        slow ← slow.next
        fast ← fast.next.next
        if slow = fast       // they met in the loop
            p ← head
            while p ≠ slow   // both at one step
                p ← p.next
                slow ← slow.next
            return p         // the loop's start
    return none   // fast fell off: no loop`,
        py: `def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:              # they met inside the loop
            p = head
            while p is not slow:      # both move one step at a time
                p, slow = p.next, slow.next
            return p                  # the loop's first node
    return None                       # fast fell off: no loop`,
        java: `ListNode cycleStart(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {                      // they met inside the loop
            ListNode p = head;
            while (p != slow) { p = p.next; slow = slow.next; }  // one step each
            return p;                            // the loop's first node
        }
    }
    return null;                                 // fast fell off: no loop
}`,
        cpp: `ListNode* cycleStart(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {                      // they met inside the loop
            ListNode* p = head;
            while (p != slow) { p = p->next; slow = slow->next; }  // one step each
            return p;                            // the loop's first node
        }
    }
    return nullptr;                              // fast fell off: no loop
}`,
        js: `function cycleStart(head) {
  let slow = head, fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {                         // they met inside the loop
      let p = head;
      while (p !== slow) { p = p.next; slow = slow.next; }  // one step each
      return p;                                  // the loop's first node
    }
  }
  return null;                                   // fast fell off: no loop
}`,
      },
      problems: ["0141-linked-list-cycle", "0142-linked-list-cycle-ii", "0287-find-the-duplicate-number"],
    },
    {
      id: "gap",
      name: "Two pointers n apart",
      clues: "\"nth node from the end\", \"kth from the end\", \"rotate by k\", one pass",
      how: "Move a front pointer n + 1 steps ahead of a back pointer, both starting at a dummy. Then move both until the front falls off: the back one sits just before the node to change.",
      solves: "Remove the nth node from the end in one pass.",
      note: NODE + " n is at least 1 and at most the length.",
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function removeNthFromEnd(head, n)
    dummy ← new node, dummy.next ← head
    fast ← dummy, slow ← dummy
    repeat n + 1 times
        fast ← fast.next      // open the gap
    while fast ≠ none
        fast ← fast.next
        slow ← slow.next
    slow.next ← slow.next.next  // skip the nth
    return dummy.next`,
        py: `def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    fast = slow = dummy
    for _ in range(n + 1):
        fast = fast.next            # open the gap
    while fast:
        fast, slow = fast.next, slow.next
    slow.next = slow.next.next      # skip the nth
    return dummy.next`,
        java: `ListNode removeNthFromEnd(ListNode head, int n) {
    ListNode dummy = new ListNode(0, head), fast = dummy, slow = dummy;
    for (int i = 0; i <= n; i++) fast = fast.next;   // open the gap
    while (fast != null) {
        fast = fast.next;
        slow = slow.next;
    }
    slow.next = slow.next.next;     // skip the nth
    return dummy.next;
}`,
        cpp: `ListNode* removeNthFromEnd(ListNode* head, int n) {
    ListNode dummy(0, head);
    ListNode *fast = &dummy, *slow = &dummy;
    for (int i = 0; i <= n; i++) fast = fast->next;  // open the gap
    while (fast) {
        fast = fast->next;
        slow = slow->next;
    }
    slow->next = slow->next->next;  // skip the nth
    return dummy.next;
}`,
        js: `function removeNthFromEnd(head, n) {
  const dummy = new ListNode(0, head);
  let fast = dummy, slow = dummy;
  for (let i = 0; i <= n; i++) fast = fast.next;   // open the gap
  while (fast) {
    fast = fast.next;
    slow = slow.next;
  }
  slow.next = slow.next.next;      // skip the nth
  return dummy.next;
}`,
      },
      problems: ["0019-remove-nth-node-from-end-of-list", "1721-swapping-nodes-in-a-linked-list", "0061-rotate-list"],
    },
    {
      id: "split-reverse",
      name: "Find the middle, reverse half, walk both",
      clues: "\"palindrome list\", \"twin sum\", \"reorder as first, last, second, second-last…\", O(1) extra space",
      how: "Combine the two templates above: fast & slow finds the middle, reverseList turns the back half around, and then two pointers walk the halves side by side.",
      solves: "Is the list a palindrome? (It reverses the back half; reverse it again if the list must stay unchanged.)",
      note: NODE + " Uses reverseList from template 2.",
      cost: "O(n) time · O(1) extra space",
      code: {
        pseudo: `function isPalindrome(head)
    slow ← head, fast ← head
    while fast ≠ none and fast.next ≠ none
        slow ← slow.next
        fast ← fast.next.next
    b ← reverseList(slow)   // back half, reversed
    a ← head
    while b ≠ none
        if a.val ≠ b.val
            return false
        a ← a.next, b ← b.next
    return true`,
        py: `def is_palindrome(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    a, b = head, reverse_list(slow)    # back half, reversed
    while b:
        if a.val != b.val:
            return False
        a, b = a.next, b.next
    return True`,
        java: `boolean isPalindrome(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    ListNode a = head, b = reverseList(slow);  // back half, reversed
    while (b != null) {
        if (a.val != b.val) return false;
        a = a.next;
        b = b.next;
    }
    return true;
}`,
        cpp: `bool isPalindrome(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    ListNode *a = head, *b = reverseList(slow);  // back half, reversed
    while (b) {
        if (a->val != b->val) return false;
        a = a->next;
        b = b->next;
    }
    return true;
}`,
        js: `function isPalindrome(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let a = head, b = reverseList(slow);  // back half, reversed
  while (b) {
    if (a.val !== b.val) return false;
    a = a.next;
    b = b.next;
  }
  return true;
}`,
      },
      problems: ["0234-palindrome-linked-list", "2130-maximum-twin-sum-of-a-linked-list", "0143-reorder-list"],
    },
    {
      id: "lru",
      name: "Hash map + doubly linked list (LRU cache)",
      clues: "\"LRU cache\", \"least recently used\", \"evict the oldest\", \"get and put in O(1)\", \"design a linked list\", \"browser history\"",
      how: "A hash map finds a key's node in O(1); a doubly linked list keeps the nodes in order of use, so any node can be unhooked in O(1) through its prev and next. Dummy nodes at both ends remove every edge case. Each get or put moves its node to the front; past capacity, drop the node just before the tail.",
      solves: "LRU Cache: get(key) gives the value or −1; put(key, value) adds or updates; past capacity, the least recently used key goes. Both O(1).",
      note: "Each node also has prev. Python's OrderedDict and JavaScript's Map (which keeps insertion order) offer shortcuts, but interviews usually want this version.",
      cost: "O(1) per call · O(capacity) space",
      code: {
        pseudo: `class LRUCache(capacity)
    map ← empty map  // key → node
    head, tail ← two dummy nodes, linked
    // newest next to head, oldest next to tail

    function remove(node)  // unhook it
        node.prev.next ← node.next
        node.next.prev ← node.prev

    function addFront(node)
        node.prev ← head, node.next ← head.next
        head.next.prev ← node
        head.next ← node

    function get(key)
        if key not in map
            return -1
        node ← map[key]
        remove(node)
        addFront(node)   // just used
        return node.value

    function put(key, value)
        if key in map
            remove(map[key])
        node ← new node(key, value)
        map[key] ← node
        addFront(node)
        if size(map) > capacity
            old ← tail.prev  // least recently used
            remove(old)
            delete map[old.key]`,
        py: `class Node:
    def __init__(self, key=0, value=0):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.map = {}                     # key -> node
        self.head, self.tail = Node(), Node()   # newest after head
        self.head.next, self.tail.prev = self.tail, self.head

    def remove(self, node):               # unhook it
        node.prev.next, node.next.prev = node.next, node.prev

    def add_front(self, node):
        node.prev, node.next = self.head, self.head.next
        self.head.next.prev = node
        self.head.next = node

    def get(self, key):
        if key not in self.map:
            return -1
        node = self.map[key]
        self.remove(node)
        self.add_front(node)              # just used
        return node.value

    def put(self, key, value):
        if key in self.map:
            self.remove(self.map[key])
        node = Node(key, value)
        self.map[key] = node
        self.add_front(node)
        if len(self.map) > self.capacity:
            old = self.tail.prev          # least recently used
            self.remove(old)
            del self.map[old.key]`,
        java: `class LRUCache {
    class Node { int key, value; Node prev, next; Node(int k, int v) { key = k; value = v; } }
    private final int capacity;
    private final Map<Integer, Node> map = new HashMap<>();          // key -> node
    private final Node head = new Node(0, 0), tail = new Node(0, 0); // newest after head

    LRUCache(int capacity) {
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    void remove(Node node) { node.prev.next = node.next; node.next.prev = node.prev; }

    void addFront(Node node) {
        node.prev = head; node.next = head.next;
        head.next.prev = node;
        head.next = node;
    }

    int get(int key) {
        Node node = map.get(key);
        if (node == null) return -1;
        remove(node);
        addFront(node);                          // just used
        return node.value;
    }

    void put(int key, int value) {
        if (map.containsKey(key)) remove(map.get(key));
        Node node = new Node(key, value);
        map.put(key, node);
        addFront(node);
        if (map.size() > capacity) {
            Node old = tail.prev;                // least recently used
            remove(old);
            map.remove(old.key);
        }
    }
}`,
        cpp: `class LRUCache {
    struct Node { int key, value; Node *prev = nullptr, *next = nullptr; };
    int capacity;
    unordered_map<int, Node*> map;               // key -> node
    Node *head = new Node{0, 0}, *tail = new Node{0, 0};  // newest after head

    void remove(Node* node) { node->prev->next = node->next; node->next->prev = node->prev; }
    void addFront(Node* node) {
        node->prev = head; node->next = head->next;
        head->next->prev = node;
        head->next = node;
    }
public:
    LRUCache(int capacity) : capacity(capacity) { head->next = tail; tail->prev = head; }

    int get(int key) {
        auto it = map.find(key);
        if (it == map.end()) return -1;
        remove(it->second);
        addFront(it->second);                    // just used
        return it->second->value;
    }

    void put(int key, int value) {
        auto it = map.find(key);
        if (it != map.end()) { remove(it->second); delete it->second; }
        Node* node = new Node{key, value};
        map[key] = node;
        addFront(node);
        if ((int)map.size() > capacity) {
            Node* old = tail->prev;              // least recently used
            remove(old);
            map.erase(old->key);
            delete old;
        }
    }
};`,
        js: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();                        // key -> node
    this.head = { prev: null, next: null };      // newest after head
    this.tail = { prev: this.head, next: null };
    this.head.next = this.tail;
  }

  remove(node) { node.prev.next = node.next; node.next.prev = node.prev; }

  addFront(node) {
    node.prev = this.head; node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }

  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this.remove(node);
    this.addFront(node);                         // just used
    return node.value;
  }

  put(key, value) {
    if (this.map.has(key)) this.remove(this.map.get(key));
    const node = { key, value, prev: null, next: null };
    this.map.set(key, node);
    this.addFront(node);
    if (this.map.size > this.capacity) {
      const old = this.tail.prev;                // least recently used
      this.remove(old);
      this.map.delete(old.key);
    }
  }
}`,
      },
      problems: ["0146-lru-cache", "0707-design-linked-list", "0460-lfu-cache"],
    },
  ],
  notFor: [
    "Jumping to the ith item: a list has no index, so reaching position i takes i steps. Use an array when you need random access.",
    "Binary search: finding the middle costs O(n) every time, so halving gains nothing.",
    "When O(n) extra space is allowed and the list is only read, copying the values into an array is often simpler. Interviewers usually ask for the in-place version.",
  ],
  mistakes: [
    "Rewiring cur.next before saving it, which loses the rest of the list.",
    "Returning dummy instead of dummy.next.",
    "Fast & slow: checking only fast ≠ none; fast.next.next also needs fast.next ≠ none.",
    "Special-casing the head with extra ifs instead of starting from a dummy node.",
    "Gap of n: moving the front pointer n steps instead of n + 1, so the back pointer lands on the node itself instead of the one before it.",
    "Leaving an old next pointer in place after splitting a list, which creates a cycle.",
    "Cycle start: moving the second pointer from the meeting point two steps at a time; in phase two both move one step.",
    "LRU cache: updating an existing key without moving it to the front, or evicting before adding the new key's node, which drops the wrong one when the key already exists.",
  ],
};
