# What each app can do

A stand-in shows every line of its app: on screen or one click away, never dropped. It may add more.
"(spike only)" is in `prototype/` alone; the video shows it as the product's.

Paths: `W` = `platform/web/src`, `D` = `platform/web/src/desktop`, `H` = `platform/web/src/desktop/page.tsx`,
`P` = `prototype/web/src`. The desktop lists Browser, Appearance, Connections, Applications, Organization and
Builder, Assistants when the assistant context is on, each mounted app and each connection's views (H:76-85, 118-121).

## Organization (W/organization/organization.tsx)
- [ ] The organization's name and your own role on it, with a sentence saying what that role allows: `getOrganization` :144
- [ ] Members by email, with an avatar and a role badge: `listMembers` :183
- [ ] Invite a member by email as editor, viewer or guest; the token shown once to copy: `invite` :151-173
- [ ] Pending invitations and when each expires; revoke one: `listInvitations`, `revokeInvitation` :204-217
- [ ] Change a member's access: `setMemberRole` :67
- [ ] Remove a member (confirmed): `removeMember` :192
- [ ] Teams: list, create, delete: `listTeams`, `createTeam`, `deleteTeam` :224-247
- [ ] A team's members through the share dialog in Add mode: `listTeamShares`, `shareTeam`, `unshareTeam` :258
- [ ] Access: who holds a role on the organization directly; give it to a team or API key; remove it: `listOrganizationShares`, `shareOrganization`, `unshareOrganization` :104
- [ ] Writes shown to editors only :140
- [ ] Rename a team, open one team: `updateTeam`, `getTeam` (API only)
- [ ] Search members, filter by role, see access that comes through a team (spike only) P/components/appbox/members.tsx:72-88
- [ ] Search teams, a team's organization access (spike only) P/components/appbox/teams.tsx:38,89
- [ ] Search organization access (spike only) P/components/appbox/access.tsx:58
- [ ] Accept an invitation, then open the desktop (spike only) P/components/appbox/invitation-accept.tsx:42
- [ ] Roles: what each role of the organization or an app can do, as operations grouped by kind (spike only) P/components/appbox/roles.tsx:13-63

## Assistants (W/assistant/assistants.tsx, W/kinds/kind-page.tsx)
- [ ] Assistants in a data grid, sorted and paged: `listAssistants` kind-page:57
- [ ] New, edit, delete an assistant (name, instructions, model, operations), editor only: `createAssistant`, `updateAssistant`, `deleteAssistant` kind-page:55,118-120
- [ ] Share an assistant: `listAssistantShares`, `shareAssistant`, `unshareAssistant` kind-page:83
- [ ] Read the team's chats with an assistant: `listAssistantChats`, `getAssistantChat` (API only)

## Assistant tray (W/assistant/tray.tsx)
- [ ] Sparkles button opens a sheet over the windows; shown only when assistants exist :25-37
- [ ] Your chats; pick one; New chat: `listChats` :45-47
- [ ] Ask, and watch the turn stream: `runAgent`, `ask`, `getChat`, `followTurn` (W/assistant/agent.ts:6)
- [ ] Answer the question a turn asks through a form; Cancel declines; a refused answer shown :87-121
- [ ] The chat stays open across a reload :20
- [ ] Edit or regenerate a turn: `ask.follows` (API only); chat status: `chatStatus` (API only)
- [ ] Choose the assistant, response style (Concise/Detailed), edit an earlier message, full screen (spike only) P/components/assistant-tray.tsx

## Builder (W/builder/*.tsx)
- [ ] Apps; pick one: `listApps` builder.tsx:24,47
- [ ] New app (a-z0-9 name), with the build state and its diagnostics: `createApp` apps.tsx:17-46
- [ ] An app's source files, read-only: `listFiles`, `getFile` files.tsx:24-57
- [ ] Export the published build, view it, Download as JSON: `exportApp` export.tsx:13-42
- [ ] A refusal, or "not on this host" builder.tsx:39-40
- [ ] Install, write files, bind a connection, delete: `installApp`, `writeFiles`, `bindConnection`, `deleteApp` (API only)
- [ ] Explorer over pages, kinds, operations, workflows, components and appearance; Create/Edit with Assistant; Open page, Reset page (spike only) P/admin/features/app-explorer/index.tsx:107-138, details.tsx
- [ ] Workflows with a diagram, source and the operations they call (spike only) P/admin/routes/_authenticated/workflows/index.tsx
- [ ] Every app's operations, searchable (spike only) P/components/operations-page.tsx

## Connections (W/connections/*.tsx)
- [ ] The organization's connections, each Connected / Not connected / No authentication: `listConnections` connections.tsx:35-45
- [ ] Add a connection by URL, optionally with a static header: `addConnection` :54
- [ ] Connect through an OAuth popup: `connect` connect.tsx:24-42; or save a header value :31,98
- [ ] Disconnect me: `disconnect` :106; Remove from organization (confirmed): `removeConnection` :111
- [ ] "This app uses": the app's bindings: `bindings` bindings.tsx:66
- [ ] Connect prompt when the app opens, or when a call is refused for want of a connection bindings.tsx:87-125
- [ ] Each connection's operation views as desktop items: `listOperations`, `refreshOperations`, `readView`, `call` H:23-55
- [ ] Choose which tools to enable, Refresh tools, read/write/destructive hints, MCP Registry directory, OAuth client ID/secret (spike only) P/components/appbox/apps.tsx

## Applications (W/applications/applications.tsx)
- [ ] Apps with title, name, Mounted / Not mounted, Needs rebuild, and the published build: `listApps` :31-53
- [ ] An app's builds (when, by whom, hash); Publish an earlier one: `publish` :70-78
- [ ] Share an app: `listAppShares`, `shareApp`, `unshareApp` :84
- [ ] Uninstall (confirmed): `deleteApp` :62
- [ ] Versions with Publish / Put back (spike only) P/components/versions.tsx:21-45
- [ ] App Store: Discover, Installed, Install by URL, add a website (spike only) P/desktop/app-store.tsx

## Share dialog (W/sharing/share-dialog.tsx)
- [ ] Who has access, each holder by name and role; Remove :63-81
- [ ] Give access to a person, a team or one of your API keys, with a role and its sentence :96-135
- [ ] Add mode for a team (gives member, excludes the team itself) :109-111

## Appearance (D/panes/appearance.tsx)
- [ ] Skin: Mode, Palette, Corners, Density, Font, Wallpaper :12-19
- [ ] Theme Builder: a custom palette per mode, Start over (spike only) P/desktop/theme-builder.tsx

## Browser (platform/browser/web/src)
- [ ] Back, Forward, Reload/Stop, address field, open in the system browser Browser.tsx:41-47
- [ ] Tabs: new, close, move left/right, reopen closed, recently closed, New window BrowserTabs.tsx:42-59
- [ ] Tab state, title and tab count kept on the window platform/web/src/desktop/renderers/browser.tsx

## Desktop
- [ ] Workspaces: add (max 10), close, rename, move left/right, remove (confirmed), drag to reorder, swipe through the row D/arrange.tsx:87-101, chrome.tsx:164-172, core/row.ts:8, row.tsx
- [ ] Windows: move, size, snap, zoom, minimise, close, float/arrange, drag outline, Alt+arrows, divider drag, carried to the next workspace at the edge D/window.tsx:1-14,494-530
- [ ] Arrange-windows popover, Release arrangement D/window-layouts.tsx:40-59
- [ ] Window menu: New window, list, Show all windows, Restore previous, Recently closed, Close all D/windows.tsx:28-33
- [ ] Cards: Add card, place and size, remove, edit a website card's address, live page D/grid.tsx:140-160, arrange.tsx:22,66
- [ ] Icons: open, Add/Remove from Home, Add/Remove from Dock D/grid.tsx:169, home.tsx:172-186
- [ ] Overview: pinch or swipe opens it, pick a window, pick a workspace, drop a window on a workspace, Escape closes D/overview.tsx:1-8,163,177,227-247
- [ ] Shells: Classic, Bar, HAL, Ninety-five, Liquid, Island, Spine; chosen in Control Center, which applies the shell's suggested skin D/shells/*.json, chrome.tsx:195-201
- [ ] Control Center: workspaces, Mode, Wallpaper, Shell, Edit desktop D/chrome.tsx:142-204
- [ ] Launcher: search; sheet, panel, full-screen and island forms D/chrome.tsx:328-407
- [ ] Dock: pinned and open apps, magnify, rises from the edge D/chrome.tsx:59-70,314
- [ ] Island: front app, time, alerts, Done while editing D/chrome.tsx:85-91,524
- [ ] Phone: page tabs, Workspaces, dock pins, All apps, apps full screen, long press to edit D/phone.tsx:77-93, row.tsx
- [ ] Blank last page offers Add apps D/row.tsx:131; `?open=` opens a window at load D/desktop.tsx:36
- [ ] MCP view cards in a sandbox D/renderers/mcp.tsx; framed pages lift their modals D/renderers/frame.tsx

## Account and app shell
- [ ] API keys: create, shown once, revoke: `createAPIKey`, `listAPIKeys`, `revokeAPIKey` W/auth/account.tsx:51-142
- [ ] Connected assistants, Disconnect: `listConsents`, `revokeConsent`; consent screen Allow/Cancel: `approve`, `deny` W/auth/consent.tsx:62-65
- [ ] Sign in with password or a provider: `signIn`, `listSignInMethods`, `beginOIDC`; sign up: `signUp`
- [ ] Profile menu and Sign out (confirmed): `signOut` W/shell/profile.tsx:43-55
- [ ] Cmd/Ctrl+K page search W/shell/search.tsx:12; sidebar variant, RTL, font W/shell/*-provider.tsx
- [ ] Notifications settings, Tasks, Help center, people's Chats (spike only) P/admin/routes/_authenticated/{settings,tasks,help-center,chats}
