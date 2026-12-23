export const getTodayDate = () => {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
};

export const isValidDate = (date) => {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date &&
    date.slice(0, 4) !== "0000"
  );
};

export const getReportDateRange = (type, selectedDate) => {
  const date = new Date(`${selectedDate}T00:00:00Z`);

  const formatDate = (value) => {
    return value.toISOString().slice(0, 10);
  };

  // Daily report
  if (type === "daily") {
    return {
      startDate: selectedDate,
      endDate: selectedDate,
    };
  }

  // Month-to-date report
  if (type === "month-to-date") {
    const firstDay = new Date(date);

    firstDay.setUTCDate(1);

    return {
      startDate: formatDate(firstDay),
      endDate: selectedDate,
    };
  }

  // Previous-month report
  if (type === "monthly") {
    const firstDay = new Date(date);

    firstDay.setUTCDate(1);
    firstDay.setUTCMonth(firstDay.getUTCMonth() - 1);

    const lastDay = new Date(date);

    lastDay.setUTCDate(0);

    return {
      startDate: formatDate(firstDay),
      endDate: formatDate(lastDay),
    };
  }

  throw new Error("Invalid report type");
};