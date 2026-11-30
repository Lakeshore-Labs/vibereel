# The product video: storyboard

Lakeshore Labs' look: warm paper with a faint ink grid sliding under every frame, ink type, one orange accent,
Archivo headlines with one accent word, IBM Plex Mono upper-case eyebrows and sub-labels, square corners, small
orange square bullets, ink callout tiles. A calm keynote pace, set by `tempo` in `src/theme.ts`: footage at real
speed, each shot shown whole before the camera moves, eased pushes, holds on a shot's last frame, designed
transitions between parts and beats.

UI is shown as itself: panels cut from the footage and floated as cards, never a laptop. The desktop beats (os,
phone, themes, branding) show Meridian's desktop before Refunds exists; Refunds first appears in built. After them
every page stands alone under a slim address bar with its own URL. Inside the film everything speaks as Meridian;
appbox signs only the intro and the end card.

Captions are the beat's line (`beats/<id>/vo.txt`) in an ink pill, a phrase per part, timed by the voice when the
beat is voiced. Each beat plays its own music cue, crossfading with its neighbours' and ducked under the voice.

## Story

- Act 1, the platform: intro, os, branding, themes, connect.
- The problem.
- Act 2, building it: ask, built, workflows.
- Act 3, running it safely, everywhere: people, assistants, trusted, ship, install, mcp.
- Act 4, beyond software: devices, social, combine.
- Where it runs: infra. Then close.

The library, beats outside the story: anatomy, record, access, signin, workspaces, developers; and the teaser's
change, trust and yours, cut from the hero recording.

## Versions

`src/versions.ts`: teaser (made for sound off), partners (the story), developers, security, operations, agencies,
social.

## Hero

The composition `hero`, in no version: the site's hero loop, silent, no words, seamless. One desktop, a moment per
organization, each in its own shell, its camera pushed in on what it shows, signed with its logo, name and domain,
each wiping in from the right on a line of its primary: Larkspur Health (liquid), the Scheduling Desk asks before
an after-hours MRI and is approved; Tidewell Energy (bar), its request to the Builder, then Outages lands on the
desktop; Fernhill Provisions (island), the roles on Orders; Juniper Ridge Schools (spine), its own sign-in through
its SSO.

## Beats

| Beat | Shot | Motion | Parts |
| --- | --- | --- | --- |
| Intro | "Your company's own *operating system.*" over two desktop windows; "a film by appbox" signature | the promise swells forward word by word; windows rise in depth; exit zoom-through | text-swell, Shot x2, Eyebrow |
| OS | the six apps flicked past on a rail, then the desktop, whole, right; "Every app. One desktop. Your *OS.*" left; the live Stripe card lifted out (in step); Incidents and Hiring open | rail flicks; windows open | card-rail, Shot, Panel |
| | the Incidents window (os.meridianhq.com) and the phone form side by side | panel rises, phone rises; exit whip | Panel, PhoneShot, Chip |
| Branding | Organization → Branding, its settings side small; "Your brand. On *everything.*"; name and logo, app addresses, colours lifted out one at a time | panels lift and swap | Panel x4, Headline |
| | one click: Meridian becomes Northwind Freight, live; the full Northwind desktop, Incidents at incidents.northwindfreight.com; its sign-in and email | chips pop, the address swaps, panels lift | Panel, Shot, Chip, text-swap |
| Themes | "Seven shells:" and a reel of their names; the Control Center stepping through the shells; each shell lands in a labelled gallery (Classic, Liquid, Ninety-five, HAL, Spine, Bar, Island), then Dark with a wallpaper | tiles rise as each shell is picked, the reel stopping on its name | word-wheel, Panel, Gallery |
| | Appearance: palettes, corners, density, fonts, wallpapers; "Every app *wears the skin.*" | glide onto the window and the app behind it | Panel, Chip |
| Connect | tool tiles drift around "Connect the tools you *already run.*" on a paper plate | drift, pull back | LogoWall |
| | meridianhq.com/connections: Linear, Sentry, Stripe, each chip in its colour; the MCP Registry lifted out | push, pull back; callouts; a grid of tools fills to "9,000+" | Shot+AddressBar, Panel, Chip, count-grid |
| Problem | "Every company has one process held together by *email* and *spreadsheets.*"; refund emails pile up, a half-filled spreadsheet, Stripe's payments, a counter climbing to "43 refunds waiting" | cards land on a stagger; counter climbs | Headline, EmailStack, Sheet, Pop, Count |
| | "At Meridian, it was *refunds.*" | two cards cut hard, the last word punched up in the accent | punch-lines |
| Ask | "So Dana didn't file a ticket." (standalone: "Dana runs Finance. She didn't file a ticket.") | the line types itself, comes forward and is selected | text-select |
| | meridianhq.com/assistant: "She *asked.*"; her request lifted out; the assistant in the Builder starts planning | a pulsing border while it works; push on the request | Shot+AddressBar, Panel, pulsing-border |
| Built | "Minutes *later.*": Meridian's desktop; Refunds lands in the dock and on the desktop, its live card lifted out; "Refunds · live on every desktop"; Refunds opens | chip at the landing; card lifts | Shot, Panel, Chip |
| | "Its data, its pages, its *logic.*": the Builder's work as a log, each step running then done | log writes itself | agent-steps |
| Workflows | Refund: Requested → … → Refunded | status pill cycles | status-cycle |
| | refunds.meridianhq.com/workflows: the run, the camera pushed in on the graph | camera follows the run | Shot+AddressBar |
| | "Refunds waiting: *0*", the problem's 43 counted down | count down | Eyebrow, Count |
| People | "Built fast. Run *carefully.*"; meridianhq.com/organization: an invite; Meridian's people streaming past, the grant clicked, each monogram turned (Finance approves, Support requests); Roles, landing on the Roles on Refunds matrix | pushes; callouts; exit whip | Shot+AddressBar, roster-grant, Chip |
| Assistants | Refunds Desk: instructions, provider/model/harness strip, the operations it may use, a test chat that asks | pushes; callouts | Shot+AddressBar, Panel, Chip |
| Trusted | "Assistants you can *trust.*" | words rise | Title |
| | meridianhq.com/assistant: the $480 refund; "When a change needs your say, *they ask.*"; the approval card lifted out, then "Approved by you" | border pulses until Approve | Shot+AddressBar, Panel, Chip, pulsing-border |
| | Finance thread; the chat's cost on the record | messages land, counter | channel-thread, Count |
| | "Assistants act as you, never more." | marker highlight; exit collapse | text-highlight |
| Ship | "Refunds is a product." | the line types; its app flips Incidents → Hiring → Refunds | word-flip |
| | meridianhq.com/applications: Publish as a product, 128 customers | pushes; callouts | Shot+AddressBar, Chip |
| | its sign-in at refunds.meridianhq.com, lifted out large; "Every page has its own address" (said once) | rises | Panel, Chip |
| Install | Refunds exported as a package, Meridian → Northwind, the app store, Stripe bound; installed in Northwind's brand | pushes; callouts; the organization's name swaps | Shot, Panel, Chip, text-swap |
| MCP | Meridian's apps and operations in the middle; Claude and ChatGPT (real screenshots) wired to them; the proof Claude is connected (Add custom connector) | edges draw; a request travels; requestRefund lights; the MCP App approval lifts out of the chat; "Built Refunds v15" comes back | Diagram, AppHub, ClientCard x3, Panel |
| | the AI chat: the MCP App ("The app's own page") | pushes; callouts | Shot, Chip |
| Devices | "Your apps, on *real devices.*": meridianhq.com/devices, the Raspberry Pi fleet (one Pi, then a grid of 42), a health-gated rollout and its rollback; peripherals each landing in the Refunds workflow; the kiosk screen; the loading-bay door opened from the page; Claude asking the fleet | pushes; callouts | Shot+AddressBar, Panel, Chip, count-grid |
| Social | "Every channel, *one inbox.*": meridianhq.com/social, the channels' logos on a ring folding into one inbox; a 1★ review held for a person with its drafted reply, approved; a post from a one-line brief; the week's calendar approved in one go | pushes; callouts | Shot+AddressBar, logo-assemble, Chip |
| Combine | "Built the same way, everything *combines.*": Social, Refunds and Devices snap onto Review Recovery through their bindings; built and published from one request; a 1★ review opens a refund case, shows on the returns-desk screen, its reply waits for approval | nodes and bindings draw; pushes; the run's line gathers word by word | Diagram, Node, Shot, Chip, word-gather |
| Infra | everything collapses into one binary, copied to a server and run in a terminal; no containers; it drops onto our cloud, AWS, Google Cloud, Azure, your servers; then "Your data never *leaves.*": the organization's boundary, only operation calls cross | assemble, drop; diagram | Binary, terminal-simulator, Target, Boundary, Diagram |
| Close | meridianhq.com/builder: Export; "Real Go + React" | push on the export | Shot+AddressBar, Chip |
| | git.meridianhq.com/meridianhq/refunds: the repository; its terminal, "git push" and the build it starts | cut between them | Panel, Chip, terminal-simulator |
| | "Refunds took one request. What will your company *ask for next?*": six real app pages | tiles rise | Gallery |
| | appbox wordmark; "Batteries included." then "Fully yours." beneath it, held together (not spoken) | blocks fan, collapse into one per letter, each becomes its letterform; lines rise | block-wordmark, Headline |
| Anatomy | "Five parts. Every *app.*": Refunds in the Builder's explorer, each part lit as it is named (kinds, operations with their five implementations, pages, the workflow, access rules) | strip lights in step | Shot+AddressBar, Panel, Chip |
| Record | "Nothing goes *unseen.*": the record filtered to Refunds Desk, the $480 turn opened: who acted, as whom (underlined), what it touched; "Every call, *priced.*" | pushes; callouts | Shot+AddressBar, Panel, text-highlight |
| Access | "Access, *precisely.*": roles on Refunds; one refund shared alone; a team inside a team; "Only what is *shared.*": Leo, a guest, sees only that refund; roles · shares · teams · guests built word by word | pushes; callouts | Shot+AddressBar, Panel, Chip, text-build |
| Sign-in | single sign-on through Okta; the account's security page; a machine calling with its key in a terminal; ChatGPT's consent revoked | pushes; callouts | Shot+AddressBar, Panel, Chip, terminal-simulator |
| Workspaces | "A workspace for" and a reel stopping on Finance, Ops and Launch as it swipes; the overview; a live card from Incidents placed on Launch; "And on your *phone.*" beside the same Finance workspace | the reel stops as it swipes | word-wheel, Shot, Panel, PhoneShot |
| Developers | "It's just *code.*": the repository cloned, built with Go, run; "Keep building, with *Claude Code.*" over MCP adds a Reason column | pushes; callouts | Shot, Panel |
| Change | "Change the software by *asking.*": Tidewell's request to the Builder lifted out to read; Outages lands on the desktop, its live card | panels rise | Shot, Panel, Chip |
| Trust | "Assistants you can *trust.*": Larkspur's Scheduling Desk: acts as you, asks for your approval, on the record | pieces lift out one by one; the ask's border pulses | Panel, pulsing-border |
| Yours | Fernhill's members, then its roles on Orders; the four organizations' marks dealt and collapsing into one beside Fernhill's page and Juniper's sign-in; "On our cloud *or yours.*" | quick cuts | Panel, logo-collapse, Target |

## How to change it

- **Brand**: `brand.json`: palette, `font` and `mono` (Google Fonts families, by name), `grid`, `name`, `domain`,
  the voice and the music style. The host's other organizations are `brands/<id>.json` with `data/<id>.ts`
  (`?brand=<id>`); a brand's logo is drawn in `host/src/marks.tsx`.
- **Look and pace**: `src/theme.ts`: colours, type, radii, shadows, captions, layout, the address bar (`chrome`),
  diagrams, sound levels, cue timing, and `tempo` (1 calm; lower faster; higher slower). No beat holds a colour, font
  or duration of its own.
- **4K**: set `output` in `src/theme.ts` to `{ width: 3840, height: 2160 }`.
- **Parts**: `src/parts/` holds what beats are made of: Shot (a recording; with `url`, under its address bar), Panel
  (a region of a recording or a still, as a card), ClientCard, Headline, Eyebrow, Title, Pop, Chip, Count, Button,
  Diagram, AppHub, Gallery, LogoWall, EmailStack, Sheet, Music; Wheel (word-wheel), SwapLabel (text-swap), Terminal
  (terminal-simulator). Elsewhere a beat places a snapcn scene itself. A beat passes copy, footage times and
  regions; layout and motion stay in the part.
- **Copy**: the `copy` object at the top of `beats/<id>/Beat.tsx` (`src/Titles.tsx` for the intro), each page's URL
  included; `*word*` paints a word in the accent. Names, numbers and domains come from `data/`. The line is
  `beats/<id>/vo.txt`; a part's `caption` may be a piece of it.
- **Line variants**: add `beats/<id>/vo.<variant>.txt`, register it in the beat's `variants` in `src/beats.tsx`, give
  the beat `copy.say` cues for it (`beat.variant`), and list it in a version as `'<id>:<variant>'`. It renders alone
  as `beat-<id>-<variant>`.
- **Phrases**: `copy.say` splits the line into phrases, in order, covering it word for word; a part speaks one with
  `say: copy.say.x`, or several with `say: [{ at, say }]`. `keep` on a part holds it as designed, or for at least
  that many frames. Cue timing is `cue` in `src/theme.ts`.
- **Voice**: `pnpm voice <beat>` re-voices a beat from its line (ElevenLabs credits). A beat whose line
  changed, or whose `public/<id>/vo.json` says `rejected: true`, plays captioned and unvoiced until it is re-voiced.
- **Music**: `node scripts/music.mjs [beat ...] [--dry]` makes each beat's cue (Eleven Music credits; `--dry` prints
  the plan and spends nothing). A beat whose length no longer matches its cue plays without music until it is
  remade.
- **Versions**: `src/versions.ts`, each an ordered list of beat ids. Each beat also renders alone as `beat-<id>`.
- **Re-record a beat**: with the host running, `pnpm record <beat>`. If its timing or layout changed,
  adjust the beat's footage times (`{ from, to }`, `cam`, callout `t`, in the recording's seconds) and its panel
  regions (`view`, in the recording's CSS px). After re-recording themes, `node scripts/theme-stills.mjs`; for the
  app stills, `node scripts/stills.mjs`.
- **Render**: `npx remotion render <version> out/<version>.mp4` (or `beat-<id>`); a still:
  `npx remotion still beat-<id> out.png --frame=<n>`.
- **The site**: after a change to `public/`, `pnpm film` in `product/site` remakes its web copies.
