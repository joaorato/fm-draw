---
name: fm-famas
description: Review Liga EMG fame changes around a validated result import. Report evidence in Portuguese and prepare drafts for approval.
---

Read docs/emg.md. Before importing, save stdout from node scripts/fame_review.js in a temporary JSON file outside the repository. After validating the import, run node scripts/fame_review.js with that file as its first argument. For secret rules, add --private followed by the absolute path to the trusted offline private-fames.js on both runs. The private evaluator requires the reviewed famas.json beside it. If unavailable, state that only public rules were checked. Compare changes against the original results. Report each coach, rule, competition, evidence and status in European Portuguese. Never infer missing reports.

On approval of a secret discovery, copy only the confirmed ruleId, coachId, name, description, evidence and level into approvedDiscoveries in js/data/fame-engine.js. Keep one entry per rule and coach. Preserve other recipients. On reversal, remove the affected entry and check whether other verified evidence still supports the award. For historical secrets update the corresponding earned map in js/data/coach-profile.js. Check the profile before approving a Home entry. Never copy a complete snapshot.

For eligible drafts, propose a short headline and supporting evidence. Review corrections and reversals separately. Never publish automatically. Leave the historical snapshot out of the announcement feed. Keep undiscovered rules and review files outside the public tree. On explicit approval, check the profile award, then append the approved id, ruleId, coachId, edition and UTC publishedAt to publishedFames. Mark withdrawn announcements revoked. Never duplicate a publication ID.
