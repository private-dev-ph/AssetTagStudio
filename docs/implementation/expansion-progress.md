# Feature expansion checklist

## Browser tab icon

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Use the header’s tilted hang-tag in browser tabs | update-tab-icon | Complete | index.html, public favicon assets, branding renderer, branding guide and browser tests | cd45307 | Integrated into feature-expansion after 924b805. All 201 unit tests and both production Edge branding tests passed. The tests check the SVG colors and transparency, fallback PNGs and ICO frames. |

## Local browser verification

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Fit the actual footer font and isolate local browser runs | stabilize-local-browser-checks | Complete | SiteFooter.tsx, workspace-shell.css, footer-text.spec.ts, Playwright configuration, local production server and deployment guide | Merged locally at d9e0ece | All 201 unit tests, type checking, lint and production build passed. Two fresh local Edge sessions passed 40/40 and 39/39 browser tests without retries. Both tested fonts fit at 240px, 256px and 320px. |

## Pull request browser regressions

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Repair the four Chromium failures from PR #1 | repair-browser-regressions | Complete locally | App.tsx, studio UI and CSS, four Playwright specs | 0e59dac, 9631c08, 787cd52, e38e92d | The original CI run passed 74/78. All four reported cases and the added enlarged-hint regression passed together against the rebuilt app. The hosted result is available in the [PR checks](https://github.com/private-dev-ph/AssetTagStudio/pull/1/checks). |

## Feature showcase recordings

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Record every tool and matched desktop/mobile walkthroughs | record-feature-showcase | Complete | scripts/showcase, scripts/record-showcase.mjs, docs/media, README and portfolio-showcase.json | df9da90, b4b9bd8 | Merged locally at 9339d98. All 19 APNGs and both MP4s decoded. All 201 unit cases, build and portfolio contract passed. Production Edge passed 76/78 together and both remaining cases on an isolated rerun. |

## Coarse Matrix branding

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Adopt the Coarse Matrix artwork and hang-tag header | adopt-coarse-matrix-brand | Complete | public/branding, app header, metadata, README, portfolio-showcase.json and docs/media | d06baef, 374141e | Merged locally at b92a518. Eight ZIP masters, both themes, five screenshots, six-frame GIF and portfolio loader verified. All 182 unit cases passed. Final production Edge run passed 77/78 together and the remaining serial test passed alone after Edge closed during context creation. |

## Help message placement

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Place page and contextual help beside the trigger | position-help-beside-controls | Complete | ui.tsx and help-overlays.spec.ts | 43ee20a | Merged locally at d14b1bf. Edge measured an 8px gap on both sides at 320px and the right side at 1280px. All 76 production browser tests passed. |

## Mobile dock alignment

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Preserve the selected dock badge during repeated presses | fix-dock-press-state | Complete | navigation.css, dock-indicator.spec.ts | 8becdde | Merged at 6b2ca3a. Pixel comparison failed on the previous build during mouse-down. All 13 focused navigation tests passed with the patch. Touch checks covered both themes and motion settings. |
| Fit the crest to the tray, lift the icon and keep the dock above page transitions | align-mobile-dock | Complete | FloatingToolDock, navigation.css, workspace-shell.css, navigation controls and browser tests | 8c1ef6c | Merged at 5e3478f. All five positions checked at 320, 393 and 844px. Open and collapsed controls retained identical icon pixels halfway through a page fade. |
| Center the upload button and wrap the footer by sentence | align-mobile-dock | Complete | FilePicker.css, App.tsx, styles.css, workspace-shell.css and browser tests | 42f6398, 10dd468 | Merged at 5e3478f. Mobile and desktop picker hit targets passed. The narrow-footer regression caught legacy span padding. Removing it allowed whole sentences to fit at 184px and 200px of content width. |

Integrated verification passed 182 unit tests and 74 production browser tests. Type checking, lint and the production build passed. The phone preview serves the merged application.

## Collapsible mobile dock

| Feature | Branch | Status | Files | Checkpoint | Tests and integration |
|---|---|---|---|---|---|
| Scroll reveal, dismissal and elastic dock indicator | collapsible-tool-dock | Complete | FloatingToolDock, ToolNavigation, navigation.css and browser tests | 32f8f42 | Actual browser animation sampled during a long jump. Circle and icon settled within 1px at 320, 390, 844 and 1024px. Merged at f1b4445. |
| Scoped routes and saved-tool navigation | favorite-workspace | Complete | App, workspace routing, FavoritesPage and adjacent tests | fc28c4c | 182 unit tests and five focused Favorites browser cases passed. Merged at df57876 after the dock branch. |
| Centered icon, exclusive open tray and compact footer | center-mobile-navigation | Complete | FloatingToolDock, navigation.css, workspace-shell.css and browser tests | 953f847 | Merged at b8bc382. Touch walkthrough passed at four sizes. All 67 production Edge tests passed on the integrated tree, including the 20,000-row workflow. Type checking, lint and build passed. Physical mobile devices remain unverified. |

## Favorites and workspace interactions

| Feature | Branch | Status | Scope | Checkpoint | Verification and integration |
|---|---|---|---|---|---|
| Favorites, navigation highlights, page transitions and footer | favorite-tools | Complete | Routing, preferences, page shell, desktop and mobile navigation | 56d7ee5 | Five Favorites/route and four highlight tests passed. All 13 headers, reload and the desktop shortcut limit were also checked. Merged into feature-expansion at f093afa. |
| Floating help | floating-help | Complete | Shared help triggers and panels | 42604a1 | Six overlay tests and the 14-route keyboard check passed. Integrated at fbfe567, then f093afa. |
| File picker controls | file-picker-controls | Complete | Spreadsheet, template, printer and image imports | e1713d5 | Three picker tests plus existing import failure and recovery tests passed. Integrated at 6f5a09c, then f093afa. |

Local integration verification passed all 181 unit tests and all 59 production Edge tests, the production build, type checking and lint. Mobile checks used local emulation. The live site and GitHub branch were outside this update.

## Mobile tool dock and motion, November 30

| Feature | Branch | Status | Files | Latest checkpoint | Verification | Integration |
|---|---|---|---|---|---|---|
| Group dock, remembered tools, animated buttons and hints | mobile-tool-dock | Complete | ToolNavigation.tsx, navigation.css, ui.tsx, hints.css, App.tsx, usability.spec.ts | 2b56185 | 181 unit and 41 production Edge tests passed. Lint, types and build passed. Taps, hint reversal, press feedback, dark mode and reduced motion checked locally. | Feature tip 7e00951 merged locally into feature-expansion at 3eeaa61. No outstanding dependencies. |

## Navigation and help update, November 30

| Feature | Branch | Status | Files | Verification | Integration |
|---|---|---|---|---|---|
| Tool icons, responsive navigation, optional help, motion and footer | refine-tool-navigation | Complete | App.tsx, studio navigation and page components, usability.spec.ts | 181 unit tests, 40 Edge tests, type checking, lint and build passed. Final empty-state fix passed the all-route keyboard and mobile/footer checks. | UI 3b5367f and fix 36d3b42 merged locally into feature-expansion at 85dfe5c |

All twelve requested features and user testing follow-up implemented, locally verified and published on origin/feature-expansion. Starting/current main:345071383d7029423e805efb799204e6852f69f7. Latest verified source:38d21bd69603d3a0abb90fc2ac727496e07f1544; publication checkpointb9f0cc18cad7090a7731fee0adba4e0c394d7468, followed by final closure documentation. Owner explicitly authorized branch publication after testing. No main merge, production deployment or hosted tests initiated. Updated2026-10-05. Attached plan is specification; repository operations follow the user's request.

| Milestone / feature | Feature branch | Status | Related files | Latest relevant commit | Tests completed | Dependencies / unresolved issues | Merge status |
|---|---|---|---|---|---|---|---|
| Shared foundation | expansion-foundation | Complete | core, studio, types | 3feddae | Full unit/type/lint | Shared contracts documented | f8281ce |
| Asset ID Generator | asset-data-tools | Complete | id-generator, DataToolsPage | e8f3afa | Unit and browser collision/blank-only/apply/undo | Selected preview cap5,000 | e57f9f3 via workspace0c741a1 |
| Data Health | asset-data-tools | Complete | data-health, import audit, DataToolsPage | e8f3afa / 41fbc16 | 20k duplicate regression; browser remap/trim/undo | Empty source rows counted but discarded; duplicate headers reject at import | e57f9f3 |
| Template library / JSON portability | template-library; bound-settings-library-reads | Complete | templates, storage, TemplatesPage | 8199064 / ee9882c / fc7246c | Unit + browser CRUD/mapping/privacy/capacity/corruption/quota/retry | Settings-only100 items; blocked upgrades not manually exercised | 15d9313 / e57f9f3 |
| QR Payload Builder | expansion-workspace | Complete | payload, model, PayloadPage | 9a8fad5 / 41fbc16 | Unit + browser URL encoding/missing fields/density | Code payload cap2,000 chars | e57f9f3 |
| Location Labels | print-identity-packages | Complete | specialized-labels, renderer | 74de40d | Unit and mapped local PDF browser pass | Physical readability unverified | e57f9f3 |
| Cable Labels | print-identity-packages | Complete | specialized-labels, renderer | 68285e9 | Mirrored panel geometry/QR/Code128/no-code unit; browser PDF | Physical wraps unverified | e57f9f3 |
| Printer Calibration | print-identity-packages | Complete | calibration, layout/PDF | 74de40d | Bounds/reference PDF, signed offsets and clipping | Physical printer unverified; reference sheets100×80mm minimum | e57f9f3 |
| Code Inspector | code-inspector; code-inspector-hardening | Complete | inspector, worker, camera page | 6c909a6 | 12 focused unit; real QR/Code128 worker, PNG failures/recovery, camera denial/late cleanup | Physical camera and diverse browsers unverified | 3114c62 / e57f9f3 |
| Serial Tools | asset-data-tools; serial-worker-startup | Complete | serial-tools, regex worker, DataToolsPage | c1f4dbc | 8 focused unit; normalization/pattern browser repeated5/5 and full suite | Preview cap2,000; startup5s/execution100ms | e57f9f3 / 4388d76 |
| Asset Manifest | print-identity-packages | Complete | printJob, manifest, PDF | 74de40d / 9e0b6d2 | Frozen snapshot + actual PDF draw/manifest coordinates unit; parsed CSV/JSON/browser PDF | Unique20k PDF performance not benchmarked | e57f9f3 |
| FieldLens Export | print-identity-packages | Complete | integrations/fieldlens, export page | 74de40d | PDF/CSV ID equality/QR decode and formula rejection | Receiver-side CSV ingestion unverified | e57f9f3 |
| Printer Profiles | print-identity-packages; bound-settings-library-reads | Complete | profiles, calibration page, storage | 68285e9 / fc7246c | Strict schema, persistence/reset and overflow single-store recovery browser | Browser storage availability varies | e57f9f3 |
| Subpages / shared undo | expansion-workspace | Complete | App, navigation, styles, workspace | 9a8fad5 / 41fbc16 | Shared undo; desktop/mobile390px no overflow/page errors | Hardware/browser follow-up only | e57f9f3 |
| Local regressions | expansion-regressions; workspace | Complete | tests/e2e/expansion*.spec.ts | 79926c6 / fc7246c / 63808b9 | Final33/33 Edge, including16 unchanged original +17 expansion tests | No failed/suppressed tests | e57f9f3 / 4388d76 |
| Final verification / security / docs | feature-expansion | Complete | report, security, handoff, README | 4388d76 | Final175/175 unit (24 files), type/lint/build;33/33 Edge; audit0; secret0; all10 branch tips ancestors | Clean-installed final build passes; final documentation committed at checkpoint completion | All source integrated |

Resolved failures are retained in the report/security history: duplicated selection status, Health accessible name, inaccurate density/CSV/mapping fixtures, synchronous quota exception propagation and worker startup timing. No test removed, suppressed or weakened. Vite large-bundle and unsupported development ESLint warnings retained as follow-up. Hardware, cross-browser and receiver ingestion gaps are explicitly documented; they do not represent omitted exporter/tool implementation.

## User testing follow-up — 2026-10-05

| Milestone / feature | Feature branch | Status | Related files | Latest relevant commit | Tests completed | Dependencies / unresolved issues | Merge status |
|---|---|---|---|---|---|---|---|
| Readable text-only cable wraps, Health tables, themed scrollbars and privacy/footer | polish-workspace-interface | Complete | renderer, SpecialLabelsPage, styles, App | 2773dc0 / d1d4344 /f7d55d9 | Renderer10/10; five new Edge regressions pass (four combined + corrected ID selector rerun); full181 unit/type/lint/build pass | Independent review findings closed; hardware/cross-browser gap retained |54db38e into feature-expansion |
| ID eligibility guidance and bounded serial batches | improve-data-tool-batches | Complete | DataToolsPage, selection helper/tests | a1cd2a7 /895f962 | Root verified18/18 focused and181 full unit; real20k batch boundary/apply/undo and two IDbatches Edge pass | Explicit overwrite and same-Apply batch/sequence continuity verified |7bbb0e7 then54db38e |
| Follow-up integrated verification | feature-expansion | Complete | browser tests, implementation docs |38d21bd | Final181/181 unit (25 files),38/38 local Edge, type/lint/build pass; audit0; secret patterns0; all13 feature tips integrated | Main unchanged; physical/cross-browser gap retained; only documentation changes after tested source | Final source integrated |
| Template refresh status | stabilize-template-status | Complete | TemplatesPage |84748d3 /225b635 | Unchanged quota failure/retry5/5 and final full38/38; type/lint/build pass | Success status waits for refresh; errors/recovery retained; no test changed |38d21bd |
| Publish requested branch | feature-expansion | Complete | Git remote branch and final documentation | Publicationb9f0cc1; closure docs follow | Initial push succeeded and local/origin tips matched; upstream configured; final closure push verified separately | CI push triggers only main/web-deployment; no PR/main merge | origin/feature-expansion |
