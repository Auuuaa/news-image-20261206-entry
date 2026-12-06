# THE WORLD TODAY — Sunday 6 December 2026

[![news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/Auuuaa/news-image-20261206-entry/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/Auuuaa/news-image-20261206-entry/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A code-drawn newspaper front page summing up the world's news of **Sunday 6 December 2026** in one image.

**Lead story:** Nidal Hasan, the former Army major who killed 13 people at Fort Hood in 2009, is executed by a 14-soldier firing squad — the first US military execution since 1961, and its first by firing squad since the Second World War.

**Also today (11 stories in all):** Bitcoin crashes below $41,000, about half its value of a month ago, after the NSA's encryption warning; more than 600,000 Russian troops killed in Ukraine, Britain's spy chief says; a lorry fire in a Fujian expressway tunnel kills 26; eight killed in a militant attack on the Reko Diq mine in Pakistan; the Saudi-led coalition hits back at Houthi threats against Riyadh; Trump picks Mike Waltz as press secretary; King Charles sets out ten voluntary AI principles; Indonesia pitches a $194bn pipeline in Bali; Gukesh draws Game 8 of the World Chess Championship; Shanghai and Valencia host marathon Sunday; the Euro 2028 draw is held in Belfast.

## How it works

`main.ts` (Node 22, standard library only) draws the whole front page in code — masthead, Fort Hood flag illustration, Bitcoin chart, story grid and sport strip, rendered pixel by pixel with a built-in 5×7 bitmap font — and encodes it as a 1024×1024 PNG. It reads nothing from disk and writes only to `/output/entry.png`. No network, no photo, no AI-generated image.

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Referral

Referral code: `j8zsssgk`
