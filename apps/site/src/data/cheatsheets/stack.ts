import type { PatternSheet } from "./types";

export const stack: PatternSheet = {
  topic: "Stack",
  start: {
    easy: "0020-valid-parentheses",
    medium: "0394-decode-string",
  },
  terms: [
    { term: "Stack", meaning: "A pile where you only touch the top: push adds, pop removes, top looks. Last in, first out. Each is O(1)." },
    { term: "LIFO", meaning: "Last in, first out: the most recent unfinished thing is the first to be finished. Brackets, undo and nested groups all work this way." },
    { term: "Matching", meaning: "A closer must pair with the most recent unmatched opener, which is exactly the top of the stack." },
    { term: "Operand / operator", meaning: "In 3 4 +, 3 and 4 are operands and + is the operator. Reverse Polish notation writes the operator after its operands, so a stack can evaluate it left to right." },
    { term: "Saved state", meaning: "On entering a nested group, push what you were doing; on leaving it, pop it back and continue. Recursion does the same with the call stack." },
    { term: "Augmented stack", meaning: "Each entry stores extra information along with the value (such as the minimum so far), so questions about the whole stack stay O(1)." },
  ],
  patterns: [
    {
      id: "matching",
      name: "Match openers and closers",
      clues: "\"valid parentheses\", \"balanced brackets\", \"minimum removals to make valid\", nested pairs",
      how: "Push every opener. A closer must match the opener on top: pop it and compare. A mismatch or an empty stack means invalid, and anything still on the stack at the end was never closed.",
      solves: "Is a string of ( ) [ ] { } correctly matched and nested?",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function isValid(s)
    pairs ← map ")"→"(", "]"→"[", "}"→"{"
    stack ← empty stack
    for each ch in s
        if ch is an opening bracket
            stack.push(ch)
        else if stack is empty
            return false   // no opener to match
        else if stack.pop() ≠ pairs[ch]
            return false   // the wrong opener
    return stack is empty  // nothing left open`,
        py: `def is_valid(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif not stack or stack.pop() != pairs[ch]:
            return False              # wrong or missing opener
    return not stack                  # nothing left open`,
        java: `boolean isValid(String s) {
    Map<Character, Character> pairs = Map.of(')', '(', ']', '[', '}', '{');
    Deque<Character> stack = new ArrayDeque<>();
    for (char ch : s.toCharArray()) {
        if (ch == '(' || ch == '[' || ch == '{') stack.push(ch);
        else if (stack.isEmpty() || !stack.pop().equals(pairs.get(ch)))
            return false;                      // wrong or missing opener
    }
    return stack.isEmpty();                    // nothing left open
}`,
        cpp: `bool isValid(const string& s) {
    unordered_map<char, char> pairs = {{')', '('}, {']', '['}, {'}', '{'}};
    stack<char> st;
    for (char ch : s) {
        if (ch == '(' || ch == '[' || ch == '{') st.push(ch);
        else {
            if (st.empty() || st.top() != pairs[ch]) return false;  // mismatch
            st.pop();
        }
    }
    return st.empty();                         // nothing left open
}`,
        js: `function isValid(s) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const ch of s) {
    if ("([{".includes(ch)) stack.push(ch);
    else if (stack.length === 0 || stack.pop() !== pairs[ch])
      return false;                          // wrong or missing opener
  }
  return stack.length === 0;                 // nothing left open
}`,
      },
      problems: ["0020-valid-parentheses", "1249-minimum-remove-to-make-valid-parentheses"],
    },
    {
      id: "cancel",
      name: "Cancel neighbours as you go",
      clues: "\"remove adjacent duplicates\", \"remove AB and CD repeatedly\", \"asteroid collision\", removals that create new neighbours",
      how: "Treat the stack as the result so far. Each new item meets only the top: if they cancel, pop; otherwise push. Removing a pair exposes the next item underneath, exactly like the repeated removals the problem describes.",
      solves: "Repeatedly remove two equal letters that sit next to each other; return what's left.",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function removePairs(s)
    stack ← empty stack
    for each ch in s
        if stack not empty and stack.top() = ch
            stack.pop()      // the pair cancels
        else
            stack.push(ch)
    return stack joined, bottom to top`,
        py: `def remove_pairs(s):
    stack = []
    for ch in s:
        if stack and stack[-1] == ch:
            stack.pop()               # the pair cancels
        else:
            stack.append(ch)
    return "".join(stack)`,
        java: `String removePairs(String s) {
    StringBuilder stack = new StringBuilder();   // the top is the last char
    for (char ch : s.toCharArray()) {
        int n = stack.length();
        if (n > 0 && stack.charAt(n - 1) == ch) stack.deleteCharAt(n - 1);  // cancels
        else stack.append(ch);
    }
    return stack.toString();
}`,
        cpp: `string removePairs(const string& s) {
    string st;                                 // the top is st.back()
    for (char ch : s) {
        if (!st.empty() && st.back() == ch) st.pop_back();   // the pair cancels
        else st.push_back(ch);
    }
    return st;
}`,
        js: `function removePairs(s) {
  const stack = [];
  for (const ch of s) {
    if (stack.length && stack[stack.length - 1] === ch) stack.pop();  // cancels
    else stack.push(ch);
  }
  return stack.join("");
}`,
      },
      problems: ["1047-remove-all-adjacent-duplicates-in-string", "2696-minimum-string-length-after-removing-substrings", "0735-asteroid-collision"],
    },
    {
      id: "evaluate",
      name: "Evaluate an expression",
      clues: "\"reverse Polish notation\", \"evaluate the expression\", \"calculator\", operators that need the last values seen",
      how: "Push numbers. An operator pops its two operands (the top one is the right-hand side), applies itself and pushes the result. At the end the stack holds the answer.",
      solves: "Evaluate reverse Polish notation with + − × ÷ (division drops the fraction, toward zero).",
      cost: "O(n) time · O(n) space",
      code: {
        pseudo: `function evalRPN(tokens)
    stack ← empty stack
    for each t in tokens
        if t is a number
            stack.push(t)
        else
            b ← stack.pop()   // the right operand
            a ← stack.pop()
            stack.push(apply t to a and b)
    return stack.pop()`,
        py: `def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in "+-*/":
            b, a = stack.pop(), stack.pop()   # b was on top: the right operand
            if t == "+": stack.append(a + b)
            elif t == "-": stack.append(a - b)
            elif t == "*": stack.append(a * b)
            else: stack.append(int(a / b))    # toward zero, not floor
        else:
            stack.append(int(t))
    return stack.pop()`,
        java: `int evalRPN(String[] tokens) {
    Deque<Integer> stack = new ArrayDeque<>();
    for (String t : tokens) {
        if ("+-*/".contains(t) && t.length() == 1) {
            int b = stack.pop(), a = stack.pop();   // b: the right operand
            stack.push(switch (t) {
                case "+" -> a + b;
                case "-" -> a - b;
                case "*" -> a * b;
                default -> a / b;                   // Java rounds toward zero
            });
        } else stack.push(Integer.parseInt(t));
    }
    return stack.pop();
}`,
        cpp: `int evalRPN(const vector<string>& tokens) {
    stack<int> st;
    for (auto& t : tokens) {
        if (t.size() == 1 && string("+-*/").find(t) != string::npos) {
            int b = st.top(); st.pop();           // b: the right operand
            int a = st.top(); st.pop();
            if (t == "+") st.push(a + b);
            else if (t == "-") st.push(a - b);
            else if (t == "*") st.push(a * b);
            else st.push(a / b);                  // C++ rounds toward zero
        } else st.push(stoi(t));
    }
    return st.top();
}`,
        js: `function evalRPN(tokens) {
  const stack = [];
  for (const t of tokens) {
    if (t.length === 1 && "+-*/".includes(t)) {
      const b = stack.pop(), a = stack.pop();   // b: the right operand
      if (t === "+") stack.push(a + b);
      else if (t === "-") stack.push(a - b);
      else if (t === "*") stack.push(a * b);
      else stack.push(Math.trunc(a / b));       // toward zero
    } else stack.push(Number(t));
  }
  return stack.pop();
}`,
      },
      problems: ["0150-evaluate-reverse-polish-notation"],
    },
    {
      id: "nested",
      name: "Save state on the way into a group",
      clues: "\"decode 3[ab]\", \"nested\", \"brackets with a count\", \"flatten\", anything you'd solve with recursion on brackets",
      how: "On an opener, push what you've built so far (and any count) and start fresh. On a closer, finish the inner group, pop the saved state and combine. The stack holds one entry per open group.",
      solves: "Decode k[text] as text written k times, with groups inside groups.",
      cost: "O(output) time and space",
      code: {
        pseudo: `function decode(s)
    counts ← empty stack, texts ← empty stack
    cur ← "", k ← 0
    for each ch in s
        if ch is a digit
            k ← k * 10 + ch
        else if ch = "["
            counts.push(k), texts.push(cur)
            cur ← "", k ← 0
        else if ch = "]"
            n ← counts.pop()
            cur ← texts.pop() + cur repeated n times
        else
            cur ← cur + ch
    return cur`,
        py: `def decode(s):
    counts, texts = [], []
    cur, k = "", 0
    for ch in s:
        if ch.isdigit():
            k = k * 10 + int(ch)
        elif ch == "[":
            counts.append(k); texts.append(cur)   # save, start fresh
            cur, k = "", 0
        elif ch == "]":
            cur = texts.pop() + cur * counts.pop()
        else:
            cur += ch
    return cur`,
        java: `String decode(String s) {
    Deque<Integer> counts = new ArrayDeque<>();
    Deque<StringBuilder> texts = new ArrayDeque<>();
    StringBuilder cur = new StringBuilder();
    int k = 0;
    for (char ch : s.toCharArray()) {
        if (Character.isDigit(ch)) k = k * 10 + (ch - '0');
        else if (ch == '[') {
            counts.push(k); texts.push(cur);      // save, start fresh
            cur = new StringBuilder(); k = 0;
        } else if (ch == ']') {
            String inner = cur.toString().repeat(counts.pop());
            cur = texts.pop().append(inner);
        } else cur.append(ch);
    }
    return cur.toString();
}`,
        cpp: `string decode(const string& s) {
    stack<int> counts;
    stack<string> texts;
    string cur;
    int k = 0;
    for (char ch : s) {
        if (isdigit(ch)) k = k * 10 + (ch - '0');
        else if (ch == '[') {
            counts.push(k); texts.push(cur);      // save, start fresh
            cur.clear(); k = 0;
        } else if (ch == ']') {
            string out = texts.top(); texts.pop();
            for (int i = counts.top(); i > 0; i--) out += cur;
            counts.pop();
            cur = out;
        } else cur += ch;
    }
    return cur;
}`,
        js: `function decode(s) {
  const counts = [], texts = [];
  let cur = "", k = 0;
  for (const ch of s) {
    if (ch >= "0" && ch <= "9") k = k * 10 + Number(ch);
    else if (ch === "[") {
      counts.push(k); texts.push(cur);        // save, start fresh
      cur = ""; k = 0;
    } else if (ch === "]") cur = texts.pop() + cur.repeat(counts.pop());
    else cur += ch;
  }
  return cur;
}`,
      },
      problems: ["0394-decode-string"],
    },
    {
      id: "min-stack",
      name: "A stack that remembers more",
      clues: "\"get the minimum in O(1)\", \"get the maximum in O(1)\", \"design a stack\" that answers a question about everything in it",
      how: "Store extra facts next to each value. For the minimum, push (value, smallest so far): popping an entry automatically brings back the minimum from before it.",
      solves: "Min Stack: push, pop, top and getMin, all O(1).",
      cost: "O(1) per operation · O(n) space",
      code: {
        pseudo: `class MinStack
    items ← empty stack  // (value, min so far)
    function push(x)
        if items is empty
            items.push((x, x))
        else
            items.push((x, min(x, items.top().min)))
    function pop()
        items.pop()
    function top()
        return items.top().value
    function getMin()
        return items.top().min`,
        py: `class MinStack:
    def __init__(self):
        self.items = []               # (value, min so far)

    def push(self, x):
        low = min(x, self.items[-1][1]) if self.items else x
        self.items.append((x, low))

    def pop(self):
        self.items.pop()

    def top(self):
        return self.items[-1][0]

    def get_min(self):
        return self.items[-1][1]`,
        java: `class MinStack {
    private final Deque<int[]> items = new ArrayDeque<>();   // {value, min so far}

    void push(int x) {
        int low = items.isEmpty() ? x : Math.min(x, items.peek()[1]);
        items.push(new int[] { x, low });
    }
    void pop() { items.pop(); }
    int top() { return items.peek()[0]; }
    int getMin() { return items.peek()[1]; }
}`,
        cpp: `class MinStack {
    vector<pair<int, int>> items;              // (value, min so far)
public:
    void push(int x) {
        int low = items.empty() ? x : min(x, items.back().second);
        items.push_back({x, low});
    }
    void pop() { items.pop_back(); }
    int top() { return items.back().first; }
    int getMin() { return items.back().second; }
};`,
        js: `class MinStack {
  constructor() { this.items = []; }        // [value, min so far]
  push(x) {
    const n = this.items.length;
    const low = n ? Math.min(x, this.items[n - 1][1]) : x;
    this.items.push([x, low]);
  }
  pop() { this.items.pop(); }
  top() { return this.items[this.items.length - 1][0]; }
  getMin() { return this.items[this.items.length - 1][1]; }
}`,
      },
      problems: ["0155-min-stack"],
    },
    {
      id: "two-stacks",
      name: "A queue from two stacks",
      clues: "\"implement a queue using stacks\", \"first in, first out with only push and pop\", \"amortized O(1)\"",
      how: "Push new items onto an in-stack. To take from the front, pour the in-stack into an out-stack, which reverses it so the oldest item lands on top. Only pour when the out-stack is empty: the items already there are older than anything still in the in-stack, so they must leave first.",
      solves: "A queue with push, pop, peek and empty, using only stack operations.",
      note: "Each item is pushed and popped at most twice (once per stack), so n operations cost O(n) in total: O(1) each on average, even though one pop can move many items. A queue in a fixed-size array (622) needs no stacks at all: keep a head index and a count, and wrap with (head + count) mod capacity.",
      cost: "O(1) amortized per operation · O(n) space",
      code: {
        pseudo: `class MyQueue
    inbox ← empty stack   // newest on top
    outbox ← empty stack  // oldest on top
    function push(x)
        inbox.push(x)
    function shift()  // refill only when empty
        if outbox is empty
            while inbox not empty
                outbox.push(inbox.pop())
    function pop()
        shift()
        return outbox.pop()
    function peek()
        shift()
        return outbox.top()
    function empty()
        return inbox is empty and outbox is empty`,
        py: `class MyQueue:
    def __init__(self):
        self.inbox = []               # newest on top
        self.outbox = []              # oldest on top

    def push(self, x):
        self.inbox.append(x)

    def _shift(self):                 # refill only when empty
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._shift()
        return self.outbox.pop()

    def peek(self):
        self._shift()
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox`,
        java: `class MyQueue {
    private final Deque<Integer> inbox = new ArrayDeque<>();    // newest on top
    private final Deque<Integer> outbox = new ArrayDeque<>();   // oldest on top

    void push(int x) { inbox.push(x); }
    private void shift() {                       // refill only when empty
        if (outbox.isEmpty())
            while (!inbox.isEmpty()) outbox.push(inbox.pop());
    }
    int pop() { shift(); return outbox.pop(); }
    int peek() { shift(); return outbox.peek(); }
    boolean empty() { return inbox.isEmpty() && outbox.isEmpty(); }
}`,
        cpp: `class MyQueue {
    vector<int> inbox, outbox;                   // newest on top, oldest on top
    void shift() {                               // refill only when empty
        if (outbox.empty())
            while (!inbox.empty()) { outbox.push_back(inbox.back()); inbox.pop_back(); }
    }
public:
    void push(int x) { inbox.push_back(x); }
    int pop() { shift(); int x = outbox.back(); outbox.pop_back(); return x; }
    int peek() { shift(); return outbox.back(); }
    bool empty() { return inbox.empty() && outbox.empty(); }
};`,
        js: `class MyQueue {
  constructor() { this.inbox = []; this.outbox = []; }   // newest / oldest on top
  push(x) { this.inbox.push(x); }
  shift() {                                    // refill only when empty
    if (this.outbox.length === 0)
      while (this.inbox.length) this.outbox.push(this.inbox.pop());
  }
  pop() { this.shift(); return this.outbox.pop(); }
  peek() { this.shift(); return this.outbox[this.outbox.length - 1]; }
  empty() { return this.inbox.length === 0 && this.outbox.length === 0; }
}`,
      },
      problems: ["0232-implement-queue-using-stacks", "0622-design-circular-queue"],
    },
  ],
  notFor: [
    "First in, first out order (a waiting line, BFS): use a queue.",
    "\"Next greater/smaller element\" for every item: that's a monotonic stack, with its own sheet.",
    "Removing from the middle or the bottom: a stack only reaches its top. Use a deque or a list.",
  ],
  mistakes: [
    "Popping an empty stack: check it's not empty first (a closer with no opener).",
    "Forgetting the final check that the stack is empty: \"((\" has no mismatch but isn't valid.",
    "Queue from two stacks: pouring the in-stack into the out-stack while the out-stack still has items, which puts newer items in front of older ones.",
    "Operand order: for a − b and a ÷ b, the first pop is b, the right-hand side.",
    "Division: Python's // rounds down (−7 // 2 = −4); the problem wants toward zero (−3). Use int(a / b).",
    "Multi-digit counts like 12[a]: build k as k × 10 + digit instead of reading one digit.",
  ],
};
