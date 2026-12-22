import {
  getTodayDate,
  isValidDate,
} from "./dateUtils.js";

export const SLOT_LABELS = {
  morning: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

export const validateReading = (data = {}) => {
  const { reading_date, time_slot, value } = data;

  // Value is required
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return "Please enter a glucose value.";
  }

  // Validate whole number and range
  if (
    !Number.isInteger(value) ||
    value < 40 ||
    value > 600
  ) {
    return "Value must be a whole number between 40 and 600 mg/dl.";
  }

  // Validate date
  if (!isValidDate(reading_date)) {
    return "Please enter a valid date in YYYY-MM-DD format.";
  }

  // Prevent future dates
  if (reading_date > getTodayDate()) {
    return "Date cannot be in the future.";
  }

  // Validate time slot
  if (!Object.hasOwn(SLOT_LABELS, time_slot)) {
    return "Please select a valid time slot.";
  }

  return null;
};