# lingplay

Scratch-style game building in 3D, for kids. Blockly palette, a coroutine
interpreter, React Three Fiber + cannon-es, MySQL, deployed to a single droplet.

Live at [play.lingcode.dev](https://play.lingcode.dev).

## Getting started

Use Node.js 22 or newer. CI and production use Node.js 24.

```bash
npm install
npm run db:migrate      # applies every migration in migrations/, in order
npm run dev             # http://localhost:3000
```

You need a local MySQL. Defaults are `root` @ `localhost` with no password and
a database named `gameengine` — override with `MYSQL_*` (see `.env.example`).

`JWT_SECRET` is required in production and the app **refuses to sign tokens
without it**. In development it falls back to a random per-process value and
warns. That is deliberate: the previous silent fallback meant every restart
invalidated all sessions with no error anywhere.

## Verifying

```bash
npm run test:all    # one tsc compile, then every pure-logic suite (scripts/all-gate.mjs)
npm run type-check  # must be zero; the build enforces it
npm run lint        # must be zero; the build enforces it
npm run smoke       # loads every page in real Chromium
npm run a11y        # accessibility checks in real Chromium
npm run test:visual # renders real starter models and measures their pixels
npm run test:browser -- http://localhost:3456  # full browser and API gate
npm run test:journey -- http://localhost:3456  # creator journey only
```

The browser gate runs against a loopback server and a migrated local MySQL
database named `gameengine_test`. Set `MYSQL_DATABASE=gameengine_test` for both
the server and tests. Run `npm run seed:examples` on that database and start
the server with `FEATURE_FLAG_CREATION_AI=true` and mail delivery disabled.
The suites create test accounts, including a local moderator. The journey
covers signup, Sky Steps, adding a character, blocks, review, publication,
signed-out access and remixing. The camera check uses Chromium's simulated
capture device. See `.github/workflows/ci.yml` for the full setup.

**Every block a child can drag is checked to actually do something.**
`test:palette-coverage` asserts each of the 128 blocks resolves to an
interpreter case, a hat the runtime starts, or an operator — and that the
toolbox never offers a type with no definition. That invariant was verified by
hand once, when the palette was 107 blocks. A block that drags, snaps and saves
but does nothing at runtime raises no error anywhere; a child just assumes they
used it wrong.

**Nor is a passing test suite proof anyone can see anything.** A child opened
the Animation Editor and asked "why can't I see anything?" — the model had
loaded, all 16 bones were listed, nothing threw, and every assertion was
green. The viewport was empty because the component that renders the model was
defined *inside* its parent, so React remounted it on every parent render and
discarded the loaded GLB. `react/no-unstable-nested-components` is now an
error, and `npm run test:visual` is the only check in the repo that looks at
rendered pixels.

**A status code is not proof a page works.** A deploy once white-screened the
whole site with a client-side exception while every page returned HTTP 200.
`npm run smoke` exists because of that, and it is verified to fail when a JS
chunk goes missing. Same for `a11y` — its detectors are checked against crafted
DOMs, because a check that cannot fail is decoration.

## Architecture

| Area | Where | Notes |
|---|---|---|
| Blocks | `lib/blockly/definitions.ts` | Pure data. Adding a block needs **no serializer change** — `BLOCK_SPECS` is derived reflectively |
| Runtime | `lib/runtime/interpreter.ts` | Generator-coroutine interpreter. No React, no THREE. A failing or unknown block is recorded on `RuntimeWorld.scriptErrors` and shown as a badge in the player — it used to be swallowed silently |
| Player | `components/player/GamePlayer.tsx` | Implements `RuntimeContext`; every method is optional so old contexts keep compiling |
| Editor | `components/editor/` | Blockly workspace keyed per object, so each sprite owns its scripts |
| Access control | `lib/auth/projectAccess.ts` | Pure `decideAccess()`; `lib/auth/access.ts` wires it to a request |

### Adding a block

1. `lib/blockly/definitions.ts` — one JSON object, plus a toolbox entry
2. `types/game.ts` — add to the `LogicBlockType` union
3. `lib/runtime/interpreter.ts` — one `case` in `runBlock`
4. If it touches the world, add an optional method to `RuntimeContext` and
   implement it in `GamePlayer`

Operators are cheaper still: one line in `BINARY_OPS`/`UNARY_OPS` generates the
block *and* its toolbox entry.

### Pure modules

Several modules are deliberately import-free so node tests can require them
directly: `projectAccess`, `coppa`, `keyword-scan`, `soundCatalog`,
`proceduralAnimation`, `customAnimation`, `paint/tools`, `i18n/messages`,
`tutorials/catalog`, `blockly/definitions`.

**Use relative imports in these** — the test scripts run bare `tsc`, which does
not resolve the `@/` alias.

## Generated content

```bash
npm run generate:backdrops             # 32 SVG backdrops
npm run generate:models                # 59 starters, the metal dragon, and 19 props
node tools/minion/convert.mjs          # separately rebuild the supplied FBX
node tools/models/generate.mjs --check # compare the generated bytes with the shipped GLBs
npm run generate:previews              # 80 WebP covers using Playwright Chromium
```

The Node generators in `tools/models` keep existing URLs, origins and measured
envelopes from `lib/prefabs/generatedStarterModels.ts`. The generators bake
short-range ambient occlusion into vertex colors in the fitted rest pose.
Details move with their joint, with no extra render passes or texture fetches.
The metal dragon keeps its raw vertex bounds. Other generated models use
meshopt compression.
Drei registers the decoder automatically. A standalone GLTFLoader needs
`setMeshoptDecoder`.

The existing Minion uses the converted GLB from `tools/minion/convert.mjs`.
Its denim texture and surface finishes are applied in
`lib/models/minionMaterials.ts`. The preview renderer applies the same materials.

After changing a model, regenerate the covers and bump the revision in
`lib/models/catalogUrls.ts` for immutable browser caches. To render with
installed Chrome, use `CHROME_CHANNEL=chrome npm run generate:previews`.
`npm run test:all` decodes the generated library and checks bounds, geometry
and cover availability. `npm run test:visual` checks lighting on all 80 models.

## Security headers

`next.config.js` sets a Content-Security-Policy, HSTS, `X-Frame-Options`,
`Referrer-Policy` and `Permissions-Policy` on every response, and marks
`/models/*` and `/backdrops/*` immutable. The CSP is strict about scripts
(self only) and permissive about images, media and fetches (`https:`), because
a child's project can reference a model on another host. `unsafe-eval` is only
added in development for React Refresh. If nginx on the droplet also sets any
of these, remove one copy — duplicated CSP headers intersect.

Cloudflare Web Analytics is enabled for the parent domain. The Lingplay
Nginx site appends [no-transform](https://developers.cloudflare.com/web-analytics/faq/)
to HTML responses to prevent the automatic script injection. Keep the
existing cache policy and CSP. On a replacement host, put this map at HTTP
scope before the Lingplay server block.

```nginx
map $upstream_http_content_type $lingplay_no_transform {
    default "";
    ~*^text/html no-transform;
}
```

Inside the existing `location /` that proxies `play.lingcode.dev`, add
`add_header Cache-Control $lingplay_no_transform always;`. Validate with
`nginx -t` before reloading. Check that private pages still have
`private, no-store` and the model files retain `immutable`. The public
browser smoke test checks for the injected script.

## Managed email

Consent messages, password resets and outage alerts use the
[LingCode Cloud send-email function](https://lingcode.dev/docs/cloud/functions.html).
Set LINGCODE_CLOUD_BACKEND_ID and LINGCODE_CLOUD_ANON_KEY for the Lingplay
backend in the private server environment. Ensure the function is available on
that backend and restart Lingplay. Without both settings, delivery stays off.
The application has no direct mail vendor fallback.

An invalid sender key in the Cloud function logs requires a repair at
LingCode Cloud. The managed function uses the shared service credential.
Keep that credential out of Lingplay. Check delivery through the function
after the operator rotates the key. A healthy app database alone does
not confirm email delivery.

## Optional Astra integration

The editor, character generator, translations and in-game AI blocks use LingModel
by default when its token is configured. To enable GPT-6.3 Astra, set both
`LINGPLAY_AI_PROVIDER=astra` and a dedicated `LINGPLAY_OPENAI_API_KEY` in the server's
private environment and restart Lingplay. Clear the provider setting and restart
to switch back. Requests never retry against another provider. The dedicated key
leaves the separate moderation configuration unchanged.

Before activation, review [OpenAI's under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance).
Confirm Zero Data Retention for the API project before processing personal data
from children below the applicable age of digital consent. The request setting
`store: false` alone does not establish Zero Data Retention. First test with
synthetic data in a private environment and confirm billing and model access.

## Deploying

The build and systemd service look in `/opt/lingplay/runtime/current/bin` first.
Point `current` at a verified Node.js 24 installation for Lingplay, or install a
supported system runtime. Check the Node version in the deploy log.

```bash
./deploy.sh
```

rsync → migrations → build → restart → browser smoke test. It will **fail the
deploy** if the smoke test does.

Three things it does deliberately:

- **Stops the service before wiping `.next`.** The old process used to keep
  serving during the rebuild, handing browsers HTML that referenced chunk files
  the build had just deleted. A brief 502 retries cleanly; a corrupted app does
  not.
- **Keeps the previous build** as `.next.prev` until the browser smoke test
  has passed, and **restores it if the smoke test fails**. It used to delete
  the previous build a few lines before the test that would have needed it.
  A machine without Playwright now fails the deploy instead of silently
  skipping the test; set `LINGPLAY_SKIP_SMOKE=1` to ship unverified on purpose.
- **Excludes `public/uploads`.** That holds user drawings, recordings and
  uploaded models, and `rsync --delete` erased it on every deploy until this
  was added. Only `public/uploads/models/` is gitignored, so the other
  subdirectories can exist locally — the rsync exclude is what protects the
  droplet's copy, not `.gitignore`.

Migrations are tracked in a `schema_migrations` table and skipped once applied —
`001` creates a trigger that cannot be re-run without `SUPER`.

## The systemd unit

`deploy.sh` assumes the unit already exists, so `ops/lingplay.service` is the
canonical copy — install it to `/etc/systemd/system/` when rebuilding a droplet
rather than retyping it.

It depends on MySQL with **`Wants=`, not `Requires=`**. `Requires=` propagates
MySQL's *stop* to us and never propagates its *start* back, so when
unattended-upgrades installed `mysql-server` 8.0.46 on 2026-09-02, systemd
stopped LingPlay, restarted MySQL, and left the site serving 502 for 24 hours.
`After=` still orders us behind MySQL at boot. This cannot be corrected with a
drop-in: systemd only lets a drop-in *append* to a dependency list, never reset
one, so the base unit is the only place it can be fixed.

`Restart=always`, not `on-failure`, for the same outage: the stop was a clean
SIGTERM, which `on-failure` ignores by definition. Note that `Restart=` is never
consulted for job-driven stops at all, so it is not sufficient on its own — that
is what `ops/uptime-check.sh` covers, curling the origin every five minutes from
cron and starting the unit back up. It logs to `journalctl -t lingplay-uptime`
and needs nothing configured, which is why it is separate from
`scripts/alert-errors.mjs` below.

## Backups

`scripts/backup-db.sh` runs nightly from cron on the droplet, keeping 14 days.
It verifies the archive is intact and contains tables, and **deletes the file
rather than keeping a dump that restores nothing** — a backup that looks fine
and is empty is worse than a loud failure.

Set `BACKUP_S3_URI` (plus `BACKUP_S3_ENDPOINT` for DigitalOcean Spaces and the
usual `AWS_*` credentials) and each archive is also copied off the droplet;
set `BACKUP_GPG_RECIPIENT` to encrypt it first. Without those it prints that
backups stay on the host, because a host loss then takes the database and its
backups together.

## Alerting

`scripts/alert-errors.mjs` runs from cron every five minutes on the droplet.
It fails `/api/health` loudly and emails `ALERT_EMAIL` (through the same
LingCode Cloud sender as parental-consent mail) when the health check fails or
`error_events` spikes past `ALERT_ERROR_THRESHOLD` in the last window, with a
one-hour cooldown so an outage does not mail twelve times.

## Publishing a child's game

"Share publicly" moves a project to `moderation_pending`. A moderator opens
`/admin/reports`, plays it, and clicks **Publish** or **Reject**
(`/api/admin/moderation`). Only then does it appear in Explore and become
playable from its link — `decideAccess` requires all three of
`visibility = 'public'`, `is_published` and `moderation_status = 'published'`.
Approval freezes the graph into `publication_snapshots` (the table migration
008 created for this and nothing had written to). Strangers play that
snapshot; the owner keeps editing the live graph. The share dialog says when
the public version is behind and offers "Send the new version for review",
which captures a pending snapshot. The old version stays public until a
moderator clicks **Publish update** or **Keep old version**. Games published
before snapshots existed (the seeded examples) fall back to the live graph.
`test/visual/publish-flow.mjs` walks the whole path in Chromium.

## Safety

This is a product for children, and the safety paths are load-bearing:

- **COPPA** — date of birth at signup, age band, and single-use hashed parental
  consent tokens. Publishing is blocked server-side for under-13s until a parent
  consents.
- **Moderation** — text is screened on create, update, publish, AI input *and
  AI output*. Reports feed an admin queue; a take-down hides the project from
  the gallery.
- **Access** — editing is owner-only and `visibility === 'public'` never grants
  write. Guests are identified by cookie, which is what made those checks
  possible at all.
- **World Builder is private-phase only** — template worlds start as private
  drafts and can be edited and played only by their owner. Public release is
  blocked until the later candidate, asset-quarantine, approval, and reviewer
  phases are implemented.

## Deliberate omissions

**No comments, and no studios.** Not a gap — a decision. "There is no open chat
between children" is in the privacy policy, not only the marketing, which makes
it a representation to parents and a COPPA-relevant statement for under-13s.
Shipping comments would make it false on deploy. Remix carries the community
loop instead, and `test:journey` covers the whole chain: share → open it signed
out → remix it. Revisit only by changing the promise first, in public, on
purpose.

## Known gaps

Honest, not exhaustive:

- **micro:bit and other hardware extensions** are absent — no board to verify
  against, and shipping unverified hardware code to children is worse than not
  shipping it.

**Video Sensing** ships. `turn video on/off`, `video motion`, `video
direction`, `when video motion > n`, and `set video transparency`. The camera
stays off until a script turns it on, nothing leaves the browser, and the
stream is stopped the moment video is turned off. Motion detection is a pure
function in `lib/video/motion.ts` tested against frames built by hand — a
camera can tell you *something* moved, only a constructed frame can tell you
whether "moved right" reports right. `npm run test:video-camera` drives the
whole pipeline through Chromium's synthetic capture device.

What that still cannot answer is calibration: whether the noise floor and
sensitivity feel right for a hand waving in a real room. That needs a person
with a real camera.
- **Sounds are synthesized**, not recorded. Kids can record their own instead.
- **19 interface languages.** The browser gate switches through each language,
  checks the homepage and menu at three screen widths, and verifies Arabic
  right-to-left scrolling and persistence. The catalog tests check homepage
  messages, placeholders, block labels and toolbox categories. English and
  Chinese have the most complete catalogs. Other languages still use English
  for some editor controls, account pages, policies and tutorial instructions.
  The twelve languages in `lib/i18n/locales/` and new translations still need
  native-speaker review before a wider rollout.
- **No error monitoring.** Failures surface in `journalctl -u lingplay`.
- **The React Compiler rules are off in twelve files.** All 67 violations have
  been read individually; two were real defects and are fixed (an impure
  `performance.now()` during render, and a hook returning a stale ref
  snapshot). The remaining 65 are deliberate patterns — SSR-safe state, an
  imperative game loop, refs written inside pointer handlers. The rules are
  errors everywhere else. Reasoning in `eslint.config.mjs`.
- **None of this has been tested with an actual child.** Everything is verified
  against the author's assumptions about what a child will do.
