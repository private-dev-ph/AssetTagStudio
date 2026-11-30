# Expansion security review

## Sample-data showcase recordings

The recording tools run against a loopback address and create a fresh browser context per clip. Inputs come from the checked-in examples and the synthetic sample generator. Intermediate frames, browser downloads and the local portfolio reference checkout stay outside the tracked media. The selected assets contain rendered application views and synthetic inventory. The media and scripts are outside the production build. No runtime dependencies or hosting settings changed. The portfolio verifier exercised local schema and loader code without publishing the assets.

## Coarse Matrix artwork

Eight published masters matched entries in the supplied ZIP, allowing for SVG line endings. The web header and social card contain all five paths from the hang-tag and all thirteen lettering paths from the supplied wordmark. XML inspection of the published SVGs found only local fragment references for masks and gradients. The artwork loads from the app origin. The Code Inspector browser test records the page’s existing images before pasting untrusted text and verifies that their sources remain identical afterward. Its request, popup, page-error and literal-text checks also cover the pasted content. No dependencies or production security headers changed in this update.

## Mobile layout and phone preview

Reviewed the integrated changes at `5e3478f`. The dock decorations use static SVG paths. Page navigation and file selection continue through the existing handlers. The footer changes only the layout of existing text. Package manifests, the lockfile and production headers match the starting commit `cb2e06c`.

For this phone test, Vite preview served the built `dist` on the Wi-Fi adapter at port 5185. The development server continued to use loopback. The PC returned the production entry point and hashed bundle over Wi-Fi, and a second LAN device established a connection. The session used the existing Windows firewall rules. The test origin uses HTTP, so phone browsers require HTTPS for camera capture.

## Dock and Favorites workspace

The Favorites router matches tool names against the existing navigation registry. A stale saved route returns to the hub. Keyboard, pointer and scroll listeners live in the narrow-screen component and are removed when their state changes or the component unmounts. The update adds no network endpoint, dependency, credential, or persisted inventory field.

| Severity | Area and finding | Disposition and remaining risk |
|---|---|---|
| High | Windows development server. Vite 7.3.6 is affected by [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm). | Pre-existing development dependency. The local preview binds to loopback and the deployed site serves static files. The affected development functionality remains installed. A separate toolchain update should move to a patched release and rerun the audit. |
| Moderate | The full npm audit reports nine additional affected development dependency entries. | The UI update preserves the lockfile. Review the dependency tree during the toolchain update. |

`npm audit --omit=dev` reported zero runtime dependency findings. The full audit reported one high and nine moderate entries.

## Favorites, overlays and file controls

Favorites writes one boolean flag per known tool to browser storage. Imported values, filenames and external URLs are outside that schema. Route snapshots live in the browser compositor. Help text stays in React children, including diagnostic messages rendered into the overlay. The shared picker and drop handlers pass a browser File to each existing local importer, preserving the spreadsheet, JSON and image validation boundaries. The update adds no runtime dependencies or outgoing requests.

Independent source review and the integrated production security tests found no actionable security regressions. Automated cases covered file bounds, malformed workbook and image recovery, inventory privacy, security headers, and camera cleanup across navigation.

## Mobile navigation and hints, November 30

Reviewed the dock and disclosure changes from `c248be7`. Every dock destination comes from the existing typed tool directory. The four remembered destinations exist in component memory until reload. Help text and diagnostic messages use React children, and closed panels become inert as soon as the user closes them. This patch introduces no network calls, storage writes or runtime dependencies. No security findings were identified in the changed code.

Scope: integrated twelve-feature expansion on local feature-expansion; final source reviewed on expansion-workspace. Main/live deployment unchanged. Review date2026-10-05. Root architecture review plus independent Luna High read-only review. No credentials or production data added.

| Severity | Area / finding | Disposition / fix | Fix commit | Remaining risk |
|---|---|---|---|---|
| Medium | Data Health duplicate grouping copied arrays repeatedly, allowing quadratic work at20k rows | Fixed with linear counts and bounded sampled row IDs;20k duplicate regression | e8f3afa | Whole imported dataset remains memory-resident within import caps |
| Medium | Inspector image preprocessing ran before decoder deadline and could continue after Cancel | File read/bitmap/OffscreenCanvas/symbol decoding moved inside one terminable5sworker; decoded dimensions rechecked, bitmap closed on readback failures | 6c909a6 | Native browser codec behavior and worker support depend on browser; camera capture is a bounded local UI-thread frame copy |
| Medium | Synchronous IndexedDB callback write failure lost its original quota error | Capture nested get/put exceptions, abort the transaction and map the original error; regression asserts no partial save and a successful retry | fc7246c | Browser storage can still become unavailable; failures remain visible and recoverable |
| Low | Valid serial patterns intermittently timed out during native worker startup | Separate5s startup/100ms execution deadlines with ready handshake, termination and ignored late messages;8focused unit/5 repeated browser checks pass | c1f4dbc | Browser timer scheduling varies, but no unbounded regex work runs on UI thread |
| Low | Cable text-only preset incorrectly passed barcode-only numeric validation | Validate barcode dimensions only for Code128; zero unused barcode dimensions regression | 68285e9 | Physical legibility still needs real printing/scanning |
| Medium | Settings list used unbounded getAll before checking100-entry cap; overfilled printer store lacked recovery | Bound materialization to101entries and reject overflow; any initial profile-load failure exposes confirmed printers-only reset; browser negative covers retained templates | 743d55b / 68285e9 | Local compromised browser/storage can still corrupt individual entries; reset intentionally deletes saved profiles after confirmation |
| Medium | Initial print review found overlapping mirrored code/text regions and stale profile hydration | Independent half-width mirrored panels and one-shot hydration; manual changes persist until explicit update | 74de40d | Paper feed/scaling/driver behavior unverified |
| Low | FieldLens export could finish after navigation/cancellation | Abort on unmount, guards before both downloads, frozen job published only on success | 74de40d | Browser handling of multiple downloads requires normal user/browser permission |
| Low | Empty location hierarchy segments accepted | Reject double-slash/trailing empty segments; negative regression | 41fbc16 | Text-mode legacy payloads remain intentionally unrestricted plain text |
| Informational | Decoder dependency is in maintenance mode; development ESLint clean install emits unsupported-version warning | License texts bundled; audit0; retained existing lint major to avoid unrelated migration | f5904e0 (decoder) / baseline (lint) | Monitor maintenance/advisories; npm audit cannot prove absence of unknown defects or fully assess externally distributed packages |

## Boundaries inspected

Uploads: existing CSV/Excel worker byte/row/cell/archive limits preserved; PNG/JPEG10MiB/8MP header preflight before native bitmap,2048px decode canvas,5sworker deadline. No SVG images or remote decoder/CDN. Unsafe deserialization prevented through strict settings whitelists/version/numeric/cross-field bounds and unknown-property rejection. File reads use browser File/Blob APIs, no path access, extraction to disk or shell commands from data.

Data/privacy: own-property reads and null-prototype clones preserve special headers; stable internal row IDs; preview/apply/undo atomic and bounded24MiB/8entries. Imported rows, transformation previews and last print job stay in memory. IndexedDB persists settings only,100entries/store/128KiB documents, transactional writes. User-authored literal payloads/text are settings and may appear in explicitly exported templates. Storage failures surface; per-store recovery requires explicit confirmation.

Code/camera: content displayed as escaped React text, never href/HTML; mode-specific URI validation and component encoding. Camera requires explicit Start, secure origin, browser permission and audio=false. Late grants stop tracks; navigation/unmount/background/cancel releases streams/workers. Custom regex runs in terminable worker with separate5s startup and100ms execution deadlines with bounded preview/pattern/input rules and rejects known expensive constructs; no evaluation on UI thread.

Exports: shared frozen PrintJob supplies PDF/manifest placements. Abort/failure does not replace successful snapshot. CSV cells quote/escape and neutralize formula prefixes; JSON keeps exact strings. FieldLens IDs reject formula-leading characters and receiver-incompatible escaping, so PDF codes and CSV IDs agree. No actual receiver CSV importer was verified. Print clipping and QR density are rejected rather than silently squeezed.

Hosting boundary: no publishing. Existing same-origin CSP/security headers preserved; only camera Permissions-Policy changed to self. No account/auth/API/server endpoints introduced. Inspector/payload tools make no outbound content requests. Existing licensed dependencies reused; pinned local ZXing is the only new runtime dependency.

## Final verification

Final integration source4388d76: npm test175/175 across24 files; npm run typecheck/lint/build pass. Local Edge full33/33 (16 unchanged original +17 expansion) passes with no suppressed tests. Serial workflow repeated5/5 after startup fix; quota failure/no partial save/successful retry passes. Actual PNG failures/recovery and QR/Code128 decoding exercised through production worker.

Clean isolated npmci --ignore-scripts installed242 packages/audit0, then173 unit/type/build checks passed before final startup fix. Clean final source4388d76 build/type compilation passes with identical bundle outputs. npm audit --audit-level=moderate --json:0 vulnerabilities/292 lock-graph dependencies. Secret scan0 matching files; tracked generated/dependency/environment/worktree artifacts0. Independent reviewer confirmed image preprocessing, no-code validation, library overflow/recovery, quota propagation and serial handshake fixes; no remaining actionable issue found. No critical/high unresolved finding identified.

Initial failures and fixes remain recorded in handoff/report; final33-test run has zero failed. Vite large-bundle, development ESLint support and terminal color-environment warnings were observed and not suppressed. The first two are documented maintenance/performance follow-ups; the color warning has no application effect. Main/live unchanged; no publishing or remote tests.

## User testing follow-up review — 2026-10-05

Reviewed integrated follow-up source7bbb0e7: renderer uses explicit black text fill; the asset checkbox width is scoped and tool headers are horizontal; previews preserve aspect ratio and async cleanup; inventory remains in memory, saved settings remain local. Footer links are explicit navigation with noopener/noreferrer. License text remains served by the build. Scrollbar themes include a forced-colours native fallback. No dependency, storage schema, network API or credential was added.

| Severity / area | Finding | Disposition / fix | Remaining risk |
|---|---|---|---|
| Medium / overwrite consent | Intermediate checkbox wiring could enable overwrite by unchecking blank-only | Fixed895f962: only explicit Allow overwriting grants permission; browser verifies populated rows remain protected | Existing overwrite remains an explicit user action |
| Medium / ID batch integrity | Reusing001 after Apply would collide in the next batch and reset position | Fixed895f962: exact self-commit reference guards continuation, retains position and advances sequence; explicit Next/Preview/Apply; two-batch browser test verifies unique IDs and undo | Sequence maximum requires choosing another pattern/start; collisions still block Apply |
| Low / table readability | Intermediate global90px first-column minimum widened unrelated tools | Removed in d1d4344; only Health severity has90px minimum; all headers nowrap | Long data values wrap inside bounded tables |
| Medium / label readability | Text-only backgrounds left text fill white | Fixed2773dc0: drawFields uses black; actual mirrored interior pixels and optional QR checked in Edge | Physical paper/contrast remains unverified |

Independent read-only reviewer rechecked895f962/d1d4344 and closed both table-sizing and batch-continuation findings, with no further actionable issue. Root verified focused18 tests and full181 unit/type/lint/build; five new Edge scenarios passed after correcting the new Pattern selector (its accessible label includes token help). Fresh npm audit --audit-level=moderate --json reports0 vulnerabilities across292 lock-graph dependencies. Final complete browser run and Git verification follow on feature-expansion. No critical/high unresolved security finding identified.

The first complete follow-up browser run passed37/38 and exposed a transient duplicate status during template save/refresh. The unchanged quota test still confirmed zero partial entries after the failed write. The source fix hides success notices while loading or after a read failure, preserving error alerts and recovery controls. Five unchanged quota/retry repetitions pass; final complete rerun follows. No security boundary or saved settings behavior changes.

Final integrated source38d21bd:181/181 unit25 files and38/38 local Edge, type/lint/build pass. Template status fix84748d3 is merged; no original test changed or suppressed. All13 feature tips are ancestors; main unchanged. Final diff inspected, secret-pattern scan0 and no tracked generated/dependency/environment/worktree artifacts. Same privacy/CSP/network/storage boundaries retained. No critical/high unresolved finding. Owner authorized branch publication after tests; GitHub workflow push filters do not include feature-expansion. No hosted tests or production deployment initiated.

## Accepted validation limits

No physical printer/scanner/camera trial; no Firefox/Safari run; no FieldLens receiver CSV ingestion test. Main JS bundle exceeds Vite500kB warning threshold; warning is retained. Decode supports one upright QR/Code128 in PNG/JPEG; other formats/symbologies unsupported. Browser workers/OffscreenCanvas/IndexedDB availability and storage restrictions can produce explicit failures. No critical/high unresolved finding identified in this review; final local verification passed.
