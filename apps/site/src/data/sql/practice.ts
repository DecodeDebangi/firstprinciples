/**
 * LeetCode SQL problems to practise each lesson on, shown at the end of the lesson. Most are from LeetCode's
 * "Top SQL 50" list. Keys are lesson slugs (verify-sql checks each is a live lesson); a lesson about Postgres's
 * insides or app design has none, since LeetCode doesn't test those.
 */
export interface Practice { n: number; title: string; slug: string }

const p = (n: number, title: string, slug: string): Practice => ({ n, title, slug });

export const practice: Record<string, Practice[]> = {
  "where-keep-some-rows": [p(1757, "Recyclable and Low Fat Products", "recyclable-and-low-fat-products"), p(620, "Not Boring Movies", "not-boring-movies")],
  "and-or-and-not": [p(595, "Big Countries", "big-countries")],
  "null-the-missing-value": [p(584, "Find Customer Referee", "find-customer-referee")],
  "order-by-and-limit": [p(1148, "Article Views I", "article-views-i")],
  "distinct": [p(1148, "Article Views I", "article-views-i")],
  "case": [p(610, "Triangle Judgement", "triangle-judgement"), p(627, "Swap Sex of Employees", "swap-sex-of-employees")],
  "like-and-in": [p(1527, "Patients With a Condition", "patients-with-a-condition"), p(1517, "Find Users With Valid E-Mails", "find-users-with-valid-e-mails")],
  "inner-join": [p(1068, "Product Sales Analysis I", "product-sales-analysis-i")],
  "left-join": [p(1378, "Replace Employee ID With The Unique Identifier", "replace-employee-id-with-the-unique-identifier"), p(175, "Combine Two Tables", "combine-two-tables"), p(577, "Employee Bonus", "employee-bonus")],
  "on-vs-where": [p(1280, "Students and Examinations", "students-and-examinations")],
  "self-join": [p(1731, "The Number of Employees Which Report to Each Employee", "the-number-of-employees-which-report-to-each-employee"), p(181, "Employees Earning More Than Their Managers", "employees-earning-more-than-their-managers"), p(197, "Rising Temperature", "rising-temperature"), p(1661, "Average Time of Process per Machine", "average-time-of-process-per-machine")],
  "exists-and-not-exists": [p(183, "Customers Who Never Order", "customers-who-never-order"), p(1581, "Customer Who Visited but Did Not Make Any Transactions", "customer-who-visited-but-did-not-make-any-transactions")],
  "aggregates": [p(1075, "Project Employees I", "project-employees-i"), p(1211, "Queries Quality and Percentage", "queries-quality-and-percentage")],
  "group-by": [p(2356, "Number of Unique Subjects Taught by Each Teacher", "number-of-unique-subjects-taught-by-each-teacher"), p(1729, "Find Followers Count", "find-followers-count"), p(1633, "Percentage of Users Attended a Contest", "percentage-of-users-attended-a-contest")],
  "having-vs-where": [p(596, "Classes With at Least 5 Students", "classes-with-at-least-5-students"), p(182, "Duplicate Emails", "duplicate-emails"), p(570, "Managers with at Least 5 Direct Reports", "managers-with-at-least-5-direct-reports")],
  "count-star-vs-column": [p(1934, "Confirmation Rate", "confirmation-rate")],
  "join-fan-out": [p(1251, "Average Selling Price", "average-selling-price")],
  "dates-and-time-zones": [p(1141, "User Activity for the Past 30 Days I", "user-activity-for-the-past-30-days-i"), p(1193, "Monthly Transactions I", "monthly-transactions-i"), p(1327, "List the Products Ordered in a Period", "list-the-products-ordered-in-a-period")],
  "subqueries": [p(176, "Second Highest Salary", "second-highest-salary"), p(619, "Biggest Single Number", "biggest-single-number"), p(1978, "Employees Whose Manager Left the Company", "employees-whose-manager-left-the-company")],
  "correlated-subqueries": [p(1070, "Product Sales Analysis III", "product-sales-analysis-iii"), p(1164, "Product Price at a Given Date", "product-price-at-a-given-date")],
  "ctes": [p(1174, "Immediate Food Delivery II", "immediate-food-delivery-ii"), p(550, "Game Play Analysis IV", "game-play-analysis-iv")],
  "set-operations": [p(1789, "Primary Department for Each Employee", "primary-department-for-each-employee"), p(1907, "Count Salary Categories", "count-salary-categories"), p(1341, "Movie Rating", "movie-rating")],
  "row-number-rank-dense-rank": [p(178, "Rank Scores", "rank-scores")],
  "top-n-per-group": [p(185, "Department Top Three Salaries", "department-top-three-salaries"), p(184, "Department Highest Salary", "department-highest-salary")],
  "running-totals": [p(1204, "Last Person to Fit in the Bus", "last-person-to-fit-in-the-bus"), p(1321, "Restaurant Growth", "restaurant-growth")],
  "lag-and-lead": [p(180, "Consecutive Numbers", "consecutive-numbers"), p(626, "Exchange Seats", "exchange-seats")],
  "insert-update-delete": [p(196, "Delete Duplicate Emails", "delete-duplicate-emails"), p(627, "Swap Sex of Employees", "swap-sex-of-employees")],
  "everyday-functions": [p(1667, "Fix Names in a Table", "fix-names-in-a-table"), p(1683, "Invalid Tweets", "invalid-tweets"), p(1484, "Group Sold Products By The Date", "group-sold-products-by-the-date")],
  "more-join-types": [p(1280, "Students and Examinations", "students-and-examinations"), p(1045, "Customers Who Bought All Products", "customers-who-bought-all-products")],
  "filter-and-pivoting": [p(1193, "Monthly Transactions I", "monthly-transactions-i"), p(585, "Investments in 2016", "investments-in-2016")],
  "functions-procedures-and-triggers": [p(177, "Nth Highest Salary", "nth-highest-salary")],
  "lateral-joins": [p(1164, "Product Price at a Given Date", "product-price-at-a-given-date")],
};

export const leetcodeUrl = (x: Practice) => `https://leetcode.com/problems/${x.slug}/`;
