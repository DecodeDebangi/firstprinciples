/** Lesson 9: primary keys name a row; foreign keys point at one in another table. */
import type { SqlLessonData } from "../types";
import { customers, dishes, orders } from "../world";
import { ORDER_KEYS, and, choose, every, list, matches, rupees, where } from "./build";

const first = orders.rows[0];
const asha = customers.rows[matches(customers, "id", first[1])[0]];
const rajma = dishes.rows[matches(dishes, "id", first[2])[0]];
const one = where(customers, [0, 1, 2, 3], (r) => r[0] === asha[0]);
const hers = where(orders, [0, 2], (r) => r[1] === asha[0]);
const later = orders.rows[matches(orders, "customer_id", asha[0])[1]];
const laterDish = dishes.rows[matches(dishes, "id", later[2])[0]];
const lookedUp = where(dishes, [1, 3], (r) => r[0] === laterDish[0]);
const waiting = where(orders, [0, 3], (r) => r[3] === null);

export const lesson: SqlLessonData = {
  slug: "keys",
  title: "Keys: how tables point at each other",
  brief: "An order doesn't copy the customer's name or the dish's price. It stores ids that point at rows in other tables: keys.",
  steps: [
    {
      title: "An order is just numbers",
      say: `When ${asha[1]} orders ${rajma[1]}, the app saves one row in orders. It doesn't copy the customer's name or the dish's price in: it saves customer_id ${first[1]} and dish_id ${first[2]}, numbers that point at rows in other tables.`,
      table: orders,
      show: ORDER_KEYS,
      test: [1, 2],
      app: { title: "Your orders", state: "empty" },
    },
    {
      title: "The primary key",
      say: `id is the customers table's primary key: every row has one, no two rows share one, and it's never NULL. So id = ${asha[0]} names exactly one customer, ${asha[1]}, even if two customers someday share a name or one moves house.`,
      query: `SELECT *\nFROM customers\nWHERE id = ${asha[0]};`,
      wire: "to-app",
      table: customers,
      test: [0],
      pick: [0, 1, 2, 3],
      done: every(customers.rows.length),
      skip: one.skip,
      result: one.result,
      app: list("Profile", one.result, (r) => String(r[1]), (r) => String(r[2])),
    },
    {
      title: "The foreign key",
      say: `customer_id in orders is a foreign key: each value must be an id that exists in customers. ${asha[1]}'s id, ${asha[0]}, appears in ${hers.result.rows.length} orders, ${and(hers.result.rows.map((r) => r[0]))}. One customer, many orders: a one-to-many link.`,
      query: `SELECT id, dish_id\nFROM orders\nWHERE customer_id = ${asha[0]};`,
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [1],
      pick: [0, 2],
      done: every(orders.rows.length),
      skip: hers.skip,
      result: hers.result,
      app: list(`${asha[1]}'s orders`, hers.result, (r) => `Order ${r[0]}`, (r) => `dish ${r[1]}`),
      ask: { q: `How many orders have customer_id ${asha[0]}?`, ...choose(["1", "2", "6"], String(hers.result.rows.length)) },
    },
    {
      title: "Following a pointer",
      say: `To show order ${later[0]}, the app needs the dish's name, and dish_id is ${later[2]}. So it looks up the dish with id ${later[2]}: ${laterDish[1]}, ${rupees(laterDish[3])}. One lookup per order works, but 50 orders would mean 50 more queries. The next lesson does them all at once with JOIN.`,
      query: `SELECT name, price\nFROM dishes\nWHERE id = ${later[2]};`,
      wire: "to-app",
      table: dishes,
      test: [0],
      pick: [1, 3],
      done: every(dishes.rows.length),
      skip: lookedUp.skip,
      result: lookedUp.result,
      app: list(`${asha[1]}'s orders`, lookedUp.result, (r) => String(r[0]), (r) => `Order ${later[0]} · ${rupees(r[1])}`),
    },
    {
      title: "Pointing at nothing yet",
      say: `A foreign key may be NULL, meaning it points at nothing yet: orders ${and(waiting.result.rows.map((r) => r[0]))} are still waiting for a rider. What it can't hold is an id that doesn't exist. In Try it, insert an order for customer 99 and Postgres refuses.`,
      query: "SELECT id, rider_id\nFROM orders\nWHERE rider_id IS NULL;",
      wire: "to-app",
      table: orders,
      show: ORDER_KEYS,
      test: [3],
      pick: [0, 3],
      done: every(orders.rows.length),
      skip: waiting.skip,
      result: waiting.result,
      app: list("Waiting for a rider", waiting.result, (r) => `Order ${r[0]}`, () => "Finding a rider…"),
    },
  ],
  tryIt: {
    table: "orders",
    say: "Real Postgres, with real keys. Add an order for a customer who exists, then try one who doesn't, or reuse an id that's taken. Reset puts the orders back.",
    queries: [
      "INSERT INTO orders (id, customer_id, dish_id)\nVALUES (7, 3, 2);",
      { sql: "INSERT INTO orders (id, customer_id, dish_id)\nVALUES (8, 99, 1);", fails: true, because: "foreign key" },
      { sql: "INSERT INTO orders (id, customer_id, dish_id)\nVALUES (1, 3, 2);", fails: true, because: "duplicate key" },
      "SELECT *\nFROM orders\nWHERE dish_id = 1;",
    ],
  },
  quiz: [
    {
      q: "What makes a column a primary key?",
      options: ["Every row has a value and no two rows share one", "It holds the row's name", "It's the first column"],
      answer: 0,
      why: "A primary key names exactly one row, so it must be filled in and unique.",
    },
    {
      q: "One customer can have many orders. What is the link from customers to orders called?",
      options: ["One-to-one", "One-to-many", "No link"],
      answer: 1,
      why: "Each order points at one customer, and one customer can be pointed at by many orders.",
    },
    {
      q: "orders.customer_id is a foreign key. What happens if you save an order with customer_id 99, and no customer has id 99?",
      options: ["Postgres refuses to save it", "It's saved with NULL instead", "Postgres creates customer 99"],
      answer: 0,
      why: "A foreign key only accepts ids that exist in the table it points at (or NULL), so the insert fails with an error.",
    },
  ],
};
