# CivicGuard AI

Smarter inspections. Fairer enforcement. Better communities.

A fictional HOA workspace for the Zero to Launch final. Inspectors collect photos and review on-device suggestions. Administrators confirm cases, issue notices and reconcile a simulated ledger. Residents acknowledge notices, appeal and submit corrections. One record ties these actions to property compliance.

[Live application](https://civicguard-ai-ztl.vercel.app/) · [20 reproducible feature checks](https://civicguard-ai-ztl.vercel.app/features) · [Source browser](https://civicguard-ai-ztl.vercel.app/source)

## Run

Use Node 24 and npm. No keys, account, database provisioning or external vision service are required. Run npm ci followed by npm run dev. Open http://localhost:5173 in a current browser with IndexedDB, Web Workers, WebAssembly and a secure context (HTTPS or localhost). Use fictional test data only. For Vercel, choose Vite, npm run build, dist and the included vercel.json for client-side routing. The deployment runs entirely on static files. The optional release mirror under public/git is generated outside Git from the release commit, using scripts/mirror.sh before building. The source browser is built from an allowlist. No deployment credentials are bundled.

## Judge walkthrough

1. At /demo choose Start walkthrough. Greenhaven Estates starts with 29 of 40 properties compliant. Choose Blocked access at 18 Willow Lane.
2. Analyze Evidence and Accept the potential CG-102 concern, or use Review for a manual finding. Submit for review. The pending case alone does not lower compliance.
3. Confirm case, then Confirm violation. The count drops to 28. Create notice, edit the message if desired, preview and issue.
4. Continue as Jordan Lee, read and acknowledge. Submit correction using Cleared area.
5. Review as administrator, compare images, approve and resolve. Verify the same ID, UTC events and 29 compliant properties.

The three public entries are /dashboard, /inspections and /resident. No credentials. Use /features to jump directly to a staged record, including a pending appeal, overdue deadline and partially paid balance. The registry offers fresh case examples after activity. Reset demo clears only the current origin and browser profile after confirmation.

## Data and architecture

React + Vite, a TypeScript domain model, JSX components, locally hosted Inter and Lucide, and idb-keyval. src/model.ts seeds 40 properties, 32 inspections, 20 cases, four inspectors and seven policies relative to first use. The community and fictional roles are fixed. Inspections store checklist results, photos and review metadata. Cases link properties and inspections and contain notices, corrective submissions, appeals and integer-cent transactions. The state adapter in src/store.js commits each mutation and event together in IndexedDB, rejects stale writes and derives alerts. Reopen a stale tab to refresh. Deadlines use UTC, checked during rendering and on demand. There is no scheduler or automatic charging. A payment changes only the ledger. Compliance counts each eligible property once. See /architecture, /data, /security, /presentation and /pitchdeck.

## Vision

The bundled quantized MobileNet v1 model runs via TensorFlow.js in a worker. Normalized features are compared against two generated example photos. Other scenes use class evidence from the frame and crops with conservative rule mappings. Similarity is not proof of obstruction, fence damage or permission. Unclear inputs may yield no match. This is a general object classifier with decision heuristics, not a specialized violation detector. It does not read embedded instructions or recognize identities. If unavailable, review manually. Only a human can confirm, notify or fine. Original demonstration images are AI-generated. See public/vision/NOTICE.txt and LICENSE.txt for upstream attribution.

## Verification

Run npm run typecheck for the typed domain model and npm run build for the whole bundle. Start npm run dev -- --host 127.0.0.1 and run npm test in another terminal. Set BASE_URL to test a deployment instead. Use system Chromium at /usr/bin/chromium, or set CHROMIUM and CHROMIUM_PATH. Tests use disposable browser contexts and never touch another browser's records.

- tests/features.mjs and tests/caseFeatures.mjs exercise all 20 registry links.
- tests/inspect.mjs covers drafts, images, scheduling, blocked and clear inference, model failure and validation.
- tests/cases.mjs covers the guided journey, appeals, notices, print layout, partial payment, receipt, overpayment rejection and waiver.
- tests/reports.mjs covers product pages, date and category filters, dashboard reconciliation, CSV escaping and responsive views.

## Limits

This competition demo has browser-local persistence, without Supabase, server authorization or cross-device sync. Anyone using this browser profile can change roles, view or alter the stored records and reset the history. Never use real resident data. The audit trail is illustrative and editable through browser tools. Only notices in the app are delivered. Payments and receipts are simulations. Browser storage limits and clearing site data can remove evidence. There is no live billing, automated legal decision, outbound email or SMS.
