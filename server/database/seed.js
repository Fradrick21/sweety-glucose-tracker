import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { readFileSync } from "node:fs";
import { getTodayDate } from "../utils/dateUtils.js";

const demoUser = {
  name: "Demo User",
  email: "demo@example.com",
  password: "Sweety@12345",
};

const timeSlots = [
  "morning",
  "after_breakfast",
  "after_lunch",
  "after_dinner",
];

// Convert date to YYYY-MM-DD
const formatDate = (date) => {
  return date.toISOString().slice(0, 10);
};

// Generate sample reading dates
const generateDates = () => {
  const today = new Date(
    `${getTodayDate()}T00:00:00Z`
  );

  const dates = new Set();

  // Last seven days
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);

    date.setUTCDate(date.getUTCDate() - i);

    dates.add(formatDate(date));
  }

  // Previous month
  const previousMonth = new Date(today);

  previousMonth.setUTCDate(1);
  previousMonth.setUTCMonth(
    previousMonth.getUTCMonth() - 1
  );

  const lastDay = new Date(today);
  lastDay.setUTCDate(0);

  const sampleDays = [
    1,
    5,
    10,
    15,
    lastDay.getUTCDate(),
  ];

  for (const day of sampleDays) {
    const date = new Date(previousMonth);

    date.setUTCDate(day);

    dates.add(formatDate(date));
  }

  return [...dates].sort();
};

// Generate fictional sample values
const generateValue = (date, slotIndex) => {
  const day = Number(date.slice(-2));

  const baseValues = [105, 135, 125, 140];

  return (
    baseValues[slotIndex] +
    ((day * 7 + slotIndex * 3) % 25)
  );
};

// Seed the database
const seedDatabase = async () => {
  let client;

  try {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Demo seeding is not allowed in production."
      );
    }

    client = await pool.connect();

    // Verify target database
    const database = await client.query(
      "SELECT current_database() AS name"
    );

    if (database.rows[0].name !== "sweety_db") {
      throw new Error(
        "Seed script must run against sweety_db."
      );
    }

    await client.query("BEGIN");

    // Create tables if they do not exist
    const schema = readFileSync(
      new URL("./schema.sql", import.meta.url),
      "utf8"
    );

    await client.query(schema);

    // Hash demo password
    const hashedPassword = await bcrypt.hash(
      demoUser.password,
      12
    );

    // Create demo user if not already present
    const result = await client.query(
      `INSERT INTO users
       (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [
        demoUser.name,
        demoUser.email,
        hashedPassword,
      ]
    );

    let userId;

    if (result.rows.length > 0) {
      userId = result.rows[0].id;

      console.log("Demo user created.");
    } else {
      const existing = await client.query(
        `SELECT id, password_hash
         FROM users
         WHERE email = $1`,
        [demoUser.email]
      );

      const user = existing.rows[0];

      // Avoid modifying an unrelated account
      const passwordMatches =
        user &&
        await bcrypt.compare(
          demoUser.password,
          user.password_hash
        );

      if (!passwordMatches) {
        throw new Error(
          "Demo email already exists with different credentials."
        );
      }

      userId = user.id;

      console.log("Demo user already exists.");
    }

    const dates = generateDates();

    let insertedCount = 0;

    // Insert sample readings
    for (const date of dates) {
      for (
        let i = 0;
        i < timeSlots.length;
        i++
      ) {
        const value = generateValue(date, i);

        const reading = await client.query(
          `INSERT INTO readings
           (user_id, reading_date, time_slot, value)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT
           (user_id, reading_date, time_slot)
           DO NOTHING`,
          [
            userId,
            date,
            timeSlots[i],
            value,
          ]
        );

        insertedCount += reading.rowCount;
      }
    }

    await client.query("COMMIT");

    console.log("\nDatabase seeded successfully!");
    console.log(`New readings: ${insertedCount}`);
    console.log(`Sample dates: ${dates.length}`);

    console.log("\nDemo credentials:");
    console.log(`Email: ${demoUser.email}`);
    console.log(`Password: ${demoUser.password}`);

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Seeding failed:", error.message);

    process.exitCode = 1;

  } finally {
    if (client) {
      client.release();
    }

    await pool.end();
  }
};

seedDatabase();