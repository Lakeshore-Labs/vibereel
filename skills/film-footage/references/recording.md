# Recording

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Recording](recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](../../film-build/references/composing.md) · [CLI](../../make-film/references/cli.md) · [Library](../../film-build/references/library.md)

A recording file is what Playwright opens and does while it records:

```yaml
# yaml-language-server: $schema=../node_modules/@lakeshore-labs/vibereel/dist/recording.schema.json
url: /runs                     # absolute, or relative to baseUrl, HOST_ORIGIN or the config's defaults.baseUrl
auth: editor                   # start signed in with .auth/editor.json
viewport: { width: 1920, height: 1080 }   # default: the config's defaults.size
waitFor: 'role=table'
include: [include/dismiss-banner.yaml]    # shared steps ({ steps: [...] }), run first
steps:
  - { action: pause, ms: 1500, label: ready }
  - { action: click, selector: 'role=button[name="Run"]', within: 'role=row[name=/Demo project/]', label: run }
  - { action: wait, text: Succeeded, reload: 10000, timeout: 300000, label: done }
  - { action: pause, ms: 2000 }
redact:
  - { selector: '[data-testid=account-menu]' }
expect:
  - { label: The run succeeded, text: Succeeded }
```

`vibereel record recordings/<name>.yaml ...` runs each file in Chrome and writes `.vibereel/captures/<name>/raw.mp4` (60 fps) and `events.json`. The events are each step's start and end in recording seconds, with its action, label and target rect, and each click's point. A step that acts on a target starts when the target is visible and scrolled into view, just before the action, so a click's time and point are where it happens on screen. A video places its camera and highlights from them.

- Steps are webreel's: `click`, `type`, `key`, `scroll`, `hover`, `moveTo`, `drag`, `select`, `wait`, `navigate` and `pause` (not `screenshot`: a still of the page would bypass redaction; take stills from the footage). Targets are `text`, `selector` and `within`. Each step can take a `label`, a `delay` (ms after it) and a `description`. A selector is a Playwright selector.
- Our additions:
  - `speed: 8` on a step plays it that many times faster in the footage; use it on a long `wait`. It covers the step from its start to the end of its `delay`, and `events.json` is on the resulting clock, so cameras and highlights need no change. To leave a stretch out, play the rest with `Bleed`'s `clips`.
  - `wait.reload` reloads the page every that many ms while it waits, for a page that does not update itself.
  - `redact` masks every element a selector matches, in every captured frame.
  - `expect` checks the page after the steps. A check that fails fails the take: it says what was missing and keeps no footage. Give every recording one, naming what must be on screen at the end.
- Sign-in: save a session with `vibereel login editor [url]` (sign in, SSO included, then close the window), and name it with `auth: editor`. Save it again when the session expires: a take that lands on a login page has an expired one.
- Each take starts in a fresh browser session, so first-visit tips, cookie banners and remembered UI state (zoom, collapsed panels) appear as a new user sees them. Dismiss or set them with steps before the first labelled step.
- The recorder runs Google Chrome through Playwright (`channel: 'chrome'`; `npx playwright install chrome` installs it). It films in a visible window, and that Chrome stays open for the next `record`, until you close it. `HEADLESS=1` hides it.
- Frames are staged in the OS temp dir, never in the project. A failed take removes its footage and leaves `failed.json` with the command to run again. The video then fails to render with that message, so it never shows stale footage.
