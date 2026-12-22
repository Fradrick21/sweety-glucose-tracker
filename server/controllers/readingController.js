import pool from "../config/db.js";

import {
  validateReading,
  SLOT_LABELS,
} from "../utils/validateReading.js";

const READING_FIELDS = `
  id,
  user_id,
  TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
  time_slot,
  value,
  created_at,
  updated_at
`;

const isValidId = (id) => {
  return (
    /^[1-9]\d*$/.test(id) &&
    Number(id) <= 2147483647
  );
};

const duplicateMessage = (timeSlot) => {
  return `You already have an ${SLOT_LABELS[timeSlot]} reading for this date.`;
};

export const addReading = async (req, res) => {
  try {
    const { reading_date, time_slot, value } =
      req.body || {};

    const userId = req.user.id;

    // Validate input
    const validationError = validateReading({
      reading_date,
      time_slot,
      value,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Find existing readings for this date
    const existingReadings = await pool.query(
      `SELECT time_slot FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );

    // Check maximum daily readings
    if (existingReadings.rows.length >= 4) {
      return res.status(409).json({
        success: false,
        message: "You can add only 4 readings per day.",
      });
    }

    // Check duplicate slot
    const duplicate = existingReadings.rows.some(
      (reading) => reading.time_slot === time_slot
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage(time_slot),
      });
    }

    // Insert reading
    const result = await pool.query(
      `INSERT INTO readings
       (user_id, reading_date, time_slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_FIELDS}`,
      [userId, reading_date, time_slot, value]
    );

    return res.status(201).json({
      success: true,
      message: "Reading added successfully",
      reading: result.rows[0],
    });

  } catch (error) {
    // Handle concurrent duplicate insertion
    if (
      error.code === "23505" &&
      error.constraint === "unique_daily_slot"
    ) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage(req.body.time_slot),
      });
    }

    console.error("Add reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getReadings = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT ${READING_FIELDS}
       FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC,
         CASE time_slot
           WHEN 'morning' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           WHEN 'after_dinner' THEN 4
         END`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      readings: result.rows,
    });

  } catch (error) {
    console.error("Get readings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getReadingById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID",
      });
    }

    const result = await pool.query(
      `SELECT ${READING_FIELDS}
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      success: true,
      reading: result.rows[0],
    });

  } catch (error) {
    console.error("Get reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const updateReading = async (req, res) => {
  try {
    const { id } = req.params;
    const { reading_date, time_slot, value } =
      req.body || {};

    const userId = req.user.id;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID",
      });
    }

    // Validate updated data
    const validationError = validateReading({
      reading_date,
      time_slot,
      value,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    // Check reading ownership
    const existingReading = await pool.query(
      `SELECT id FROM readings
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (existingReading.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found",
      });
    }

    // Check other readings on selected date
    const otherReadings = await pool.query(
      `SELECT time_slot FROM readings
       WHERE user_id = $1
       AND reading_date = $2
       AND id != $3`,
      [userId, reading_date, id]
    );

    if (otherReadings.rows.length >= 4) {
      return res.status(409).json({
        success: false,
        message: "You can add only 4 readings per day.",
      });
    }

    const duplicate = otherReadings.rows.some(
      (reading) => reading.time_slot === time_slot
    );

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage(time_slot),
      });
    }

    // Update reading
    const result = await pool.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_FIELDS}`,
      [reading_date, time_slot, value, id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reading updated successfully",
      reading: result.rows[0],
    });

  } catch (error) {
    if (
      error.code === "23505" &&
      error.constraint === "unique_daily_slot"
    ) {
      return res.status(409).json({
        success: false,
        message: duplicateMessage(req.body.time_slot),
      });
    }

    console.error("Update reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


export const deleteReading = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reading ID",
      });
    }

    const result = await pool.query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Reading not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reading deleted successfully",
    });

  } catch (error) {
    console.error("Delete reading error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
