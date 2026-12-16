# Family Secret Santa

A one-off family gift exchange where every person learns only whom they give to, through a personal link, and nobody (including the organizer) sees the full set of pairings.

## People

**Participant**:
A family member taking part in the exchange, identified by a Nickname and a first name (e.g. "Τάρανδος - Βασίλης").
_Avoid_: Player, user, member

**Nickname**:
The playful trait shown alongside a Participant's name, part of how they are displayed everywhere.
_Avoid_: Title, label, role

**Giver**:
The Participant who buys a gift, viewed from the side of a Pairing.
_Avoid_: Santa, sender

**Recipient**:
The Participant who receives a gift from a given Giver.
_Avoid_: Target, giftee, match

**Organizer**:
The Participant who runs the Draw and sends out Reveal Links, without learning any Pairing except her own.
_Avoid_: Admin, host

**Helper**:
A Participant who opens a child's Reveal Link with them and helps buy the child's gift, and therefore knows that child's Pairing.
_Avoid_: Guardian, proxy

## The exchange

**Draw**:
The single random assignment of every Giver to exactly one Recipient, respecting all Exclusions.
_Avoid_: Lottery, shuffle, κλήρωση (in code)

**Draw Code**:
A short code identifying one Draw, so Reveal Links from different Draws are never mixed.
_Avoid_: Draw ID, round, version

**Pairing**:
One Giver → Recipient assignment within a Draw.
_Avoid_: Match, assignment

**Exclusion**:
A forbidden Giver → Recipient Pairing, either because of a family relationship or because it repeats last year's exchange.
_Avoid_: Constraint, rule, blacklist

**Reveal Link**:
The personal link sent to one Giver that, when opened, shows only that Giver's Recipient.
_Avoid_: Invite, ticket, URL

**Reveal**:
The moment a Giver opens their Reveal Link and their Recipient is uncovered.
_Avoid_: Result, unveil
