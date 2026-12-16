# No backend: each Reveal Link carries its own Recipient

The Draw runs once in the Organizer's browser on a local, unpublished page, and each Reveal Link carries its Giver's Recipient scrambled in the URL fragment, so the published site is a static page with no server, database or accounts. The Organizer is also a Participant, so this rests on an honor system: whoever holds a link can open it, and the scrambling (deliberately not "encryption" or hashing — with six possible names any keyless scheme is trivially reversible) only stops a Pairing being read off the address by eye.

## Considered Options

- **Open-once links (server-side)**: would reveal peeking, but a Participant who opens and forgets their link is locked out — rejected for a non-technical grandfather.
- **Self-draw from one shared link**: the Organizer never handles Pairings, but Participants can pick the wrong name and it needs a backend.

## Consequences

- Re-running the Draw does not revoke earlier links; the Draw Code is the only guard against sending links from two different Draws.
- Reopening a link always shows the same Recipient, which is intended.
