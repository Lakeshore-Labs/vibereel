# Framing a product beat

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Composing](../../film-build/references/composing.md) · [Framing](framing.md)

A product beat shows one thing changing in the product. A full-screen recording played as it was captured rarely does that: at 1080p the UI's text is small, most of the frame is chrome and empty space, and the viewer cannot tell where to look. Frame every product beat so that:

- **The subject is large and readable at 1080p.** The region that changes (a panel, a list, a dialog, a line of output) fills most of the frame, and its text reads at a glance.
- **It is framed, not just played.** Push the camera onto the region that changes (`Bleed` or `Live` with `camera`), or float it off the page with `Lift`, with the rest of the app behind it, dimmed or blurred. `Marker` points at the line that matters.
- **One moment gets the push.** snapcn's product-demo rule: name the one moment of the beat only this product does (the answer's tool calls and the files they changed, the row that ticks), establish the whole UI, then push in on that moment and hold it while the line says it. A `Live` beat does it with a camera move whose `target` is that element; a `Bleed` beat with a move on its region (or `camera="auto"` on the recorded clicks). Pull back after it lands if the beat goes on.
- **No frame is mostly empty.** A blank page, a half-loaded list or a wide shot of a sparse layout is cropped (`page`), pushed in on, or cut (`clips`).
- **Titles only open and close.** A `Title` or `Headline` opens the film and closes it (and, at most, opens a section). Inside a product beat, the product carries the beat; a short caption or callout chip can name what it shows.

## A worked example

Stills from the databox launch film, made with vibereel.

**Push onto the region that changes.** The beat opened on the whole file browser, then the camera pushed in on the photo grid it is about. The grid fills the frame; the rest of the app is out of focus.

![Camera push onto a grid of photo thumbnails, the app around it blurred](framing-push.jpg)

**Lift the part that matters.** The upload panel floats on a card over the blurred app, with the number it is about beside it.

![An upload panel lifted off a blurred file browser, beside a large 100% figure](framing-lift.jpg)

**Mark the line, name it once.** The preview pane is lifted and its notice outlined, with two short callouts saying what it means.

![A file preview lifted from the app with its notice outlined, and two callout chips](framing-marker.jpg)

**End on evidence.** The result is on screen, large: the file the script wrote, opened in the product beside the terminal that wrote it.

![A file list and an opened chart beside a terminal, with a caption](framing-evidence.jpg)

## Check it

In review, compare each sheet against these stills: is the subject large, is it framed, is any frame mostly empty, does the beat push in on its moment, is a title standing in for the product? A product beat that stays wide on a small UI in a mostly empty frame needs its push. Then read the visible text in every frame, footage and stills alike, for real names, emails, paths and hostnames, and redact or re-record what should not be there.
