// SPDX-License-Identifier: MIT
// Copyright 2026 Pier Carlo Cadoppi
//
// One bb event to one push. Pure, so the suite can hold every shape of thread
// (with a project, without one, with a title, without one) and every event,
// without a bb.
import { CONTENT_FREE, type PushEventName } from "./shared.ts";

export interface ThreadLike {
  id?: unknown;
  projectId?: unknown;
  title?: unknown;
}

export interface PushInput {
  title: string;
  body: string;
  url: string;
  tag: string;
  urgency: "high" | "normal" | "low";
}

/** Where bb opens this thread. bb's own route is
 * /projects/<projectId>/threads/<id>, and a projectless thread has no project
 * segment to name. */
export function routeForThread(thread: ThreadLike | null | undefined): string {
  const id = typeof thread?.id === "string" ? thread.id : "";
  if (id === "") return "/";
  const project = typeof thread?.projectId === "string" && thread.projectId !== "" ? thread.projectId : "";
  return project === "" ? "/threads/" + id : "/projects/" + project + "/threads/" + id;
}

/** The first line of an answer, which is the only part a lock screen could
 * show: the base plugin bounds the bytes, this bounds the meaning. */
export function firstLine(text: unknown, maxChars = 160): string {
  if (typeof text !== "string") return "";
  const line = text.trim().split("\n").find((part) => part.trim() !== "") ?? "";
  const trimmed = line.trim();
  return trimmed.length <= maxChars ? trimmed : trimmed.slice(0, maxChars - 1).trimEnd() + "\u2026";
}

function threadTitle(thread: ThreadLike | null | undefined): string {
  const title = typeof thread?.title === "string" ? thread.title.trim() : "";
  return title;
}

/** The push for one event, or null when the event is not one we wake a phone
 * for. `preview` is the tenant's switch: off, every notification is the same few
 * words and the finding is in bb; on, the thread's own title rides (and is still
 * encrypted to the device by the base plugin). */
export function messageFor(event: PushEventName, payload: any, preview: boolean): PushInput | null {
  const thread: ThreadLike = payload?.thread ?? {};
  const url = routeForThread(thread);
  const tagBase = typeof thread.id === "string" && thread.id !== "" ? thread.id : "bb";
  const contentFree = CONTENT_FREE[event];
  if (event === "thread.idle") {
    const title = preview && threadTitle(thread) !== "" ? threadTitle(thread) : contentFree.title;
    const said = preview ? firstLine(payload?.lastAssistantText) : "";
    return { title, body: said === "" ? contentFree.body : said, url, tag: "thread-" + tagBase + "-idle", urgency: "normal" };
  }
  if (event === "thread.failed") {
    const title = preview && threadTitle(thread) !== "" ? threadTitle(thread) : contentFree.title;
    const error = preview ? firstLine(payload?.error) : "";
    return { title, body: error === "" ? contentFree.body : error, url, tag: "thread-" + tagBase + "-failed", urgency: "high" };
  }
  if (event === "interaction.pending") {
    const prompt = preview ? firstLine(payload?.interaction?.prompt ?? payload?.interaction?.text ?? payload?.interaction?.title) : "";
    const title = preview && threadTitle(thread) !== "" ? threadTitle(thread) : contentFree.title;
    return { title, body: prompt === "" ? contentFree.body : prompt, url, tag: "thread-" + tagBase + "-approval", urgency: "high" };
  }
  return null;
}
