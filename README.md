# bb on your phone (piercloud) — the bb consumer of the push family

The **bb events** consumer of the three-plugin family the owner named on 2026-12-19 (Q4). It watches three of bb's own announcements and hands each one to the **Push** plugin (`bb-plugin-web-push`), which owns the worker, the VAPID pair, the subscription store and the encryption.

**It carries no crypto, no subscription, no service worker.** It decides two things only: which events are worth a lock screen, and what they say.

## Which events

| event | notification | urgency |
| --- | --- | --- |
| `thread.idle` | a thread finished | normal |
| `thread.failed` | a run failed | high |
| `interaction.pending` | your approval is needed | high |

bb's `experimental_thread.settled` folds in archived/deleted/cancelled as well; a lock screen is not the place for "archived", so the three are named one by one. The tap opens **the thread** — `/projects/<projectId>/threads/<id>`, or `/threads/<id>` for a projectless thread — never the app root.

## What a push is allowed to say

`preview` is **off by default**, and that is the ruling (2026-11-22: bb's own alerts stay content-free until the channel earns it):

- **off** — "A thread finished / Open bb to read what it said." The tenant's chat never leaves the slice, and a lock screen in a cafe says nothing.
- **on** — the thread's title and the first line of the answer ride. They are still encrypted to each device by the base plugin (RFC 8291), so no push service can read them, but a lock screen can. That is the tenant's call, made in this row.

## Settings

| setting | default | what it does |
| --- | --- | --- |
| Wake my phone when bb needs me | on | off, nothing leaves the slice |
| Let a push say what the thread says | off | see above |

The row also says how many pushes have gone out and when the last one did, so "nothing has happened" never looks like "this is broken". The row that actually wakes a device is the Push plugin's own.

## Development

```sh
npm run check   # tsc --noEmit, strict
npm test        # the suite, red-first
```

MIT.
