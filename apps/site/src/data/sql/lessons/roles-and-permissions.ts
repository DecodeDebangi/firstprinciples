/** Lesson 71: roles, GRANT, and row-level security: each app gets only the tables, columns and rows it needs. */
import type { SqlLessonData, SqlTable } from "../types";
import { dishes, orders, wallets } from "../world";
import { ORDER_KEYS, choose, rupees } from "./build";

const P = 3;
const NEW_PRICE = 125;
const repriced: SqlTable = { ...dishes, rows: dishes.rows.map((r) => (r[0] === 1 ? [r[0], r[1], r[2], NEW_PRICE, r[4]] : r)) };
const ME = 2;
const mine = orders.rows.filter((o) => o[1] === ME);
const menu = (t: SqlTable) => ({ title: "Kitchen app", state: "list" as const, items: t.rows.map((r) => ({ name: String(r[1]), sub: rupees(r[P]) })) });

const grantSql = "CREATE ROLE kitchen_app;\nGRANT SELECT ON dishes, orders TO kitchen_app;\nGRANT UPDATE (price) ON dishes TO kitchen_app;";
const as = (role: string, body: string) => `SET ROLE ${role};\n${body}\nRESET ROLE;`;
const rlsSql = "ALTER TABLE orders ENABLE ROW LEVEL SECURITY;\nCREATE ROLE customer_app;\nGRANT SELECT ON orders TO customer_app;\nCREATE POLICY own_orders ON orders\n  FOR SELECT TO customer_app\n  USING (customer_id =\n    current_setting('app.customer_id')::integer);";
const kitchenPolicySql = "CREATE POLICY kitchen_sees_all ON orders\n  FOR SELECT TO kitchen_app USING (true);";

export const lesson: SqlLessonData = {
  slug: "roles-and-permissions",
  title: "Roles and permissions",
  brief: "So far every query ran as the database's owner, who may do anything. Real apps log in as roles with only the rights they need: the kitchen app may read the menu and change prices, not read wallets. Row-level security goes further and limits which rows a role sees.",
  steps: [
    {
      title: "Who is asking?",
      say: "Every query runs as a role. current_user says which: here it's postgres, the owner, a superuser who passes every check. If an app logged in as this and had an injection bug, the attacker could do anything too.",
      query: "SELECT current_user;",
      wire: "to-app",
      table: dishes,
      result: { cols: ["current_user"], rows: [["postgres"]] },
      app: { title: "Kitchen app", state: "table", table: { cols: ["current_user"], rows: [["postgres"]] } },
    },
    {
      title: "A role with only what it needs",
      say: "CREATE ROLE makes a new login for the kitchen app. A new role may do nothing at all; GRANT gives rights one by one: reading dishes and orders, and updating one column, price.",
      query: grantSql,
      wire: "to-db",
      table: dishes,
      app: { title: "Kitchen app", state: "empty", note: "kitchen_app made" },
    },
    {
      title: "Reading the menu",
      say: "SET ROLE switches this session to kitchen_app (a real app would log in as it). Reading dishes is granted, so the menu comes back as usual. RESET ROLE switches back.",
      query: as("kitchen_app", "SELECT id, name, price FROM dishes;"),
      wire: "to-app",
      table: dishes,
      pick: [0, 1, P],
      result: { cols: ["id", "name", "price"], rows: dishes.rows.map((r) => [r[0], r[1], r[P]]) },
      app: menu(dishes),
    },
    {
      title: "Changing a price",
      say: `UPDATE (price) was granted, so the kitchen can change ${dishes.rows[0][1]} to ${rupees(NEW_PRICE)}.`,
      query: as("kitchen_app", `UPDATE dishes SET price = ${NEW_PRICE} WHERE id = 1;`),
      wire: "to-app",
      table: repriced,
      changed: [[0, P]],
      app: menu(repriced),
    },
    {
      title: "Renaming a dish is refused",
      say: "Only price was granted, not name. Postgres checks the columns an UPDATE sets and refuses the whole statement.",
      query: as("kitchen_app", "UPDATE dishes SET name = 'Rajma rice' WHERE id = 1;"),
      wire: "to-app",
      table: repriced,
      error: "permission denied for table dishes",
      app: { title: "Kitchen app", state: "error", note: "Not allowed." },
      ask: { q: "kitchen_app may UPDATE (price) on dishes. Can it change a dish's name?", ...choose(["No", "Yes"], "No") },
    },
    {
      title: "Wallets are off limits",
      say: "Nothing was granted on wallets, so the kitchen app can't even read them. If its code were tricked into querying wallets, the database itself would say no.",
      query: as("kitchen_app", "SELECT * FROM wallets;"),
      wire: "to-app",
      table: wallets,
      error: "permission denied for table wallets",
      app: { title: "Kitchen app", state: "error", note: "Not allowed." },
    },
    {
      title: "Row-level security",
      say: "The customer app may read orders, but each customer must see only their own. With row-level security on, a role sees only rows a policy lets through. This policy compares customer_id with a setting the app sets for the person logged in.",
      query: rlsSql,
      wire: "to-db",
      table: orders,
      show: ORDER_KEYS,
      test: [1],
      app: { title: "My orders", state: "empty", note: "Policy added" },
    },
    {
      title: "Each customer, their own rows",
      say: `The app sets app.customer_id to ${ME} for Rohan, then runs a plain SELECT with no WHERE. The policy adds the filter by itself: Rohan gets orders ${mine.map((o) => o[0]).join(" and ")}, and nobody else's. A forgotten WHERE in the app can't leak other customers' orders.`,
      query: as("customer_app", `SET app.customer_id = '${ME}';\nSELECT id, dish_id, qty FROM orders;`),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [1],
      lit: orders.rows.flatMap((o, i) => (o[1] === ME ? [i] : [])),
      result: { cols: ["id", "dish_id", "qty"], rows: mine.map((o) => [o[0], o[2], o[4]]) },
      app: { title: "My orders", state: "list", items: mine.map((o) => ({ name: `Order ${o[0]}`, sub: `Dish ${o[2]} × ${o[4]}` })) },
      ask: { q: `The query has no WHERE. With the policy and app.customer_id = ${ME}, how many orders come back?`, ...choose([String(mine.length), String(orders.rows.length), "0"], String(mine.length)) },
    },
    {
      title: "Other roles see nothing",
      say: "Row-level security is on for the whole table, and kitchen_app has no policy of its own. No policy means no rows, never all rows: the kitchen app now counts 0 orders. (The owner skips policies unless the table is set to FORCE them.)",
      query: as("kitchen_app", "SELECT count(*) AS seen FROM orders;"),
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      result: { cols: ["seen"], rows: [[0]] },
      app: { title: "Kitchen app", state: "list", items: [], note: "No orders" },
      ask: { q: "Row-level security is on, and kitchen_app has no policy. How many orders does it see?", ...choose(["0", String(orders.rows.length)], "0") },
    },
    {
      title: "A policy for the kitchen",
      say: `A policy for kitchen_app with USING (true) lets every row through for it, and the kitchen sees all ${orders.rows.length} orders again. Each role gets exactly the rows its policies allow.`,
      query: `${kitchenPolicySql}\n${as("kitchen_app", "SELECT count(*) AS seen FROM orders;")}`,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      lines: [0, 1],
      result: { cols: ["seen"], rows: [[orders.rows.length]] },
      app: { title: "Kitchen app", state: "list", items: orders.rows.map((o) => ({ name: `Order ${o[0]}`, sub: `Dish ${o[2]} × ${o[4]}` })) },
    },
  ],
  tryIt: {
    table: "dishes",
    say: "Real Postgres. Make a role, grant it a little, and see what it can and can't do. Each idea switches back with RESET ROLE.",
    queries: [
      "SELECT rolname, rolsuper FROM pg_roles\nWHERE rolname = current_user;",
      "DO $$ BEGIN CREATE ROLE reader;\nEXCEPTION WHEN duplicate_object THEN NULL; END $$;\nGRANT SELECT ON riders TO reader;\nSET ROLE reader;\nSELECT * FROM riders;\nRESET ROLE;",
      { sql: "DO $$ BEGIN CREATE ROLE reader;\nEXCEPTION WHEN duplicate_object THEN NULL; END $$;\nSET ROLE reader;\nSELECT * FROM wallets;", fails: true, because: "permission denied" },
    ],
  },
  quiz: [
    {
      q: "A new role has been made with CREATE ROLE and nothing else. What can it read?",
      options: ["No tables", "Every table", "Only tables it made"],
      answer: 0,
      why: "A new role starts with no rights on other roles' tables; GRANT gives them one by one.",
    },
    {
      q: "Why should an app log in as a limited role instead of the owner?",
      options: ["A bug or injection can then only do what the role may do", "Queries run faster", "It's the only way to use transactions"],
      answer: 0,
      why: "The database checks rights on every statement, so a limited role caps the damage of a mistake in the app.",
    },
    {
      q: "Row-level security is on and a role has no policy on the table. What does it see?",
      options: ["No rows", "All rows", "An error on every query"],
      answer: 0,
      why: "With row-level security on, rows are hidden unless a policy lets them through.",
    },
  ],
};
