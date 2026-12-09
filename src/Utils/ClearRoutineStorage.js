

const KEEP_KEYS = [
  "routine_dark_mode",
  "routine_sr_mode",
  "routine_morning_time",
  "routine_night_time",
  "user_anchor_intentions",
];

export function clearRoutineStorage() {
  Object.keys(localStorage).forEach((key) => {
    const isAuthSession = key.startsWith("sb-");
    if (!KEEP_KEYS.includes(key) && !isAuthSession) {
      localStorage.removeItem(key);
    }
  });
}