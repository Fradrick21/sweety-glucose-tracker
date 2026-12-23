import {
  Pencil,
  Trash2,
  Droplet,
} from "lucide-react";

import {
  SLOT_LABELS,
  formatDate,
} from "../utils/glucoseUtils";

const ReadingTable = ({
  readings,
  onEdit,
  onDelete,
  deletingId,
}) => {
  if (readings.length === 0) {
    return (
      <div className="py-14 text-center">

        <div className="w-14 h-14 mx-auto bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mb-4">
          <Droplet size={25} />
        </div>

        <h3 className="font-semibold text-lg">
          No readings found
        </h3>

        <p className="text-slate-500 text-sm mt-2">
          Add a reading or choose a different date.
        </p>

      </div>
    );
  }

  return (
    <div className="overflow-x-auto">

      <table className="w-full text-sm text-left whitespace-nowrap">

        <thead className="bg-slate-50 text-slate-600">

          <tr>
            <th className="p-4 font-medium">Date</th>
            <th className="p-4 font-medium">Time slot</th>
            <th className="p-4 font-medium">Glucose</th>
            <th className="p-4 font-medium">Actions</th>
          </tr>

        </thead>

        <tbody className="divide-y divide-slate-100">

          {readings.map((reading) => (
            <tr
              key={reading.id}
              className="hover:bg-slate-50"
            >

              <td className="p-4">
                {formatDate(reading.reading_date)}
              </td>

              <td className="p-4">
                {SLOT_LABELS[reading.time_slot]}
              </td>

              <td className="p-4">
                <span className="font-semibold text-slate-800">
                  {reading.value}
                </span>

                <span className="text-slate-500 ml-1">
                  mg/dl
                </span>
              </td>

              <td className="p-4">
                <div className="flex items-center gap-3">

                  <button
                    onClick={() => onEdit(reading)}
                    disabled={deletingId === reading.id}
                    title="Edit reading"
                    aria-label="Edit reading"
                    className="p-2 bg-teal-50 text-teal-700 rounded-lg hover:bg-teal-100 disabled:opacity-50"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => onDelete(reading)}
                    disabled={deletingId !== null}
                    title="Delete reading"
                    aria-label="Delete reading"
                    className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>

                </div>
              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
};

export default ReadingTable;