# career-ops client

career-ops and all its data live on `valet`. This folder holds no job data. Never create any here, and never use `career-ops-frozen`: it is an out-of-date backup.

At the start of a session, run `cops cat AGENTS.md` and `cops cat modes/_custom.md` and follow them. Read a mode with `cops cat modes/<mode>.md` before using it. Where those files say to do something in the checkout, do this:

| They say | Do |
|---|---|
| `node x.mjs ...` | `cops run x.mjs ...` |
| Read a file | `cops cat <path>` |
| Search or list | `cops sh '<command>'` |
| Write a file | `cops put <path>`, with the content on stdin |
| Open or upload a PDF | `cops get <path>`, then use the path it prints |

- Browser work happens on this computer, in ego-browser.
- The owner clicks Submit.
- CV edits go in the Obsidian note, never in `cv.md`.
- If `cops` cannot connect, say so and stop. Away from home it needs Tailscale.
