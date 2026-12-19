// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// The bb consumer of the three-plugin push family (owner ruling 2026-12-19, Q4):
// bb's own events go out through `bb-plugin-web-push`, which owns the worker,
// the VAPID pair, the subscriptions and the encryption. This plugin decides only
// WHICH events are worth a lock screen and WHAT they say.

export const PLUGIN_ID = "bb-push";

/** The base plugin this one depends on. Its plugin id is load-bearing. */
export const WEB_PUSH_PLUGIN = "web-push";

/** The realtime event the settings row refreshes on. */
export const CHANGED = "bbpush.changed";

/** A thread that finished, a run that failed, an approval waiting. bb's
 * `experimental_thread.settled` folds four more outcomes in; a lock screen is
 * not the place for "archived", so the three are named one by one. */
export const EVENTS = ["thread.idle", "thread.failed", "interaction.pending"] as const;
export type PushEventName = (typeof EVENTS)[number];

/** What the notification says when preview is off: a thread title is the
 * tenant's own words, and the 2026-11-22 ruling keeps bb's own alerts
 * content-free by default. Preview is a switch the tenant can turn on, and
 * everything that rides is still encrypted to the device. */
export const CONTENT_FREE = {
  "thread.idle": { title: "A thread finished", body: "Open bb to read what it said." },
  "thread.failed": { title: "A run failed", body: "Open bb to see what happened." },
  "interaction.pending": { title: "Your approval is needed", body: "Open bb to answer." },
} as const;

export const COPY = {
  idleTitle: "A thread finished",
  failedTitle: "A run failed",
  approvalTitle: "Your approval is needed",
};
