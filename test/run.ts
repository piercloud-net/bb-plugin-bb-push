// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// The assertions are the ways bb-on-a-phone goes wrong: a lock screen that
// leaks the tenant's chat by default, an event that wakes a phone for nothing, a
// deep link that drops the tenant at the app root, and a push that is swallowed
// when the Push plugin is not installed.
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { createBbPush } from "../src/server.ts";
import { firstLine, messageFor, routeForThread } from "../src/messages.ts";
import { statusLine } from "../src/browser.ts";
import { fakeBb } from "./fakes.ts";

const thread = { id: "t1", projectId: "p1", title: "Rotate the mail key" };

test("a finished thread wakes the phone with the thread's route, and by default says nothing about it", () => {
  const message = messageFor("thread.idle", { thread, lastAssistantText: "Done: the key is rotated and the witness agrees." }, false);
  assert.ok(message !== null);
  assert.equal(message.title, "A thread finished");
  assert.equal(message.body, "Open bb to read what it said.", "the default is content-free: a lock screen is a public surface");
  assert.equal(message.url, "/projects/p1/threads/t1", "the tap lands on the thread, not the app root");
  assert.equal(message.tag, "thread-t1-idle");
  assert.equal(message.urgency, "normal");
});

test("with preview on, the thread's own words ride — and only the first line", () => {
  const message = messageFor("thread.idle", { thread, lastAssistantText: "Done: the key is rotated.\nThen a second paragraph nobody needs on a lock screen." }, true);
  assert.ok(message !== null);
  assert.equal(message.title, "Rotate the mail key");
  assert.equal(message.body, "Done: the key is rotated.");
  const long = messageFor("thread.idle", { thread, lastAssistantText: "x".repeat(400) }, true);
  assert.ok(long !== null && long.body.length <= 160 && long.body.endsWith("\u2026"));
});

test("a failure is urgent, an approval is urgent, a finish is not", () => {
  assert.equal(messageFor("thread.failed", { thread, error: "the model refused" }, false)?.urgency, "high");
  assert.equal(messageFor("interaction.pending", { thread, interaction: { prompt: "Allow this command?" } }, false)?.urgency, "high");
  assert.equal(messageFor("thread.idle", { thread, lastAssistantText: null }, false)?.urgency, "normal");
});

test("preview off never carries what an approval asks, preview on does", () => {
  const off = messageFor("interaction.pending", { thread, interaction: { prompt: "Allow this command?" } }, false);
  assert.equal(off?.body, "Open bb to answer.");
  const on = messageFor("interaction.pending", { thread, interaction: { prompt: "Allow this command?" } }, true);
  assert.equal(on?.body, "Allow this command?");
});

test("a projectless thread links somewhere real, and so does a thread with no id", () => {
  assert.equal(routeForThread({ id: "t2", projectId: null }), "/threads/t2");
  assert.equal(routeForThread({ id: "t2" }), "/threads/t2");
  assert.equal(routeForThread({}), "/");
  assert.equal(routeForThread(null), "/");
});

test("a thread with no title still says something a person can act on", () => {
  const message = messageFor("thread.idle", { thread: { id: "t3", projectId: "p1", title: "" }, lastAssistantText: null }, true);
  assert.equal(message?.title, "A thread finished");
  assert.equal(message?.body, "Open bb to read what it said.");
});

test("firstLine takes the first line and bounds it", () => {
  assert.equal(firstLine("  \n\n  hello world  \nsecond"), "hello world");
  assert.equal(firstLine(undefined), "");
  assert.equal(firstLine("   "), "");
});

test("the plugin fires one push per event and calls the base plugin, not a copy of it", async () => {
  const fake = fakeBb();
  fake.rpc.set("push.send", async () => ({ ok: true, sent: 1, gone: 0, failed: [], devices: 1 }));
  const service = createBbPush(fake.bb);
  await service.ready;
  const result = await service.fire("thread.idle", { thread, lastAssistantText: "done" });
  assert.equal(result.sent, 1);
  assert.deepEqual(fake.rpcCalls[0], {
    pluginId: "web-push",
    method: "push.send",
    input: { title: "A thread finished", body: "Open bb to read what it said.", url: "/projects/p1/threads/t1", tag: "thread-t1-idle", urgency: "normal" },
  });
  const status = await fake.rpc.get("bbpush.status")();
  assert.equal(status.ok, true);
  assert.equal(status.sent, 1);
  assert.equal(status.preview, false);
});

test("the switch off means the event does not leave the slice", async () => {
  const fake = fakeBb({ enabled: false });
  fake.rpc.set("push.send", async () => ({ ok: true, sent: 1, gone: 0, failed: [], devices: 1 }));
  const service = createBbPush(fake.bb);
  await service.ready;
  const result = await service.fire("thread.idle", { thread, lastAssistantText: "done" });
  assert.equal(result.sent, 0);
  assert.equal(fake.rpcCalls.length, 0);
});

test("a missing Push plugin is loud, not silent", async () => {
  const fake = fakeBb();
  const service = createBbPush(fake.bb);
  await service.ready;
  // no push.send registered: callRpc throws
  const result = await service.fire("thread.failed", { thread, error: "boom" });
  assert.equal(result.ok, false);
  const status = await fake.rpc.get("bbpush.status")();
  assert.equal(status.ok, false);
  assert.match(String(status.lastError), /no such method|push.send/);
});

test("the settings row cannot mistake quiet for broken", () => {
  assert.match(statusLine(null), /Checking/);
  assert.match(statusLine({ ok: true, enabled: true, sent: 0, preview: false, lastError: null }), /No event has needed a push yet/);
  assert.match(statusLine({ ok: true, enabled: true, sent: 4, lastSentAt: "2026-12-19T18:00:00.000Z", preview: false, lastError: null }), /4 pushes sent/);
  assert.match(statusLine({ ok: true, enabled: true, sent: 0, preview: true, lastError: null }), /encrypted to each device/);
  assert.match(statusLine({ ok: true, enabled: false, sent: 1 }), /off/);
  assert.match(statusLine({ ok: false, lastError: "one device could not be reached" }), /could not be reached/);
});
