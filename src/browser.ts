// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// The settings row's words, with no react and no SDK, so the suite can hold
// them: a tenant must be able to tell "nothing has happened" from "this is not
// working", and must be told plainly that the Push plugin is what actually wakes
// the phone.
export const BB_PUSH_COPY = {
  title: "bb on your phone",
  description: "A thread that finished, a run that failed, an approval waiting: pushed to the devices that asked to be woken. Turn the devices on in the Push plugin's settings; this row says what has gone out.",
  loading: "Checking\u2026",
  off: "Phone alerts for bb are off. bb's own notifications still appear while a tab is open.",
  capable: (sent: number, when: string | null) =>
    sent === 0 ? "Ready. No event has needed a push yet." : "Working. " + sent + (sent === 1 ? " push sent" : " pushes sent") + (when === null ? "." : ", the last one " + when + "."),
  previewOn: "Thread titles and the first line of an answer ride with the push, encrypted to each device.",
  previewOff: "Pushes are content-free: they say a thread needs you, never what it says.",
};

export function statusLine(status: any): string {
  if (status === null || status === undefined) return BB_PUSH_COPY.loading;
  if (typeof status.lastError === "string" && status.lastError !== "") return "The last push failed: " + status.lastError;
  if (status.enabled === false) return BB_PUSH_COPY.off;
  const sent = typeof status.sent === "number" ? status.sent : 0;
  const when = typeof status.lastSentAt === "string" ? status.lastSentAt.slice(0, 16).replace("T", " ") + " UTC" : null;
  return BB_PUSH_COPY.capable(sent, when) + " " + (status.preview === true ? BB_PUSH_COPY.previewOn : BB_PUSH_COPY.previewOff);
}
