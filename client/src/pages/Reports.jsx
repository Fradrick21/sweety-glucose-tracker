import { useState, useEffect } from "react";

import {
  ArrowUp,
  ArrowDown,
  Activity,
  ListChecks,
  CalendarDays,
  ChartNoAxesCombined,
} from "lucide-react";

import api from "../api/axios";

import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import GlucoseChart from "../components/GlucoseChart";

import {
  getTodayDate,
  formatDate,
  SLOT_LABELS,
} from "../utils/glucoseUtils";

const REPORT_TYPES = [
  {
    value: "daily",
    label: "Daily",
  },
  {
    value: "month-to-date",
    label: "Month-to-date",
  },
  {
    value: "monthly",
    label: "Monthly",
  },
];

const Reports = () => {
  const [selectedDate, setSelectedDate] =
    useState(getTodayDate);

  const [reportType, setReportType] =
    useState("daily");

  const [result, setResult] = useState(null);

  // Identify the currently selected report
  const requestKey = `${reportType}:${selectedDate}`;

  const loading = result?.key !== requestKey;

  const report = loading
    ? null
    : result.report;

  const error = loading
    ? ""
    : result.error;

  const chartReadings = loading
    ? []
    : result.chartReadings;

  const chartError = loading
    ? ""
    : result.chartError;

  // Fetch report when date or report type changes
  useEffect(() => {
    const controller = new AbortController();

    const fetchReport = async () => {
      try {
        const response = await api.get(
          `/reports/${reportType}`,
          {
            params: { date: selectedDate },
            signal: controller.signal,
          }
        );

        const reportData = response.data.report;

        let readings = reportData.readings || [];
        let trendError = "";

        // Fetch individual values for monthly charts
        if (
          reportType !== "daily" &&
          reportData.count > 0
        ) {
          try {
            const readingResponse = await api.get(
              "/readings",
              {
                signal: controller.signal,
              }
            );

            readings =
              readingResponse.data.readings.filter(
                (reading) =>
                  reading.reading_date >= reportData.startDate &&
                  reading.reading_date <= reportData.endDate
              );

          } catch {
            trendError =
              "Unable to load the glucose trend chart.";
          }
        }

        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            report: reportData,
            chartReadings: readings,
            chartError: trendError,
            error: "",
          });
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            report: null,
            chartReadings: [],
            chartError: "",
            error:
              error.response?.data?.message ||
              "Unable to generate report. Please try again.",
          });
        }
      }
    };

    fetchReport();

    return () => controller.abort();

  }, [reportType, selectedDate, requestKey]);

  return (
    <div className="min-h-screen bg-slate-50">

      <Sidebar />

      <main className="lg:ml-64 p-4 md:p-8">

        <div className="max-w-7xl mx-auto">

          {/* Page heading */}

          <div className="mb-8">
            <h1 className="text-3xl font-bold">
              Glucose reports
            </h1>

            <p className="text-slate-500 mt-2">
              Review your glucose readings over time.
            </p>
          </div>

          {/* Report controls */}

          <section className="bg-white border border-slate-200 rounded-2xl p-5 mb-6 shadow-sm">

            <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">

              <div>
                <p className="text-sm font-medium mb-3">
                  Report type
                </p>

                <div className="flex flex-wrap gap-2">

                  {REPORT_TYPES.map((type) => (
                    <button
                      key={type.value}
                      onClick={() =>
                        setReportType(type.value)
                      }
                      aria-pressed={
                        reportType === type.value
                      }
                      className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                        reportType === type.value
                          ? "bg-teal-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}

                </div>
              </div>

              <div>
                <label
                  htmlFor="report-date"
                  className="block text-sm font-medium mb-3"
                >
                  Select date
                </label>

                <input
                  id="report-date"
                  type="date"
                  value={selectedDate}
                  max={getTodayDate()}
                  onChange={(e) => {
                    if (
                      e.target.value &&
                      e.target.value <= getTodayDate()
                    ) {
                      setSelectedDate(e.target.value);
                    }
                  }}
                  className="w-full border border-slate-300 px-4 py-2.5 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

            </div>

          </section>

          {/* Loading state */}

          {loading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
              Generating report...
            </div>
          )}

          {/* Error state */}

          {!loading && error && (
            <div role="alert" className="bg-red-50 text-red-700 border border-red-200 p-4 rounded-xl">
              {error}
            </div>
          )}

          {/* Report results */}

          {!loading && report && (
            <>

              {/* Date range */}

              <div className="flex items-center gap-2 text-slate-500 text-sm mb-5">
                <CalendarDays size={18} />

                <span>
                  {formatDate(report.startDate)}

                  {report.startDate !== report.endDate &&
                    ` – ${formatDate(report.endDate)}`}
                </span>
              </div>

              {/* Statistics */}

              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-5 mb-6">

                <StatCard
                  title="Highest reading"
                  value={report.highest ?? "—"}
                  unit="mg/dl"
                  icon={ArrowUp}
                />

                <StatCard
                  title="Lowest reading"
                  value={report.lowest ?? "—"}
                  unit="mg/dl"
                  icon={ArrowDown}
                />

                <StatCard
                  title="Average reading"
                  value={
                    report.average === null
                      ? "—"
                      : Number(report.average).toFixed(1)
                  }
                  unit="mg/dl"
                  icon={Activity}
                />

                <StatCard
                  title="Total readings"
                  value={report.count}
                  unit="readings"
                  icon={ListChecks}
                />

              </div>

              {/* Empty state */}

              {report.count === 0 ? (

                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">

                  <div className="w-16 h-16 bg-teal-50 text-teal-600 mx-auto rounded-full flex items-center justify-center mb-4">
                    <ChartNoAxesCombined size={30} />
                  </div>

                  <h2 className="text-xl font-bold">
                    No readings yet
                  </h2>

                  <p className="text-slate-500 mt-2 text-sm">
                    There are no glucose readings for the selected period.
                  </p>

                </div>

              ) : (

                <div className="space-y-6">

                  {/* Daily report readings */}

                  {reportType === "daily" && (
                    <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

                      <h2 className="text-xl font-bold mb-5">
                        Daily readings
                      </h2>

                      <div>

                        {Object.entries(SLOT_LABELS).map(
                          ([slot, label]) => {
                            const reading =
                              report.readings.find(
                                (item) =>
                                  item.time_slot === slot
                              );

                            return (
                              <div
                                key={slot}
                                className="flex items-center justify-between gap-3 border-b border-slate-100 last:border-b-0 py-4"
                              >

                                <span className="font-medium">
                                  {label}
                                </span>

                                {reading ? (
                                  <span className="font-semibold text-teal-700">
                                    {reading.value} mg/dl
                                  </span>
                                ) : (
                                  <span className="text-sm text-slate-400">
                                    Not recorded
                                  </span>
                                )}

                              </div>
                            );
                          }
                        )}

                      </div>

                    </section>
                  )}

                  {/* Glucose trend chart */}

                  {chartError ? (
                    <p className="bg-amber-50 text-amber-800 rounded-xl p-4">
                      {chartError}
                    </p>
                  ) : (
                    <GlucoseChart
                      readings={chartReadings}
                    />
                  )}

                </div>

              )}

            </>
          )}

        </div>

      </main>

    </div>
  );
};

export default Reports;