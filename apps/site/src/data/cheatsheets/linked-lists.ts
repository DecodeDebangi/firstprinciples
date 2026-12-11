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
  ],
};
