import { API_URL } from "@/lib/config";
import { authFetch } from "@/utils/auth";

export type EditableWorkoutType = "cardio" | "gym" | "sport";

// PATCH /api/fitness/api/update_date/<id>/<type>/ (fitness/views.py update_date).
// Sends the new moment as an ISO string and resolves to the date the backend saved,
// so callers store exactly what the server has rather than what they sent.
export const updateWorkoutDate = async (
  workoutType: EditableWorkoutType,
  workoutId: number,
  newDate: Date
): Promise<string> => {
  const response = await authFetch(
    `${API_URL}/api/fitness/api/update_date/${workoutId}/${workoutType}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: newDate.toISOString() }),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // The view uses both "error" and "Error" keys depending on the branch.
    throw new Error(data.error ?? data.Error ?? `Couldn't update the date (${response.status})`);
  }
  return data.date;
};
