// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// Three events, one call each, and nothing else: no crypto, no subscription, no
// service worker — the base plugin owns all of it. The tenant's switch is here
// because bb's own events are the tenant's own chat, and `preview` is here
// because a lock screen is a public surface.
import { CHANGED, EVENTS, WEB_PUSH_PLUGIN, type PushEventName } from "./shared.ts";
import { messageFor } from "./messages.ts";

export interface BbPushService {
  ready: Promise<void>;
  fire(event: PushEventName, payload: any): Promise<{ ok: boolean; sent: number }>;
}

export function createBbPush(bb: any, options: { now?: () => Date } = {}): BbPushService {
  const clock = options.now ?? (() => new Date());
  let enabled = true;
  let preview = false;
  let sent = 0;
  let lastSentAt: string | null = null;
  let lastError: string | null = null;

  const settings = bb.settings.define({
    enabled: {
      type: "boolean",
      label: "Wake my phone when bb needs me",
      description: "A thread that finished, a run that failed, an approval waiting. Off, bb still tells you while a tab is open.",
      default: true,
    },
    preview: {
      type: "boolean",
      label: "Let a push say what the thread says",
      description: "Off, a push says a thread needs you and nothing else. On, the thread's title and the first line of the answer ride with it — still encrypted to each device, so no push service can read them. Off is the safer default: a lock screen is a public surface.",
      default: false,
    },
  });

  async function readSettings(): Promise<void> {
    const values = (await settings.get()) as { enabled?: boolean; preview?: boolean };
    enabled = values.enabled !== false;
    preview = values.preview === true;
  }

  async function fire(event: PushEventName, payload: any): Promise<{ ok: boolean; sent: number }> {
    await readSettings();
    if (!enabled) return { ok: true, sent: 0 };
    const message = messageFor(event, payload, preview);
    if (message === null) return { ok: true, sent: 0 };
    try {
      if (bb?.sdk?.plugins?.callRpc === undefined) {
        lastError = "this bb does not let a plugin call another plugin, so nothing can be pushed";
        return { ok: false, sent: 0 };
      }
      // The dependency is a CALL, not a copy.
      const answer = await bb.sdk.plugins.callRpc({ pluginId: WEB_PUSH_PLUGIN, method: "push.send", input: message });
      if (answer?.ok !== true) {
        lastError = "the Push plugin answered without an ok";
        return { ok: false, sent: 0 };
      }
      const failed = Array.isArray(answer.failed) ? answer.failed.length : 0;
      lastError = failed === 0 ? null : failed === 1 ? "one device could not be reached" : failed + " devices could not be reached";
      const count = typeof answer.sent === "number" ? answer.sent : 0;
      sent += count;
      if (count > 0) lastSentAt = clock().toISOString();
      try {
        if (typeof bb?.realtime?.publish === "function") bb.realtime.publish(CHANGED, { event, sent: count });
      } catch {
        // a realtime publish that throws changes nothing about the push
      }
      return { ok: failed === 0, sent: count };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "the push failed";
      return { ok: false, sent: 0 };
    }
  }

  const ready = (async () => {
    await readSettings();
    if (typeof bb?.events?.on === "function") {
      for (const event of EVENTS) {
        bb.events.on(event, (payload: any) => fire(event, payload));
      }
    }
  })();

  bb.rpc.register(
    {
      "bbpush.status": { input: record, output: answer },
      "bbpush.test": { input: record, output: answer },
    },
    {
      "bbpush.status": async () => {
        await ready;
        await readSettings();
        return { ok: lastError === null, enabled, preview, sent, lastSentAt, lastError };
      },
      "bbpush.test": async () => fire("thread.idle", { thread: { id: "test", title: "A test thread" }, lastAssistantText: "This is only a test." }),
    },
  );

  return { ready, fire };
}

export default function plugin(bb: any): void {
  createBbPush(bb);
}

// --- the rpc contract (Standard Schema v1, hand-rolled: no runtime deps) ----

function objectSchema(check: (value: unknown) => string | null) {
  return {
    "~standard": {
      version: 1 as const,
      vendor: "pc-tenant",
      validate(value: unknown) {
        const problem = check(value);
        if (problem !== null) return { issues: [{ message: problem }] };
        return { value };
      },
    },
  };
}

const record = objectSchema((value) =>
  value === undefined || value === null || (typeof value === "object" && value !== null) ? null : "this call takes an object",
);

const answer = objectSchema((value) => {
  if (typeof value !== "object" || value === null) return "expected an object";
  if (typeof (value as { ok?: unknown }).ok !== "boolean") return "ok must be a boolean";
  return null;
});
