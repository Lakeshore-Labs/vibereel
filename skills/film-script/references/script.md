# Writing the script

[README](../../../README.md) · [Getting started](../../make-film/references/getting-started.md) · [Recording](../../film-footage/references/recording.md) · [Narration](../../film-finish/references/narration.md) · [Composing](../../film-build/references/composing.md) · [CLI](../../make-film/references/cli.md) · [Library](../../film-build/references/library.md)

The words of a product film are its narration (heard once, at the voice's speed, never re-read) and its on-screen copy (read in the second or two it holds). Write both in `script.md` before the storyboard. Most weak films are good motion around no story: a list of features, three cards in a row, a logo, a URL.

## 1. The one moment

- **What it is**, in one line: "You can now ..." for a launch, the one idea the viewer must understand for an explainer.
- **The one moment**: the action only this product does (product-demo's step 1). The film builds to it and pushes the camera in on it.
- **The one thing to remember**, in the viewer's words, not the brand's slogan. It becomes the end card's line.
- **One viewer doing one real task**, from the moment they need it to the result. One real piece of data (a query, a file, a prompt, a number) travels through it from the hook to the payoff.

## 2. Three storylines, then one

Write three storylines that are three different films, not three titles on one film. Each differs in its device (what the story is: a moment in someone's day, the result first, life before and after, one object across apps, a number that lands) and in how the camera carries it. Make one of them the bold one you would not have picked first. Each says, in a few lines:

- its name and device, and in two sentences what the viewer sees and feels;
- the first two seconds, exactly (the hook's three parts, §3);
- its beats in one line (`hook → … → end card`).

Pick the one a stranger would follow and remember, ahead of the most striking picture. Put your pick first with its reason in one clause, keep all three at the top of `script.md` so a later turn can switch, and show them to the user with the script. Build nothing for any of them before one is picked.

## 3. The hook

Seconds 0–3 decide whether the rest exists, and frame 0 is the thumbnail: never black, never a logo alone, never a typed prompt in an empty box. The first line is never "Introducing", "Meet" or the product's name; lead with the pain, the result or the feature already working on something the viewer recognises.

A hook is three parts written together, and they do not duplicate each other:

| Part | Job | Example (a data-lineage tool) |
|---|---|---|
| Screen | what happens in seconds 0–3; stops the eye | a dashboard number turns red |
| VO | the first spoken words; opens the question | "Someone just asked where this number came from." |
| Caption | anchors it for a muted viewer | `Q3 revenue: wrong` |

If the caption says what the VO says, or the VO describes what the screen shows, a part is wasted. Build it with `ad-creative`'s hook system (`.claude/skills/ad-creative/references/hook-system.md`): pick an opening move from its table and write all three columns.

**Seconds 3–15 continue the premise.** If the hook asks where the number came from, the next beat starts answering it; it does not cut to the logo and a feature list. Swap the hook and you rewrite these seconds too.

## 4. Beats

A common shape for a 30–45 s product film; the storyline and the film skill (launch, explainer, product demo) bend it:

| Beat | Share | Job |
|---|---|---|
| Hook | ~10% | the need, or the feature already working |
| Tension | ~15% | the old way failing on screen |
| Proof | ~45% | the real task in the real product, as 3–6 verbs (*paste, pick, run, ship*), one beat each; the one moment is the biggest of them |
| Claim | ~15% | the one thing, said once |
| End card | ~15% | one line and the call to action, held 2–3 s |

Each beat in `script.md` has a `Screen:`, a `VO:` and an `On screen:` line. Length follows the story; a length in the brief is a range, never padded.

## 5. Narration: written to be heard

- **Budget words to time.** A narrator speaks about 2.5–3 words a second. Leave the hook's first second, the one moment and the end card room to breathe: a 30 s film carries about 60–80 spoken words, a 45 s one about 90–120. Count them. Then `pnpm vibereel voice --draft` measures each line's real length (it prints `.vibereel/tts/<hash8>.mp3: 4.2s`); where a line runs longer than its picture, cut words, not pauses. macOS `say` paces differently from the paid voice: measure again after it.
- **One idea a sentence**, subject and verb first, under about 15 words. The listener cannot go back.
- **Say it the way a person would**: contractions, plain words, no parentheses, no slashes, no "i.e.". Spell out what a voice mangles, or add it to `voice.pronunciations` ([narration](../../film-finish/references/narration.md)).
- **No list of three nouns.** A listener keeps one; show the others.
- **Point of view: you, the product, you.** State the pain to the viewer, name the product for the fix, give the payoff back to the viewer ("now you'll know"). Don't open two sentences in a row with the same subject.
- **The VO says what the picture can't**: why, so what, what changed. It never narrates the click ("now I click Run").
- **Read every line aloud** before voicing it. A line you stumble on, the voice will too.

## 6. On-screen copy

- **At most 6 words a line**, one line on screen at a time, no trailing periods. Headlines stay on one line; break it yourself where the sense breaks.
- **Hold each line about 0.3 s a word plus 0.5 s**, and the last line at least 2 s. A 4-word line holds 1.7 s.
- **Never the VO verbatim.** The screen carries what a muted viewer needs and the voice doesn't say: the number, the name, the label, the result. Read the lines alone: a stranger gets the pitch. Watch the picture alone: it tells the same story.
- The product's own UI text is on-screen copy too. Don't caption what the UI already says.
- Straight quotes, no em dashes, no exclamation marks. Emphasis comes from size and weight, not one word in the accent colour.

## 7. Claims

Every claim, number, integration and customer name comes from the product's own README, docs, site or the user's words, quoted verbatim where you can. Never derive one the source didn't make ("40 min to 2 min" is not "20× faster"). Where the film needs a fact the source doesn't give, write `[NEED: what, and where it would come from]` in `script.md` and ask; never voice a line that still has one. An example number in the product's UI is marked as sample data, not a claim. Never "free" unless the user confirmed the plan.

## 8. End card

One line and one call to action, nothing else: the one thing to remember (§1), and the action named with what the viewer gets (`Run your first trace`, `npx create-acme`, the URL). The VO says the line or nothing; the screen holds the CTA 2–3 s. Land the brand's mark here, once.

---

Adapted from HeyGen's hyperframes (`skills/hyperframes/references/story.md`, Apache-2.0) and Noam Dorr's saas-product-demo-video (`references/script-development.md` and `references/writing-style.md`, MIT), with the hook's three parts and the on-ramp rule from Corey Haines's marketingskills (`ad-creative`, MIT). Licences, notices and what changed: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
