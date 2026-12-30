# Slide: Offline-first sync engine (QA3, ADR-03)

## On the slide (keep to this)

**Title:** Results are never lost: save first, send later

**Diagram (draw left to right):**
`Child finishes` → `Outbox (IndexedDB on the device)` → `Sync engine` → `Database`
Triggers into the engine: `back online` · `tab visible` · `every 30 s`

**Three bullets:**
- **Save first:** the result goes into the device's outbox before any network call
- **Send safely:** a browser-made ID means a retry can never create a duplicate
- **Never block:** a network error keeps the item; a server rejection marks it failed and moves on

**Proof strip:** `sync.test.js` (11 tests) · `offline.spec.js`: play offline, reload, reconnect, exactly 1 record on the server

**Footer (say it, show it small):** Tested in Chrome offline mode only · demo mode uses browser storage as the "server"

---

## Speaker note (about 60 to 75 seconds)

1. **Problem (10 s).** "Assignment 1 listed network dependence as a limitation. A child who loses Wi-Fi in the middle of an activity must not lose their work."
2. **Idea (15 s).** "So when a child finishes, we save the result on the device first, in the outbox. Only then do we try to send it. If the network is down, the child still sees success and the message 'Saved on this device'."
3. **How it sends (20 s).** "A small engine sends the outbox oldest first. It starts when the browser says we are online, when the tab becomes visible, or on a 30 second timer. Two safeguards: the ID is created in the browser and is the database key, so sending twice stores once. And only one sync run happens at a time, even if three triggers fire together."
4. **Failure handling (10 s).** "If the network fails, the item stays and we try later. If the server rejects it, the item is marked failed and the rest continue, so one bad item cannot block the queue."
5. **Proof (10 s).** "Unit tests cover those rules. A browser test plays offline, reloads, reconnects and checks the server holds exactly one record."
6. **Limit (say it before they ask, 10 s).** "We tested with Chrome's offline switch, not a real flaky network, and not on a live Supabase project. We changed Assignment 1 section 10.4 on purpose, documented as ADR-03."

## If asked
- *Browser closed before sending?* The item is in IndexedDB and is sent at the next start.
- *Fake scores?* The client sends only the chosen option; the database scores it from a key students cannot read.
- *Where is the code?* `src/offline/sync.js` (engine), `outbox.js` (queue), `activityService.js` line 10 (save first).
