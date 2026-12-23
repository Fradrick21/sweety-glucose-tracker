import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  SLOT_LABELS,
  formatDate,
  sortReadings,
} from "../utils/glucoseUtils";

const GlucoseChart = ({ readings }) => {
  const chronologicalReadings = [
    ...sortReadings(readings),
  ].sort((a, b) => {
    const slots = Object.keys(SLOT_LABELS);

    return (
      a.reading_date.localeCompare(b.reading_date) ||
      slots.indexOf(a.time_slot) -
        slots.indexOf(b.time_slot)
    );
  });

  const chartData = chronologicalReadings.map(
    (reading) => ({
      date: formatDate(reading.reading_date),
      slot: SLOT_LABELS[reading.time_slot],
      value: reading.value,
    })
  );

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm">

      <h2 className="text-xl font-bold">
        Glucose trends
      </h2>

      <p className="text-sm text-slate-500 mt-1 mb-6">
        Recorded glucose readings for the selected period.
      </p>

      {chartData.length === 0 ? (
        <div className="py-12 text-center text-slate-500">
          No readings available to display.
        </div>
      ) : (
        <div className="w-full h-80">

          <ResponsiveContainer width="100%" height="100%">

            <LineChart
              data={chartData}
              margin={{
                top: 10,
                right: 20,
                left: 0,
                bottom: 10,
              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                interval="preserveStartEnd"
              />

              <YAxis
                tick={{ fontSize: 12 }}
                width={45}
              />

              <Tooltip
                formatter={(value, name, item) => [
                  `${value} mg/dl`,
                  item.payload.slot,
                ]}
              />

              <Line
                type="linear"
                dataKey="value"
                stroke="#0d9488"
                strokeWidth={3}
                dot={{ r: 3 }}
                activeDot={{ r: 6 }}
                name="Glucose"
              />

            </LineChart>

          </ResponsiveContainer>

        </div>
      )}

    </section>
  );
};

export default GlucoseChart;