import supabase from "../../supabase-client";

// Every key that makes up "today's routine progress"
export const ROUTINE_KEYS = [
  "routine_morning_gratitude",
  "routine_morning_verse",
  "routine_todo_completed",
  "routine_night_completed",
  "routine_selected_verse_id",
  "routine_todos",
  "routine_custom_verse",
  "morning_grateful",
  "night_strengths",
  "night_weaknesses",
  "night_improvements",
  "todo_tasks_data",
];

// Today's date as YYYY-MM-DD in the user's own time zone
export const todayKey = () => new Date().toLocaleDateString("en-CA");

export function getSnapshot() {
  const state = {};
  ROUTINE_KEYS.forEach((key) => {
    const value = localStorage.getItem(key);
    if (value !== null) state[key] = value;
  });
  return state;
}

export function clearRoutineKeys() {
  ROUTINE_KEYS.forEach((key) => localStorage.removeItem(key));
}

// Saves now
export async function flushProgress() {
  clearTimeout(saveTimer);
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  const { error } = await supabase.from("daily_progress").upsert({
    user_id: session.user.id,
    day: todayKey(),
    state: getSnapshot(),
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("Progress save failed:", error);
}

// Saves 1 second after the last change, so typing doesn't spam requests
let saveTimer;
export function saveProgress() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushProgress, 1000);
}

// Loads today's row into local storage. Returns true if anything changed.
export async function loadProgress(userId) {
  const before = JSON.stringify(getSnapshot());

  const { data, error } = await supabase
    .from("daily_progress")
    .select("state")
    .eq("user_id", userId)
    .eq("day", todayKey())
    .maybeSingle();

  if (error) {
    console.error("Progress load failed:", error);
    return false;
  }

  if (data) {
    clearRoutineKeys();
    localStorage.setItem("routine_day_id", new Date().toLocaleDateString());
    Object.entries(data.state).forEach(([key, value]) => {
      localStorage.setItem(key, value);
    });
  } else {
    await flushProgress(); // no row yet, so upload what's here
  }

  return JSON.stringify(getSnapshot()) !== before;
}
