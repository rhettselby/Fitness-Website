import { useState } from "react";
import { EditableWorkoutType, updateWorkoutDate } from "@/lib/workouts";

type Props = {
  workout: { id: number; type: EditableWorkoutType; date: string };
  onSaved: (newDate: string) => void;
  onCancel: () => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

// <input type="date"> speaks local YYYY-MM-DD, so build it from local getters
// (toISOString would shift a late-evening workout onto the next UTC day).
const toInputValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const ChangeWorkoutDate = ({ workout, onSaved, onCancel }: Props) => {
  const original = new Date(workout.date);
  const [value, setValue] = useState(() => toInputValue(original));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = toInputValue(new Date());
  const unchanged = value === toInputValue(original);

  const save = async () => {
    if (!value || unchanged) return;
    if (value > today) {
      setError("Workouts can't be moved into the future.");
      return;
    }
    // Only the day changes: keep the workout's original time of day.
    const [year, month, day] = value.split("-").map(Number);
    const next = new Date(original);
    next.setFullYear(year, month - 1, day);

    setSaving(true);
    setError(null);
    try {
      onSaved(await updateWorkoutDate(workout.type, workout.id, next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update the date.");
      setSaving(false);
    }
  };

  return (
    <form
      className="mt-3 pt-3 border-t border-white/20"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        // Escape backs out of the edit without also closing the day modal.
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
    >
      <label
        htmlFor={`date-${workout.type}-${workout.id}`}
        className="block text-xs font-semibold text-white/80 mb-1"
      >
        Move to
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={`date-${workout.type}-${workout.id}`}
          type="date"
          value={value}
          max={today}
          required
          autoFocus
          disabled={saving}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          className="rounded-md px-2 py-1.5 text-sm text-gray-800 bg-white disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={saving || unchanged || !value}
          className="px-3 py-1.5 rounded-md bg-accent-500 hover:bg-accent-600 text-sm font-semibold text-gray-800 disabled:opacity-50 disabled:hover:bg-accent-500 transition-colors"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-3 py-1.5 rounded-md text-sm font-semibold text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-50 transition-colors"
        >
          Cancel
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-2 inline-block rounded-md bg-white px-2 py-1 text-xs font-semibold text-red-600"
        >
          {error}
        </p>
      )}
    </form>
  );
};

export default ChangeWorkoutDate;
