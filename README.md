# Video Vibe

Video Vibe makes product films from reusable scenes. A project supplies its browser actions, scene compositions, brand, narration, and audience cuts. Shared code records the browser with Playwright, generates narration and word timings, and assembles the cuts for Remotion Studio, MP4 export, or an embedded player.

[Appbox](projects/appbox/README.md) is the first project. Its existing film includes seven audience cuts, individual scenes, and the hero loop. The media from the shipped site is included so you can render it from a fresh clone.

## Start

Use Node 22.18 or newer and pnpm 10. From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm --dir projects/appbox studio
pnpm --dir projects/appbox render beat-intro out/intro.mp4
```

Remotion uses Chromium and downloads the configured Google Fonts when rendering. The Appbox desktop checkout is only needed to capture new footage from its recording host.

## Project layout

- `projects/appbox/` contains the original film, browser recording host, raw narration text, brand, recordings, and ordered lists of scenes for each audience.
- `scripts/record.mjs` reads a project's `beats/<id>/record.mjs`. Its default export receives Playwright's page, the target origin, and helpers for timed events. It writes footage and events under `public/<id>/`. Set `HOST_ORIGIN` for a running app, `PLAYWRIGHT_STORAGE_STATE` for a saved browser session, or `CHROME_CHANNEL=chrome` to use installed Chrome.
- `scripts/voice.mjs` reads `beats/<id>/vo.txt` or `vo.<variant>.txt` and the project's voice settings in `brand.json`. It stores each MP3, transcript, and generation metadata beside the footage. Capturing video or rendering a film does not call the voice service.
- `src/film.ts` resolves named beats and their narration for each audience cut. `src/timeline.ts` times each phrase against the composition. `src/components/` holds the shared visual components.

Both production commands take a project directory. For example, `pnpm record projects/appbox ask` records a single scene and `pnpm voice projects/appbox ask:standalone` generates its alternate line. Recording uses FFmpeg. New voice generation uses the project's ElevenLabs voice and the API key supplied through the environment.

## Inputs and outputs

| Operation | Project supplies | Video Vibe produces |
| --- | --- | --- |
| Record a scene | Target URL, Playwright actions, optional saved session | `public/<id>/footage.mp4` and `events.json` with times and click positions |
| Narrate a scene | Text, voice settings, and an API key for new takes | MP3, word-timed transcript, and cache metadata per scene and line variant |
| Assemble a cut | Named scenes with React visuals and phrase cues, ordered scene IDs, frame rate and timing settings | Resolved footage events, narration, music and duration for a Remotion composition |
| Deliver the film | A project composition and its assets | An MP4 via Remotion, or a project-specific module and media for a web player |

A project can live in this workspace or supply its path to the recording and voice commands. Workspace projects import `beat` and `createFilm` from `@lakeshore-labs/video-vibe/film`, and `createTimeline` from `@lakeshore-labs/video-vibe/timeline`. A beat names its footage sources and returns its visual parts. An audience cut is an ordered list of beat IDs with an optional narration variant, such as `ask:standalone`. The Appbox project shows the full integration in [its composition](projects/appbox/src/Root.tsx).

The application owns login, demo data, and the screens being filmed. The film project owns what the viewer sees and hears, including branding, camera choices, and which scenes belong in each cut. The website owns playback controls and deployment. A site that consumes the Appbox distribution needs its runtime dependencies and web media. It can build and play the film without the recording host or voice credentials.
