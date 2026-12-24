/** Lesson 27: a view is a saved query with a name; reading it runs the query again on today's data. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { customers, dishes, orders } from "../world";
import { and, choose, every, matches, rupees } from "./build";

const SCREEN = "Order list";
const create = "CREATE VIEW order_list AS\nSELECT o.id, c.name, d.name AS dish,\n       d.price * o.qty AS amount\nFROM orders AS o\nJOIN customers AS c ON c.id = o.customer_id\nJOIN dishes AS d ON d.id = o.dish_id;";
const LIMIT = 200;

/** order_list's rows, worked out from the given dishes table. */
const orderList = (ds: SqlTable): Cell[][] => orders.rows.map((o) => {
  const d = ds.rows[matches(ds, "id", o[2])[0]];
  return [o[0], customers.rows[matches(customers, "id", o[1])[0]][1], d[1], (d[3] as number) * (o[4] as number)];
});
const before = orderList(dishes);
const big = before.filter((r) => (r[3] as number) > LIMIT).map((r) => [r[1], r[2], r[3]]);

// The last step raises one price; the view shows the new amount without being changed itself.
const DISH = 1;
const NEW_PRICE = 130;
const repriced: SqlTable = { ...dishes, rows: dishes.rows.map((r) => (r[0] === DISH ? [r[0], r[1], r[2], NEW_PRICE, r[4]] : r)) };
const dishName = dishes.rows[matches(dishes, "id", DISH)[0]][1];
const oldPrice = dishes.rows[matches(dishes, "id", DISH)[0]][3];
const after = orderList(repriced).filter((r) => r[2] === dishName).map((r) => [r[0], r[2], r[3]]);
const firstOrder = orders.rows.find((o) => o[2] === DISH)!;

export const lesson: SqlLessonData = {
  slug: "views",
  title: "Views",
  brief: "The same three-table join turns up on screen after screen. CREATE VIEW saves it under a name, and from then on it reads like a table, always up to date.",
  steps: [
    {
      title: "Save the query",
      say: "The order list, the kitchen screen and the rider screen all start from the same join of orders, customers and dishes. CREATE VIEW order_list AS … saves that query in the database under a name. It stores the query, not its rows, so nothing is copied.",
      query: create,
      wire: "to-db",
      table: orders,
      show: [0, 1, 2, 4],
      join: { table: dishes, pick: [1, 3], test: [0] },
      app: { title: SCREEN, state: "waiting" },
    },
    {
      title: "Read it like a table",
      say: `Now any query can say FROM order_list, and Postgres runs the saved join underneath. This one keeps orders over ${rupees(LIMIT)}: ${and(big.map((r) => `${r[0]}'s ${r[1]} (${rupees(r[2])})`))}.`,
      query: `SELECT name, dish, amount\nFROM order_list\nWHERE amount > ${LIMIT};`,
      wire: "to-app",
      table: orders,
      show: [0, 1, 2, 4],
      done: every(orders.rows.length),
      join: { table: dishes, pick: [1, 3], test: [0] },
      result: { cols: ["name", "dish", "amount"], rows: big },
      app: { title: "Big orders", state: "list", items: big.map((r) => ({ name: String(r[0]), sub: `${r[1]} · ${rupees(r[2])}` })) },
    },
    {
      title: "Always up to date",
      say: `${dishName} goes up from ${rupees(oldPrice)} to ${rupees(NEW_PRICE)}. Nobody touches the view, yet it shows the new amounts: order ${firstOrder[0]} is ${firstOrder[4]} plates × ${NEW_PRICE} = ${rupees((firstOrder[4] as number) * NEW_PRICE)}. A view runs its query each time it's read, so it can't go stale.`,
      query: `UPDATE dishes SET price = ${NEW_PRICE} WHERE id = ${DISH};\nSELECT id, dish, amount\nFROM order_list\nWHERE dish = '${dishName}';`,
      wire: "to-app",
      lines: [0],
      table: repriced,
      pick: [3],
      test: [0],
      done: every(dishes.rows.length),
      result: { cols: ["id", "dish", "amount"], rows: after },
      app: { title: SCREEN, state: "list", items: after.map((r) => ({ name: `Order ${r[0]}`, sub: rupees(r[2]) })) },
      ask: { q: `Order ${firstOrder[0]} is ${firstOrder[4]} plates of ${dishName}. Its price rises to ${rupees(NEW_PRICE)}. What does order_list show as its amount now?`, ...choose([rupees((firstOrder[4] as number) * (oldPrice as number)), rupees((firstOrder[4] as number) * NEW_PRICE)], rupees((firstOrder[4] as number) * NEW_PRICE)) },
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres. Make your own view and query it. CREATE OR REPLACE VIEW changes a view that exists; DROP VIEW removes it. The lesson's order_list isn't in your playground until you make it. Reset removes every view you made.",
    queries: [
      "CREATE OR REPLACE VIEW veg_menu AS\nSELECT name, price FROM dishes WHERE veg = true;\nSELECT * FROM veg_menu;",
      "CREATE OR REPLACE VIEW spend AS\nSELECT customer_id, COUNT(*) AS orders\nFROM orders GROUP BY customer_id;\nSELECT * FROM spend ORDER BY orders DESC;",
      `${create.replace("CREATE VIEW", "CREATE OR REPLACE VIEW")}\nSELECT * FROM order_list;`,
    ],
  },
  quiz: [
    {
      q: "What does a view store?",
      options: ["The query, under a name", "A copy of the rows, taken when it was made", "An index"],
      answer: 0,
      why: "A view is a saved query. Reading it runs the query on the tables as they are now.",
    },
    {
      q: "A dish's price changes after a view over it was made. What does the view show?",
      options: ["The new price", "The old price, until the view is made again"],
      answer: 0,
      why: "The view's query runs each time it's read, so it always sees today's rows.",
    },
    {
      q: "How is a view different from a CTE?",
      options: ["A view stays in the database for any later query; a CTE lasts one query", "There's no difference", "A CTE stores rows"],
      answer: 0,
      why: "Both name a query, but a CTE disappears when its query ends, while a view stays until it's dropped.",
    },
  ],
};
