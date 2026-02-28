import { format, isToday } from "date-fns";

export function timeAgo(ts: number) { return format(new Date(ts), "MMM d, h:mm a"); }

// formats unix timestamp for chat display
export function formatTimestamp(ts?: number) {
  if (!ts) return "";
  const d = new Date(ts);

  // show time if today, else show date
  if (isToday(d)) return format(d, "h:mm a");
  return d.getFullYear() !== new Date().getFullYear() ? format(d, "MMM d, yyyy, h:mm a") : format(d, "MMM d, h:mm a");
}