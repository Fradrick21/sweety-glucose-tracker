import pool from "../config/db.js";

import {
  getTodayDate,
  isValidDate,
  getReportDateRange,
} from "../utils/dateUtils.js";

// Reusable report generator
const generateReport = async (req, res, type) => {
  try {
    const userId = req.user.id;

    const selectedDate =
      req.query.date === undefined
        ? getTodayDate()
        : req.query.date;

    // Validate selected date
    if (!isValidDate(selectedDate)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid date in YYYY-MM-DD format.",
      });
    }

    if (selectedDate > getTodayDate()) {
      return res.status(400).json({
        success: false,
        message: "Date cannot be in the future.",
      });
    }

    // Calculate report date range
    const { startDate, endDate } =
      getReportDateRange(type, selectedDate);

    // Calculate report statistics
    const result = await pool.query(
      `SELECT
        MAX(value) AS highest,
        MIN(value) AS lowest,
        ROUND(AVG(value), 1) AS average,
        COUNT(*)::INTEGER AS count
       FROM readings
       WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3`,
      [userId, startDate, endDate]
    );

    const stats = result.rows[0];

    const report = {
      type,
      selectedDate,
      startDate,
      endDate,
      highest: stats.highest,
      lowest: stats.lowest,
      average:
        stats.average === null
          ? null
          : Number(stats.average),
      count: stats.count,
    };

    // Include individual readings for daily report
    if (type === "daily") {
      const dailyReadings = await pool.query(
        `SELECT
          id,
          TO_CHAR(
            reading_date, 'YYYY-MM-DD'
          ) AS reading_date,
          time_slot,
          value
         FROM readings
         WHERE user_id = $1
         AND reading_date = $2
         ORDER BY CASE time_slot
           WHEN 'morning' THEN 1
           WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3
           WHEN 'after_dinner' THEN 4
         END`,
        [userId, selectedDate]
      );

      report.readings = dailyReadings.rows;
    }

    return res.status(200).json({
      success: true,
      message:
        report.count === 0
          ? "No readings found for this period."
          : "Report generated successfully.",
      report,
    });

  } catch (error) {
    console.error("Report error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Daily report
export const getDailyReport = (req, res) => {
  return generateReport(req, res, "daily");
};

// Month-to-date report
export const getMonthToDateReport = (req, res) => {
  return generateReport(req, res, "month-to-date");
};

// Previous-month report
export const getMonthlyReport = (req, res) => {
  return generateReport(req, res, "monthly");
};