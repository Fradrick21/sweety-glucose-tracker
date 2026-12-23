import { useEffect, useState } from "react";

import {
  ArrowUp,
  ArrowDown,
  Activity,
  ListChecks,
} from "lucide-react";

import api from "../api/axios";
import { useAuth } from "../hooks/useAuth";

import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import ReadingForm from "../components/ReadingForm";
import ReadingTable from "../components/ReadingTable";

import {
  getTodayDate,
  formatDate,
  sortReadings,
  SLOT_LABELS,
} from "../utils/glucoseUtils";

const Dashboard = () => {
  const { user } = useAuth();

  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingReading, setEditingReading] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [filterDate, setFilterDate] = useState("");

  const today = getTodayDate();

  // Fetch readings when dashboard opens
  useEffect(() => {
    const controller = new AbortController();

    const fetchReadings = async () => {
      try {
        const response = await api.get("/readings", {
          signal: controller.signal,
        });

        setReadings(
          sortReadings(response.data.readings)
        );
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error.response?.data?.message ||
            "Unable to load readings. Please refresh."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchReadings();

    return () => controller.abort();
  }, []);

  // Get today's readings
  const todayReadings = readings.filter(
    (reading) => reading.reading_date === today
  );

  const values = todayReadings.map(
    (reading) => reading.value
  );

  const highest = values.length
    ? Math.max(...values)
    : "—";

  const lowest = values.length
    ? Math.min(...values)
    : "—";

  const average = values.length
    ? (
        values.reduce((sum, value) => sum + value, 0) /
        values.length
      ).toFixed(1)
    : "—";

  // Filter reading history
  const filteredReadings = filterDate
    ? readings.filter(
        (reading) => reading.reading_date === filterDate
      )
    : readings;

  // Handle successful add or update
  const handleSuccess = (reading, message) => {
    setReadings((previous) => {
      const exists = previous.some(
        (item) => item.id === reading.id
      );

      const updated = exists
        ? previous.map((item) =>
            item.id === reading.id ? reading : item
          )
        : [...previous, reading];

      return sortReadings(updated);
    });

    setEditingReading(null);
    setFilterDate(reading.reading_date);
    setSuccess(message);
    setError("");
  };

  // Open edit form
  const handleEdit = (reading) => {
    setEditingReading(reading);
    setError("");
    setSuccess("");

    document
      .getElementById("reading-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // Cancel edit
  const handleCancel = () => {
    setEditingReading(null);
  };

  // Delete reading
  const handleDelete = async (reading) => {
    const confirmed = window.confirm(
      `Delete the ${SLOT_LABELS[reading.time_slot]} reading for ${formatDate(reading.reading_date)}?`
    );

    if (!confirmed) return;

    setDeletingId(reading.id);
    setError("");
    setSuccess("");

    try {
      const response = await api.delete(
        `/readings/${reading.id}`
      );

      setReadings((previous) =>
        previous.filter(
          (item) => item.id !== reading.id
        )
      );

      if (editingReading?.id === reading.id) {
        setEditingReading(null);
      }

      setSuccess(response.data.message);

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to delete reading."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">

      <Sidebar />

      <main className="lg:ml-64 p-4 md:p-8">

        <div className="max-w-7xl mx-auto">

          {/* Dashboard heading */}

          <section id="overview" className="mb-8">

            <p className="text-sm text-slate-500 mb-2">
              {formatDate(today)}
            </p>

            <h1 className="text-3xl font-bold">
              Welcome, {user.name}!
            </h1>

            <p className="text-slate-500 mt-2">
              Track and manage your daily glucose readings.
            </p>

          </section>

          {/* Success message */}

          {success && (
            <div role="status" className="mb-6 bg-teal-50 border border-teal-200 text-teal-800 p-4 rounded-xl flex justify-between gap-3">

              <span>{success}</span>

              <button onClick={() => setSuccess("")}>
                Dismiss
              </button>

            </div>
          )}

          {/* Error message */}

          {error && (
            <div role="alert" className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
              {error}
            </div>
          )}

          <h2 className="text-lg font-semibold mb-4">
            Today's overview
          </h2>

          {/* Summary cards */}

          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-5 mb-8">

            <StatCard
              title="Highest"
              value={loading || error ? "—" : highest}
              unit="mg/dl"
              icon={ArrowUp}
            />

            <StatCard
              title="Lowest"
              value={loading || error ? "—" : lowest}
              unit="mg/dl"
              icon={ArrowDown}
            />

            <StatCard
              title="Average"
              value={loading || error ? "—" : average}
              unit="mg/dl"
              icon={Activity}
            />

            <StatCard
              title="Recorded"
              value={
                loading || error
                  ? "—"
                  : `${todayReadings.length}/4`
              }
              unit="readings"
              icon={ListChecks}
            />

          </div>

          {/* Reading form and daily slots */}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">

            <ReadingForm
              key={editingReading?.id ?? "add"}
              editingReading={editingReading}
              onSuccess={handleSuccess}
              onCancel={handleCancel}
            />

            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">

              <h2 className="text-xl font-bold mb-5">
                Today's readings
              </h2>

              {Object.entries(SLOT_LABELS).map(
                ([slot, label]) => {
                  const reading = todayReadings.find(
                    (item) => item.time_slot === slot
                  );

                  return (
                    <div
                      key={slot}
                      className="flex items-center justify-between border-b border-slate-100 last:border-b-0 py-5 gap-3"
                    >

                      <div>
                        <p className="font-medium">
                          {label}
                        </p>

                        <p className="text-xs text-slate-500 mt-1">
                          {loading
                            ? "Loading..."
                            : reading
                              ? "Recorded"
                              : error
                                ? "Unavailable"
                                : "Not recorded"}
                        </p>
                      </div>

                      <div className="text-right">
                        {reading ? (
                          <>
                            <span className="text-xl font-bold text-teal-700">
                              {reading.value}
                            </span>

                            <p className="text-xs text-slate-500">
                              mg/dl
                            </p>
                          </>
                        ) : (
                          <span className="text-slate-400">
                            —
                          </span>
                        )}
                      </div>

                    </div>
                  );
                }
              )}

            </section>

          </div>

          {/* Reading history */}

          <section
            id="readings"
            className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
          >

            <div className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">

              <div>
                <h2 className="text-xl font-bold">
                  Reading history
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  {filteredReadings.length} readings
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">

                <input
                  type="date"
                  aria-label="Filter readings by date"
                  value={filterDate}
                  max={today}
                  onChange={(e) =>
                    setFilterDate(e.target.value)
                  }
                  className="border border-slate-300 px-3 py-2 rounded-lg text-sm"
                />

                <button
                  onClick={() => setFilterDate("")}
                  className="text-sm text-teal-700 font-medium hover:underline"
                >
                  All dates
                </button>

              </div>

            </div>

            {loading ? (
              <div className="p-10 text-center text-slate-500">
                Loading readings...
              </div>
            ) : (
              <ReadingTable
                readings={filteredReadings}
                onEdit={handleEdit}
                onDelete={handleDelete}
                deletingId={deletingId}
              />
            )}

          </section>

        </div>

      </main>

    </div>
  );
};

export default Dashboard;