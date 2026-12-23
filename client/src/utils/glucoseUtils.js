export const SLOT_LABELS = {
  morning: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

export const getTodayDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type) =>
    parts.find((part) => part.type === type).value;

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
};

export const formatDate = (date) => {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }
  );
};

export const sortReadings = (readings) => {
  const slots = Object.keys(SLOT_LABELS);

  return [...readings].sort(
    (a, b) =>
      b.reading_date.localeCompare(a.reading_date) ||
      slots.indexOf(a.time_slot) -
        slots.indexOf(b.time_slot)
  );
};