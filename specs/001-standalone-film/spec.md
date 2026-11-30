# A standalone Video Vibe film library

A team installs Video Vibe in its own repository, records its application, and authors a narrated film using React and Remotion. A project can also use recording or narration on its own. Appbox is the first production consumer. Its existing cuts and player define the compatibility checks for this extraction.

## What a project supplies

- A recording target, browser actions for each beat, and an optional saved browser session. The record command writes footage and timed events under the project's existing public directory.
- Narration text and voice settings when it needs new takes. The voice command produces audio, a word-timed transcript and the metadata that lets future runs reuse the take.
- Beat components, footage and other media, named cuts, and any brand or timing overrides. A beat can compose a shot, panel or headline with ordinary React components. The project can add its own Remotion compositions such as a site hero.

## What the package owns

Move the existing shot, phone shot, panel, headline and their timing helpers into a public `/parts` entry point. Move sequencing, transitions, captions, voice playback and music ducking out of Appbox's scene and root modules. Expose a configured Remotion video, its metadata calculation and composition registration from the same film definition. Studio, MP4 rendering and an embedded Player use that definition. Keep the existing low-level film, timeline and SnapCN imports available.

Use ordinary props and React context for visual settings. Use the same explicit timing settings for the pure metadata calculation and for rendering. Give an unstyled film usable defaults. Appbox supplies its palette, fonts, grid backdrop, frame rate and pace explicitly. Its Google Fonts setup, screenshot-specific client card, branded diagrams, footage, seven cut lists and site hero belong to the Appbox project. A system-font film can render offline.

Use the existing package binaries from project scripts. The recorder reads an explicit target from the environment or the project's own recording settings, with the environment taking precedence. It fails before launching Chromium when neither supplies a target. Appbox's local host command and recorder share its project-level origin. Ship JavaScript and type declarations for the public imports, with React and Remotion resolved from the consuming application so the renderer and the components use the same instances.

Copy the working implementation into the package and migrate Appbox to its public imports in the same change. Keep the Appbox player entry point, cut IDs, public media paths and distribution format. No existing footage or voice takes need regeneration. Duplicating the runtime in another project would create two implementations to migrate. Promoting the entire Appbox parts directory would make its screenshot dimensions and brand conventions part of the library API.

## Acceptance

1. Pack the library and install it into a temporary project outside the workspace. Import the public film and timeline helpers in Node. Type-check and bundle the project's Remotion component using only documented package imports.
2. Use the installed recording command against a local page on a dynamically assigned port. Click a button, record a named mark, and verify click coordinates, the mark and decodable footage. Verify that omitting the target fails before connecting.
3. Render that project's short cut at a frame rate different from Appbox's, with a shot, headline, its own theme and a local voice fixture. Check frame count, a visible project-specific frame and the audio stream. The test uses no Appbox files, workspace-relative imports, network fonts or paid services.
4. Compare Appbox's seven cut IDs, durations, asset manifest and representative frames against the current revision. Build the site player and check both an audience cut and the separate hero.

The existing vendored SnapCN components keep their public entry points. DataFabric authoring can follow once the external-consumer check passes.
