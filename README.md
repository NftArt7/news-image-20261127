[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/NftArt7/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/NftArt7/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

# news-image-20261127 — "The World in One Day: Friday 27 November 2026"

Built for the [news-image-20261127 bounty on make.fun](https://make.fun/bounty/news-image-20261127).

A Node 22 program (standard library only) that draws a 1024x1024 newspaper
front page summing up Friday 27 November 2026 and writes it to
`$MAKEFUN_OUTPUT_DIR/entry.png`. No network, no randomness, no time
dependence — two runs produce byte-identical output.

## The five stories (all happened or first reported on 27 Nov 2026)

1. **EU summit ends with no deal** — after 12+ hours in Brussels, no
   agreement on the 2028–2034 budget or the €45bn Ukraine loan; 24 states
   backed the loan, leaders return in December.
2. **Chinese stocks historic rally** — Shanghai +3.73% (back above 3,600),
   ChiNext +11.61% (largest one-day gain since 8 Oct 2024), ~¥4.1tn added
   after the State Council's "national team" pledge.
3. **New Zealand final election results** — ruling coalition 65/130, one seat
   short of a majority; the Opportunity Party (7 seats) holds the balance.
4. **155 drones overnight, one laser kill** — Russia fires 155 drones at
   Ukraine; 110 downed by 08:00, and Ukraine's laser downs a jet-powered
   drone for the first time.
5. **Karachi collapse toll rises to 7** — rescuers pull more bodies from the
   rubble; more are feared trapped after the six-storey building fell on Wednesday.

Ticker: Brent $97.71, first weekly gain in four weeks; gold near $3,565.

Three candidates were live-checked and deliberately excluded because they
were first reported on 25–26 Nov, not 27 Nov: the Dark Eagle battery
(announced 25 Nov), the UK reservist letters (first reported 26 Nov), and
the $622m F-16 deal (announced 25 Nov).

## How it works

`main.ts` draws into a raw RGB buffer with hand-written helpers (filled
rects, Bresenham lines, circles, scanline polygons, a 5x7 bitmap font) and
encodes a deterministic PNG (fixed filter 0, zlib level 9, no timestamps).
Layout: masthead, a full-width EU lead panel, four story panels with flat
pictograms (EU star ring, rising chart, drone + laser, 130-seat chart,
collapsed building), and a ticker strip.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see LICENSE.

## Referral

Try make.fun yourself: https://make.fun/r/7q6eysa2
