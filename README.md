# 🎅 Family Secret Santa

A tiny, free Secret Santa: each person gets a personal link that reveals only whom they give a gift to (in Greek, with snow, a gift to burst open and a mini game). Nobody, including the Organizer, sees the full set of Pairings. See [GLOSSARY.md](GLOSSARY.md) for terms and [docs/adr/0001](docs/adr/0001-no-backend-recipient-in-link.md) for why there is no backend.

## Layout

- `site/`: the published Reveal page and game (GitHub Pages deploys only this folder).
- `organizer/draw.html`: the Draw page, opened locally by the Organizer. Never deployed.
- `organizer/family.js`: the real Participants and Exclusions. **Gitignored**, so it stays on the Organizer's laptop. Copy `family.example.js` to create it.
- `tests/run.mjs`: `node tests/run.mjs`. Checks Exclusions and links, and never prints a Pairing.

## Running the Draw

1. Open `organizer/draw.html` in a browser (double-click it).
2. Press **Κάνε την κλήρωση** once.
3. Send each row's link with **Μοιράσου** or **Αντιγραφή**. Open only your own.

Pressing **Νέα κλήρωση** invalidates every link from the previous Draw: re-send them all.
