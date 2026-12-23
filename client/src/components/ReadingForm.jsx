import { useState } from "react";
import { Plus, Save, X } from "lucide-react";

import api from "../api/axios";

import {
  SLOT_LABELS,
  getTodayDate,
} from "../utils/glucoseUtils";

const ReadingForm = ({
  editingReading,
  onSuccess,
  onCancel,
}) => {
  const [form, setForm] = useState({
    reading_date: editingReading?.reading_date || getTodayDate(),
    time_slot: editingReading?.time_slot || "morning",
    value: editingReading?.value ?? "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Required value validation
    if (String(form.value).trim() === "") {
      setError("Please enter a glucose value.");
      return;
    }

    const numericValue = Number(form.value);

    // Whole number and range validation
    if (
      !Number.isInteger(numericValue) ||
      numericValue < 40 ||
      numericValue > 600
    ) {
      setError(
        "Value must be a whole number between 40 and 600 mg/dl."
      );
      return;
    }

    if (!form.reading_date) {
      setError("Please select a date.");
      return;
    }

    if (form.reading_date > getTodayDate()) {
      setError("Date cannot be in the future.");
      return;
    }

    const payload = {
      reading_date: form.reading_date,
      time_slot: form.time_slot,
      value: numericValue,
    };

    setLoading(true);

    try {
      let response;

      if (editingReading) {
        response = await api.put(
          `/readings/${editingReading.id}`,
          payload
        );
      } else {
        response = await api.post(
          "/readings",
          payload
        );
      }

      onSuccess(
        response.data.reading,
        response.data.message
      );

      setForm({
        reading_date: getTodayDate(),
        time_slot: "morning",
        value: "",
      });

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to save reading. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <section
      id="reading-form"
      className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
    >

      <div className="flex justify-between items-center mb-5">
        <h2 className="text-xl font-bold">
          {editingReading ? "Edit reading" : "Add reading"}
        </h2>

        {editingReading && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Cancel editing"
            className="text-slate-500 hover:text-slate-800"
          >
            <X size={22} />
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 rounded-xl p-3 mb-4 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5"
      >

        <div>
          <label htmlFor="reading-date" className="block text-sm font-medium mb-2">
            Date
          </label>

          <input
            id="reading-date"
            type="date"
            name="reading_date"
            value={form.reading_date}
            max={getTodayDate()}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="time-slot" className="block text-sm font-medium mb-2">
            Time slot
          </label>

          <select
            id="time-slot"
            name="time_slot"
            value={form.time_slot}
            onChange={handleChange}
            className={inputClass}
          >
            {Object.entries(SLOT_LABELS).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label htmlFor="glucose-value" className="block text-sm font-medium mb-2">
            Glucose value (mg/dl)
          </label>

          <input
            id="glucose-value"
            type="number"
            name="value"
            min="40"
            max="600"
            step="1"
            value={form.value}
            onChange={handleChange}
            placeholder="Enter glucose value"
            required
            className={inputClass}
          />

          <p className="text-xs text-slate-500 mt-2">
            Accepted range: 40–600 mg/dl.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-3 font-semibold transition disabled:opacity-50"
        >
          {editingReading
            ? <Save size={19} />
            : <Plus size={19} />}

          {loading
            ? "Saving..."
            : editingReading
              ? "Update reading"
              : "Save reading"}
        </button>

      </form>

    </section>
  );
};

export default ReadingForm;