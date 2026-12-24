import dotenv from "dotenv";

dotenv.config();

// Use a separate database for all tests
process.env.NODE_ENV = "test";
process.env.DB_NAME = "sweety_test_db";

// Test-only JWT secret
process.env.JWT_SECRET =
  "sweety-integration-test-secret-not-for-production";