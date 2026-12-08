import { measureGrowth, type Approach, type InputField } from "@firstprinciples/ui";
import { deletePrepare, deleteRecurse, deleteTable, type Cost } from "../0583-delete-operation-for-two-strings/steps";
import { twoFields, type TwoInput } from "../../concepts/45-dp-on-two-strings/steps";

export type Input = TwoInput;
export const example: Input = { a: "dog", b: "god" };
export const fields: InputField[] = twoFields;
export const prepare = deletePrepare;

const ascii: Cost = { of: (ch) => ch.charCodeAt(0), unit: "point", name: (ch) => `'${ch}' (${ch.charCodeAt(0)})` };

const recurse: Approach<Input> = {
  id: "recurse",
  name: "Plain recursion on the last letters",
  code: `function minimumDeleteSum(a, b)
    return del(m, n)
function del(i, j)  // a[0..i-1] vs b[0..j-1]
    if i = 0 or j = 0
        return ascii sum of a[0..i-1] and b[0..j-1]
    if a[i - 1] = b[j - 1]
        return del(i - 1, j - 1)  // keep both
    up ← ascii(a[i - 1]) + del(i - 1, j)
    left ← ascii(b[j - 1]) + del(i, j - 1)
    return min(up, left)
`,
  run({ a, b }, t) { deleteRecurse(a, b, t, ascii); },
};

const table: Approach<Input> = {
  id: "table",
  name: "Fill a table of deletion costs",
  code: `function minimumDeleteSum(a, b)
    dp ← (m + 1) × (n + 1) table, dp[0][0] ← 0
    for i ← 1 to m
        dp[i][0] ← dp[i - 1][0] + ascii(a[i - 1])
    for j ← 1 to n
        dp[0][j] ← dp[0][j - 1] + ascii(b[j - 1])
    for i ← 1 to m
        for j ← 1 to n
            if a[i - 1] = b[j - 1]
                dp[i][j] ← dp[i - 1][j - 1]  // keep
                continue
            up ← dp[i - 1][j] + ascii(a[i - 1])
            left ← dp[i][j - 1] + ascii(b[j - 1])
            dp[i][j] ← min(up, left)
    return dp[m][n]
`,
  run({ a, b }, t) { deleteTable(a, b, t, ascii); },
};

export const approaches = { recurse, table };

export const growth = measureGrowth(
  [{ approach: recurse, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ a: "ab".repeat(n).slice(0, n), b: "cd".repeat(n).slice(0, n) }),
  [1, 2, 3, 4, 5, 6],
);
