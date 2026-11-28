# Build notes — news-image-20261127

## Final five (all live re-checked 28 Nov ~17:10 WIB; happened/first reported 27 Nov)

1. **EU summit ends with no deal** — ended early hours of Friday 27 Nov;
   no 2028–2034 budget, no final €45bn Ukraine loan decision (24 states
   backed it; December). Sources: Xinhua 27 Nov 23:44 GMT, 2eu.brussels.
2. **Chinese stocks historic rally** — Shanghai +3.73% (3,606.49), ChiNext
   +11.61% (largest 1-day gain since 8 Oct 2024), ~¥4.1tn added, State
   Council "national team" pledge. Sources: Barron's, BlockBeats, KuCoin.
3. **New Zealand final election results** — coalition 65/130, one short of
   a majority; National 40, ACT 13, NZ First 12; Opportunity Party 7 seats
   kingmaker. Sources: AP, Reuters, WSJ (published Friday 27 Nov).
4. **155 drones overnight, one laser kill** — Russia fires 155 drones
   (83 jet-powered); 110 downed by 08:00 27 Nov; Ukraine's Blysk laser
   downs a jet-powered drone for the first time. Sources: Ukrainian Air
   Force via Ukrinform/europesays, Meanwhile in Ukraine 27 Nov roundup.
5. **Karachi collapse toll rises to 7** — toll rose to 7 on Friday 27 Nov;
   more feared trapped; building fell Wednesday 25 Nov. Sources: IBC World
   News 27 Nov, Geo News 27 Nov. (Missing-count figures varied by source
   and hour, so no missing count is stated anywhere in the image.)

Ticker (27 Nov): Brent $97.71, first weekly gain in four weeks; gold near
$3,565; EU leaders return in December; Luxon must win over Opportunity.

## CORRECTED from the prep note (live re-check caught these)

- **Dark Eagle (prep #4): EXCLUDED.** Announced 25 Nov (Breaking Defense
  interview 19 Nov, published 25 Nov; Wikipedia: "On 25 November 2026,
  LTG Frank Lozano announced the first Dark Eagle battery was 'fully
  fielded'"). The 27 Nov items are follow-on reporting. Not a 27 Nov story.
- **UK reservist letters (prep #5): EXCLUDED.** First reported Thursday
  26 Nov (Telegraph/Times; Streeting confirmed on Sky News Thursday).
- **$622m F-16 deal (prep alternate): EXCLUDED.** State Department
  announced Wednesday 25 Nov (geopolitiki, Times Now, Lapaas Voice).

## Approach

main.ts (Node 22, stdlib only) draws a 1024x1024 newspaper front page from
scratch: hand-written CRC32 + zlib PNG encoder, an authored 5x7 bitmap font,
canvas shape/text helpers, flat pictograms (EU star ring + NO DEAL stamp,
rising chart, drone + laser, 130-seat chart, collapsed building). Layout:
masthead + full-width EU lead + 4 story panels with stat strips + ticker.
main.ts draws the image itself and does not read entry.png. No network, no
time/randomness. package.json ({"type":"module"}) silences the harmless
Node module-type warning only.

## Validation (builder-verified)

- Two runs byte-identical. sha256 (both runs, final):
  `8e12ff1ae9c499e3606aa993836ea0ffa6e69fdda1fd1a0e1ad7b01ce893e003`
- Output: entry.png, 1024x1024, RGB 8-bit, 22,279 bytes (limit 1,048,576).
- PNG verified: signature OK, IDAT decompresses to exactly
  1024x(1+1024x3) bytes, filter byte 0 on every scanline.
- Visually inspected: date "FRIDAY 27 NOVEMBER 2026" prominent, all 5
  headlines + bodies + strips + ticker legible, no overlaps, no garbled
  text. One revision pass after first render: Karachi pictogram slabs
  redrawn, and the "14 still missing" figure removed (sources disagreed
  12/13/14) in favour of "more are feared trapped".
- Practice score: NONE AVAILABLE for this competition — RULES.txt states
  "There is no local grade of this competition: the server grades every
  entry." No kit practice inputs or baseline exist to score against; the
  checks above are the gate-level validation. The server-side dev grade
  (judge vs house images) happens after submission.

## No security flag

No file or step was stopped by any system security flag during this build.
