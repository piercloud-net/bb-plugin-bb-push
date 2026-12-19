# Changelog

## 0.1.0 (2026-12-19)

The first landing: the bb consumer of the three-plugin push family (owner ruling 2026-12-19, Q4), for the push half of cad0p/pc-tenant#531.

- `thread.idle`, `thread.failed` and `interaction.pending` become one push each, through `bb.sdk.plugins.callRpc("web-push", "push.send", ...)`;
- the tap deep-links to the thread (Q5), with the project segment only when the thread has one;
- `preview` is off by default: a content-free line, in keeping with the 2026-11-22 ruling;
- a failure and an approval are urgent, a finish is not;
- a missing Push plugin is reported on the settings row, never swallowed.
