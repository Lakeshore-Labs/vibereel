# appbox product video — script

Audience: design partners and customers. Forward-looking. Meridian is the invented customer; Dana Okafor runs Finance there.
Line: Your company's own operating system. Assistants you can trust do the work in it, and you change the software just by asking.
Story: the platform Meridian already runs on → the one process still held together by email (refunds) → Dana asks, and Refunds is built → it runs safely, reaches customers and every AI client → beyond software: devices, social channels, and everything combining → it's real code, and one app of many.

# Act 1 — The platform

## Intro
Screen: Meridian's desktop rising out of the paper grid; "a film by appbox" small.
VO: Your company's own operating system.

## Your OS
Screen: Meridian's desktop with the apps it already runs (Incidents, Hiring, Expenses, Catalog, Dunning), live cards, the phone form. No Refunds yet.
VO: This is Meridian's operating system: every app its team works in, on one desktop.

## White labelling
Screen: Branding: name, logo, domain, colours, sign-in page; Meridian re-skins live into Northwind Freight.
VO: Your name, logo and domain: on the desktop, every app, the sign-in page and every email.

## Themes
Screen: Control Center stepping through the seven shells; the gallery; Appearance.
VO: Seven shells, any palette. One OS that looks the way your company works.

## Connect
Screen: logo wall; Connections with Stripe, Linear, Sentry; the MCP Registry. Stripe ends lit.
VO: Wired to the tools you already run: Stripe, Linear, Sentry, Notion, and thousands more.

# Bridge — The problem

## The problem
Screen: kinetic type over a messy stack: refund emails, a spreadsheet, the Stripe dashboard, a counter climbing to "43 refunds waiting"; then the title "At Meridian, it was refunds." on the line's last words.
VO: Every company has one process held together by email and spreadsheets. At Meridian, it was refunds.

# Act 2 — Building it

## Ask the in-app coder
Screen: Dana types the request to the assistant in the Builder; it plans and starts writing.
Prompt: When a customer asks for a refund, check their risk. Refund small low-risk orders right away; otherwise run the fraud check and send it to finance.
VO: So Dana didn't file a ticket. She asked.

## Built
Screen: the coder's steps tick off (kinds, operations, page, workflow, build); back on the desktop, the Refunds icon lands in the dock and its card goes live.
VO: Minutes later, Refunds was on the desktop of everyone who needs it: its data, its pages, its logic.

## Behind the scenes
Screen: the workflow running run 1042: risk, fraud check, finance approval, refund; it ends on "Refunds waiting: 0".
VO: Behind it, a workflow runs every refund, around the clock.

# Act 3 — Running it safely, everywhere

## Your people
Screen: Organization: invite, teams, roles; Finance approves, Support requests.
VO: Built fast. Run carefully. Finance approves, Support requests, and each role does only its part.

## Assistants
Screen: configuring Finance's assistant: instructions, model, operations it may use per app, spend limits; a test chat that respects them.
VO: Give each team an assistant: its instructions, its model, and exactly which operations it may use.

## Trusted assistants
Screen: Refunds Desk handles the $480 Acme refund as Dana and stops for her approval because a write over $250 needs her say; the record: who, what, and what each call cost.
VO: Assistants act as you, never more. When a change needs your say, they ask. Every call and its cost is on the record.

## Ship it as a product
Screen: Refunds offered as Meridian's own product at refunds.meridianhq.com, in Meridian's brand, nothing saying appbox; a customer signs in.
VO: Any app can become your product: your address, your name, something your customers sign in to.

## Install anywhere
Screen: Refunds exported from Meridian, travelling as an export (source and migrations, no data), installed into Northwind Freight: schema migrated, its bindings asking Northwind to connect Stripe, live under Northwind's brand; an app-store shelf.
VO: Every app is portable. Export it, install it in another organization, or offer it in your own app store.

## Use it from anywhere
Screen: the diagram: Meridian's apps, live lines to Claude and ChatGPT; a request travels, the approval card appears in the chat, a change is built.
VO: Every app is an MCP server. Use it, even build it, from Claude or ChatGPT, its pages right in the chat.

# Act 4 — Beyond software

## Devices
Screen: Meridian's Oakland distribution centre: a fleet of Raspberry Pis with live telemetry; the returns-desk screen deployed to 12 kiosks with a health-checked rollout; an NFC tap, a receipt printed, a parcel weighed, a camera snapshot, each landing in the Refunds workflow; a relay opens the loading-bay door; asking the fleet from Claude which scanners are offline. The returns desk's card reader is its scanner.
VO: It reaches the physical world too: Raspberry Pis, screens, printers, scanners and cameras, running your apps under the same rules.

## Social
Screen: Facebook, Instagram, LinkedIn and Google reviews in one inbox, each pre-triaged with a drafted reply; negative ones held for a person; a week of posts approved in one go; a post made from a one-line brief and the brand's own photos.
VO: Your channels too: Facebook, Instagram, LinkedIn and your reviews. Assistants draft every reply; you approve what goes out.

## Combine anything
Screen: Dana asks for a Review Recovery app; a diagram snaps together reviews, refunds and Meridian's own returns-desk screen through bindings; a 1-star review opens a refund case, the returns-desk screen updates, the public reply waits for approval.
VO: Built the same way, everything combines: reviews, refunds and the returns-desk screen, joined into one new app with one request.

## Your infrastructure
Screen: a designed diagram: one binary, your database, our cloud or yours, the organization boundary, sign-in, AI clients outside, data inside.
VO: It runs where you need it: one binary, on our cloud or yours, and your data never leaves your organization.

# Close

## Close
Screen: the repository and the editor, git push; then the apps Meridian runs; the end card: "Batteries included. Fully yours."
VO: It's real code, in your repo. Refunds took one request. What will your company ask for next?

---

## Connections to show
- Money: Stripe, PayPal, Avalara
- Work: Atlassian (Jira, Confluence), Linear, Notion, Monday, Airtable, Todoist
- Engineering and ops: Sentry, Grafana, GitLab, CircleCI, Netdata
- Design and content: Figma, Canva, Miro, Webflow
- Everything else: Zapier (9,000+ apps), Composio (1,000+)
- Also shown: Slack, Google Workspace, Salesforce, HubSpot, GitHub

# Library — beats for other versions

These stand alone; versions for each audience pick from them (src/versions.ts).

## Under the hood
Screen: one app's anatomy in the Builder: its kinds (the data), operations with their implementations (generated, SQL, Go, a prompt, a connection's operation), pages, workflows and access rules, each lighting up as named.
VO: Underneath, every app is the same simple parts: its data, its operations, its pages, its workflows and its access rules.

## On the record
Screen: the record of a chat and a run: every turn, step, operation call and model call, who acted and as whom, what it touched, its tokens and cost; filters by member, assistant and app.
VO: Nothing goes unseen: who acted, as whom, what it touched, and what each model call cost.

## Access
Screen: roles per kind with their operations, a share on one single record, a team inside a team, a guest seeing only what was shared with them.
VO: Access is precise: roles on every kind, shares on one record, teams inside teams, and guests who see only what's shared.

## Sign-in and keys
Screen: single sign-on with the company's identity provider, API keys shown once and revocable, connected AI clients with their consent and a one-click revoke.
VO: Sign in with your company's identity provider, give machines their own keys, and revoke any AI client in one click.

## Workspaces
Screen: several workspaces swiped through, the overview of every window, live cards from any app placed on the grid, and the same workspace on the phone.
VO: A workspace for each job, live cards from any app, and the same desktop on your phone.

## For developers
Screen: git clone of the app's repository, go build, the app running locally; then Claude Code connected over MCP adding an operation, the build passing, the change on the desktop.
VO: For developers, it's just code: clone it, build it with Go, keep building with Claude Code over MCP.

## Teaser: change it by asking
Screen: Tidewell Energy's request to the Builder, lifted out to read; Outages lands on its desktop, its live card lifted out.
VO: Change the software by asking: one request, and the app is built.

## Teaser: assistants you can trust
Screen: Larkspur Health's Scheduling Desk: who it acts as, the approval it asks for, then approved; its model calls and cost.
VO: Assistants you can trust: they act as you, ask for your approval, and every call is on the record.

## Teaser: yours
Screen: quick cuts: Fernhill Provisions' members, then its roles on Orders; the four organizations' marks beside Fernhill's page and Juniper Ridge Schools' own sign-in; where it runs, our cloud or yours.
VO: Your people and their roles. Your brand, on every page. On our cloud or yours.

## Standalone lines
A beat whose story line leans on the beat before has a standalone variant in beats/<id>/vo.standalone.txt, used by versions that start elsewhere.
- ask: Dana runs Finance. She didn't file a ticket. She asked.
- close (teaser): What will your company ask for next?

The phone recording (beats/phone) is footage the OS beat uses, not a beat of its own.
