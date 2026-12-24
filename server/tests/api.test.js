import request from "supertest";
import bcrypt from "bcrypt";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

import {
  beforeAll,
  beforeEach,
  afterAll,
  describe,
  test,
  expect,
} from "@jest/globals";

import app from "../app.js";
import pool from "../config/db.js";

const uniqueId = randomUUID();

const userA = {
  name: "Test User A",
  email: `test-a-${uniqueId}@example.com`,
  password: "Test@12345",
};

const userB = {
  name: "Test User B",
  email: `test-b-${uniqueId}@example.com`,
  password: "Test@12345",
};

let tokenA;
let tokenB;
let userIdA;
let userIdB;
let testDatabaseVerified = false;

const sampleReading = {
  reading_date: "2024-03-15",
  time_slot: "morning",
  value: 110,
};

const addReading = (token, reading) => {
  return request(app)
    .post("/api/readings")
    .set("Authorization", `Bearer ${token}`)
    .send(reading);
};

// Runs once before all tests
beforeAll(async () => {
  const db = await pool.query(
    "SELECT current_database() AS name"
  );

  if (
    db.rows[0].name !== "sweety_test_db"
  ) {
    throw new Error(
      "Tests must use sweety_test_db."
    );
  }

  testDatabaseVerified = true;

  // Create tables automatically
  const schema = readFileSync(
    new URL("../database/schema.sql", import.meta.url),
    "utf8"
  );

  await pool.query(schema);

  // Register two independent test users
  const registrationA = await request(app)
    .post("/api/auth/register")
    .send(userA);

  expect(registrationA.statusCode).toBe(201);

  userIdA = registrationA.body.user.id;

  const registrationB = await request(app)
    .post("/api/auth/register")
    .send(userB);

  expect(registrationB.statusCode).toBe(201);

  userIdB = registrationB.body.user.id;

  // Login both users
  const loginA = await request(app)
    .post("/api/auth/login")
    .send({
      email: userA.email,
      password: userA.password,
    });

  expect(loginA.statusCode).toBe(200);

  tokenA = loginA.body.token;

  const loginB = await request(app)
    .post("/api/auth/login")
    .send({
      email: userB.email,
      password: userB.password,
    });

  expect(loginB.statusCode).toBe(200);

  tokenB = loginB.body.token;
});

// Reset only our test users' readings
beforeEach(async () => {
  await pool.query(
    `DELETE FROM readings
     WHERE user_id IN ($1, $2)`,
    [userIdA, userIdB]
  );
});

// Clean up after the tests
afterAll(async () => {
  try {
    if (testDatabaseVerified) {
      await pool.query(
        `DELETE FROM users
         WHERE email IN ($1, $2)`,
        [userA.email, userB.email]
      );
    }
  } finally {
    await pool.end();
  }
});


describe("Authentication APIs", () => {

  test("Passwords are stored as bcrypt hashes", async () => {
    const result = await pool.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [userIdA]
    );

    const hash = result.rows[0].password_hash;

    expect(hash).not.toBe(userA.password);

    expect(
      await bcrypt.compare(userA.password, hash)
    ).toBe(true);
  });

  test("Rejects duplicate email registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(userA);

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);
  });

  test("Rejects incorrect login password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userA.email,
        password: "wrong-password",
      });

    expect(response.statusCode).toBe(401);
  });

  test("Returns profile for valid JWT", async () => {
    const response = await request(app)
      .get("/api/auth/profile")
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.id).toBe(userIdA);

    expect(
      response.body.user.password_hash
    ).toBeUndefined();
  });

  test("Rejects protected requests without token", async () => {
    const response = await request(app)
      .get("/api/readings");

    expect(response.statusCode).toBe(401);
  });

  test("Rejects invalid JWT token", async () => {
    const response = await request(app)
      .get("/api/readings")
      .set(
        "Authorization",
        "Bearer invalid-token"
      );

    expect(response.statusCode).toBe(401);
  });

});


describe("Reading validation", () => {

  test.each([
    ["Missing value", undefined],
    ["Below minimum", 39],
    ["Above maximum", 601],
    ["Decimal value", 110.5],
    ["String value", "110"],
  ])(
    "Rejects invalid glucose value: %s",
    async (scenario, value) => {

      const response = await addReading(
        tokenA,
        {
          ...sampleReading,
          value,
        }
      );

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    }
  );

  test.each([40, 600])(
    "Accepts boundary glucose value %i",
    async (value) => {

      const response = await addReading(
        tokenA,
        {
          ...sampleReading,
          value,
        }
      );

      expect(response.statusCode).toBe(201);

      expect(
        response.body.reading.value
      ).toBe(value);
    }
  );

  test("Rejects future dates", async () => {
    const response = await addReading(
      tokenA,
      {
        ...sampleReading,
        reading_date: "9999-12-31",
      }
    );

    expect(response.statusCode).toBe(400);

    expect(response.body.message).toBe(
      "Date cannot be in the future."
    );
  });

  test("Rejects invalid calendar dates", async () => {
    const response = await addReading(
      tokenA,
      {
        ...sampleReading,
        reading_date: "2024-02-30",
      }
    );

    expect(response.statusCode).toBe(400);
  });

  test("Rejects invalid time slots", async () => {
    const response = await addReading(
      tokenA,
      {
        ...sampleReading,
        time_slot: "evening",
      }
    );

    expect(response.statusCode).toBe(400);
  });

  test("Rejects duplicate daily time slot", async () => {
    const first = await addReading(
      tokenA,
      sampleReading
    );

    expect(first.statusCode).toBe(201);

    const duplicate = await addReading(
      tokenA,
      sampleReading
    );

    expect(duplicate.statusCode).toBe(409);
  });

  test("Rejects more than four readings per day", async () => {
    const slots = [
      "morning",
      "after_breakfast",
      "after_lunch",
      "after_dinner",
    ];

    for (const slot of slots) {
      const response = await addReading(
        tokenA,
        {
          ...sampleReading,
          time_slot: slot,
        }
      );

      expect(response.statusCode).toBe(201);
    }

    const fifth = await addReading(
      tokenA,
      sampleReading
    );

    expect(fifth.statusCode).toBe(409);

    expect(fifth.body.message).toBe(
      "You can add only 4 readings per day."
    );
  });

});


describe("Reading CRUD and user isolation", () => {

  test("Creates, retrieves, updates and deletes a reading", async () => {

    // Create
    const created = await addReading(
      tokenA,
      sampleReading
    );

    expect(created.statusCode).toBe(201);

    const id = created.body.reading.id;

    // Read
    const fetched = await request(app)
      .get(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(fetched.statusCode).toBe(200);

    expect(
      fetched.body.reading.value
    ).toBe(110);

    // Update
    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        ...sampleReading,
        value: 125,
      });

    expect(updated.statusCode).toBe(200);

    expect(
      updated.body.reading.value
    ).toBe(125);

    // Delete
    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(deleted.statusCode).toBe(200);

    // Verify deletion
    const missing = await request(app)
      .get(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(missing.statusCode).toBe(404);

  });

  test("Users cannot access another user's readings", async () => {

    const created = await addReading(
      tokenA,
      sampleReading
    );

    expect(created.statusCode).toBe(201);

    const id = created.body.reading.id;

    // User B cannot read User A's record
    const fetched = await request(app)
      .get(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(fetched.statusCode).toBe(404);

    // User B cannot update User A's record
    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({
        ...sampleReading,
        value: 200,
      });

    expect(updated.statusCode).toBe(404);

    // User B cannot delete User A's record
    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenB}`);

    expect(deleted.statusCode).toBe(404);

    // User B cannot see User A's record in list
    const list = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${tokenB}`);

    expect(list.statusCode).toBe(200);
    expect(list.body.readings).toHaveLength(0);

    // Original reading is unchanged
    const original = await request(app)
      .get(`/api/readings/${id}`)
      .set("Authorization", `Bearer ${tokenA}`);

    expect(original.statusCode).toBe(200);

    expect(
      original.body.reading.value
    ).toBe(110);
  });

});


describe("Report APIs", () => {

  test("Calculates correct daily report statistics", async () => {

    const readings = [
      {
        time_slot: "morning",
        value: 110,
      },
      {
        time_slot: "after_breakfast",
        value: 145,
      },
      {
        time_slot: "after_lunch",
        value: 130,
      },
      {
        time_slot: "after_dinner",
        value: 150,
      },
    ];

    for (const reading of readings) {
      const response = await addReading(
        tokenA,
        {
          reading_date: "2024-03-15",
          ...reading,
        }
      );

      expect(response.statusCode).toBe(201);
    }

    // Another user's reading must be excluded
    const other = await addReading(
      tokenB,
      {
        ...sampleReading,
        value: 500,
      }
    );

    expect(other.statusCode).toBe(201);

    const response = await request(app)
      .get("/api/reports/daily")
      .query({ date: "2024-03-15" })
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(200);

    const report = response.body.report;

    expect(report.highest).toBe(150);
    expect(report.lowest).toBe(110);
    expect(report.average).toBe(133.8);
    expect(report.count).toBe(4);
    expect(report.readings).toHaveLength(4);

  });

  test("Month-to-date excludes later dates and previous months", async () => {

    const fixtures = [
      ["2024-02-29", 90],
      ["2024-03-01", 100],
      ["2024-03-15", 140],
      ["2024-03-16", 600],
    ];

    for (const [date, value] of fixtures) {
      const response = await addReading(
        tokenA,
        {
          ...sampleReading,
          reading_date: date,
          value,
        }
      );

      expect(response.statusCode).toBe(201);
    }

    const response = await request(app)
      .get("/api/reports/month-to-date")
      .query({ date: "2024-03-15" })
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(200);

    const report = response.body.report;

    expect(report.startDate).toBe("2024-03-01");
    expect(report.endDate).toBe("2024-03-15");
    expect(report.highest).toBe(140);
    expect(report.lowest).toBe(100);
    expect(report.average).toBe(120);
    expect(report.count).toBe(2);

  });

  test("Monthly report handles previous month and leap year", async () => {

    const fixtures = [
      ["2024-02-01", 100],
      ["2024-02-29", 150],
      ["2024-03-01", 200],
    ];

    for (const [date, value] of fixtures) {
      const response = await addReading(
        tokenA,
        {
          ...sampleReading,
          reading_date: date,
          value,
        }
      );

      expect(response.statusCode).toBe(201);
    }

    const response = await request(app)
      .get("/api/reports/monthly")
      .query({ date: "2024-03-15" })
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(200);

    const report = response.body.report;

    expect(report.startDate).toBe("2024-02-01");
    expect(report.endDate).toBe("2024-02-29");
    expect(report.highest).toBe(150);
    expect(report.lowest).toBe(100);
    expect(report.average).toBe(125);
    expect(report.count).toBe(2);

  });

  test("Handles empty reports correctly", async () => {

    const response = await request(app)
      .get("/api/reports/daily")
      .query({ date: "2024-03-15" })
      .set("Authorization", `Bearer ${tokenA}`);

    expect(response.statusCode).toBe(200);

    const report = response.body.report;

    expect(report.count).toBe(0);
    expect(report.highest).toBeNull();
    expect(report.lowest).toBeNull();
    expect(report.average).toBeNull();
    expect(report.readings).toHaveLength(0);

  });

});