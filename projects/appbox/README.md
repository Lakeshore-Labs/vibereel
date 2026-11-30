# The product video

A forward-looking product film for design partners and customers: a library of beats that mix into a version per
audience, and the site's hero loop. The first project in the video-vibe workspace.

- It is design inspiration more than a record of what is there: a page the product lacks is mocked as it should be,
  showing every capability its app has ([capabilities.md](capabilities.md)).
- Meridian is the invented customer, Dana Okafor runs Finance there; Northwind Freight is a second organization.
  appbox appears only as the maker: the intro's signature and the end card.
- Every mock name, number and record is in `data/`, shared by the host and the film; every third-party mark is in
  `logos/`, from Simple Icons or the vendor's own avatar.
- Every beat is recorded from the host: a Vite page of the kit's desktop, `@appbox/platform-web/desktop`, with the stand-ins, no backend.
- The public assets include the footage and stills used by the shipped Appbox site, plus the existing voice takes.
  These web copies allow a fresh clone to play and render the film. Re-record a beat for a full-resolution master.
  The screenshots in `public/clients/` were taken by hand.
- Devices and Social are shown as appbox's own capabilities.
- The optional recording host uses the built desktop in a sibling Appbox checkout.

The story and its lines are [script.md](script.md); how each beat is shot, and how to change it, is
[storyboard.md](storyboard.md).

## Play or render

Install dependencies with `pnpm install --frozen-lockfile` at the repository root. From this project directory:

```sh
pnpm studio
pnpm render teaser out/teaser.mp4
pnpm render beat-intro out/intro.mp4
pnpm web
```

The last command builds the composition and asset manifest in `dist/` for the Appbox site. To refresh that site's checked-in distribution and media, run `pnpm film` in Appbox's `product/site/`.

## Record or edit

Build the platform web packages in the Appbox checkout, then run `pnpm --dir host install --ignore-workspace --frozen-lockfile` here to link the desktop package. Run `pnpm host` to start recording. The host serves the scripted desktop on port 8360. Run `pnpm check:host` to verify the desktop opens in Chromium. With Chromium and FFmpeg installed, run:

```sh
pnpm record ask
node scripts/stills.mjs
node scripts/theme-stills.mjs
```

Generate a changed narration with `pnpm voice ask` or `pnpm voice ask:standalone`. Set `ELEVENLABS_API_KEY` in the environment for new audio. The existing takes can be used offline. For instrumental cues, inspect `pnpm music --dry` before generating them.
