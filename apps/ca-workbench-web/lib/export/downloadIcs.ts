import { buildIcs, type IcsEvent } from "./ics";

export function downloadIcs(filename: string, events: readonly IcsEvent[], reminder: true | 3) {
  const url = URL.createObjectURL(new Blob([buildIcs(events, { now: new Date(), reminder })], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
