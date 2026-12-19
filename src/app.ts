// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// One settings row: what has gone out, and what a push is allowed to say. The
// switch that wakes a DEVICE is the Push plugin's own row — this one never asks
// for permission a second time.
import { createElement as h, useCallback, useEffect, useState } from "react";
import { definePluginApp, useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { BB_PUSH_COPY, statusLine } from "./browser.ts";

export { BB_PUSH_COPY, statusLine };

export function BbPushSettings() {
  const rpc = useRpc();
  const [status, setStatus] = useState(null as any);
  const read = useCallback(() => {
    rpc.call("bbpush.status").then((answer: any) => setStatus(answer)).catch(() => setStatus({ ok: false, lastError: "the slice did not answer" }));
  }, [rpc]);
  useEffect(() => {
    read();
  }, [read]);
  useRealtime("bbpush.changed", () => read());
  return h("p", { className: "text-sm", role: status?.ok === false ? "alert" : undefined }, statusLine(status));
}

export default definePluginApp((app: any) => {
  app.settingsSection({
    id: "phone",
    title: BB_PUSH_COPY.title,
    description: BB_PUSH_COPY.description,
    component: BbPushSettings,
  });
});
