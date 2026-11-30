# Portfolio integration

The portfolio card uses the upright [512px matrix A](../public/branding/assettag-logo.png). The README, workspace screenshots and demo show the tilted hang-tag used in the web app. The portfolio loader resolves the manifest’s image paths against this repository’s default branch. See the [branding guide](branding.md) for the source vectors and icon sizes.

## Recording the showcase

The matched desktop (1280 × 800) and mobile (390 × 844) walkthroughs use the same browser actions and the eight rows in `public/examples/demo-assets.csv`. Each exports a single A4 PDF page, then opens the completed print manifest. The README embeds the APNGs, offers MP4 playback and supplies stills for reduced-motion viewers. The portfolio uses the desktop still as its cover, the desktop APNG as its demo preview and a manual carousel for the two recordings.

The [feature recordings](media/features/) are individual clips for the app’s tool pages, with separate clips for printer profiles and for navigation on desktop and mobile. Keep these files available for the future tool documentation. The cable, location and ID demonstrations use the CSVs in `public/examples/`. The data cleanup demonstrations draw from the generated synthetic test pack. No customer files are needed.

### Reproducing the recordings

From the project root, generate the sample pack and serve a local production build:

```powershell
npm run samples
npm run build
node tests/serve-production.mjs
```

In a second terminal, run the recorder with a local Chromium browser, Python with Pillow, and FFmpeg with the libx264 encoder. With Edge on Windows:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
node scripts/record-showcase.mjs
```

Use `SHOWCASE_PYTHON` and `FFMPEG` to select installed executables when they are outside PATH. The default source is `http://127.0.0.1:4173`. To remake one clip, pass its group and slug, for example `node scripts/record-showcase.mjs print-tools cable-labels`. Available groups are `overview`, `workspace-tools`, `data-tools` and `print-tools`.

The recorder captures actual browser frames between actions and holds the result of each step for reading. It starts each clip with a fresh browser context, checks the expected UI outcome, then verifies the encoded APNG can be decoded at its intended duration. The paired videos use the same frames and timing as their APNGs. Intermediate frames and timing files stay under the ignored `test-results/showcase/` folder. The feature recordings live in the documentation tree, outside the app bundle.

The existing 245-row sample PDF and reference screenshots have their own capture script, `scripts/capture-showcase.mjs`.

Contract source: private-dev-ph/portfolio at c2661ae55aa202952d21b66d778f9f0a5a2ec760, docs/portfolio-showcases.md, docs/portfolio-showcase.schema.json and lib/github.ts. Read the current upstream contract when changing metadata; the source checkout used for verification is ignored under .worktrees/portfolio-reference.

The former root manifest used name/stack/features/liveUrl/screenshot/demo/samplePdf, omitted required narrative fields, and would be ignored by the portfolio loader. The replacement uses title/techStack/keyFeatures/internalDemoAvailable/liveDemoUrl plus all required problem, purpose, role, architecture, challenge, result and lesson fields. It uses only schema-supported properties. Sample PDF links belong in README; accessible images and sections use tracked docs/media paths. No invented adoption/throughput claim is included. Repeated-label and unique-label workload evidence are distinguished.

The portfolio lists public, non-archived GitHub repositories, fetches portfolio-showcase.json from the default branch and resolves relative images against that branch's raw GitHub URL. AssetTagStudio's default branch is main. User authorized merging web-deployment into main and serving main from Cloudflare on 2026-10-04; this supersedes the initial task's prohibition on merging main. Cutover status and exact commits are recorded in implementation/handoff.md.

The owner initially asked to prepare integration for future publication. GitHub reported private at the first check and public at a later check without any session visibility action; the owner then explicitly confirmed Keep public. The root manifest and tracked image assets can be discovered on main without changing their paths. Correct metadata does not make private repositories discoverable. Exact visibility/discovery and cutover verification are recorded in implementation/handoff.md.

GitHub metadata is cached for one hour. The upstream protected POST /api/github/refresh endpoint can invalidate it; do not put the refresh secret into project files or URLs. A portfolio redeploy also refreshes the published view. On 2026-10-04, the public main manifest and all six image references were anonymously accessible and the actual upstream loader accepted the story, ordered sections, media resolution and Live control. The published portfolio still showed its older cached list after reloading; actual AssetTag Studio card rendering awaits refresh. No refresh secret was available and no portfolio source/deployment or protected endpoint was changed. Recheck the card, Live link and carousel after the next cache refresh.

The owner selected Apache-2.0 on2026-10-04. LICENSE is the official Apache2.0 text; NOTICE attributes Daniel Zachary M. Mercurio. Package metadata declares Apache-2.0, the build copies LICENSE.txt/NOTICE.txt into dist, and existing third-party notices remain applicable. No dependency version changes are needed.

Reproduce contract verification with `node scripts/verify-portfolio-showcase.mjs /path/to/portfolio-checkout`. It checks the upstream schema's supported constraints using the existing development Ajv (without its unsupported dialect declaration), rejects new unknown schema keywords, and exercises the actual upstream normalization/URL/Live-control functions through TypeScript transpilation. All image files must be tracked/nonempty and resolve against main. It does not call GitHub network functions or assert live portfolio discovery while the repository is private. No validator dependency is added to package.json; Ajv is already provided by the installed ESLint toolchain.
