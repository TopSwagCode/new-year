# One Million Fireworks

Spend your first city token on London, Copenhagen, Paris, Rio de Janeiro, Rome, Shanghai, Tokyo or Dubai. Earn another token every **250,000 launches across the whole tour**, including automated and offline launches. Each city costs one token to unlock permanently.

## Play

On phones, tap **Upgrade bench** to fill the screen with the upgrade list, leaving a narrow margin. In landscape, cards sit side by side when there is room. Tap **Back to show** in the pinned heading to return to launching. On larger screens the bench stays a narrow sidebar below **Highscores** and **Settings**. Discovered upgrades are grouped by category; select **Affordable only** to see purchases you can make now. See [ten future feature ideas](./FEATURE-IDEAS.md) for possible additions.

Portrait play is supported. A phone icon suggests rotating for a wider view and stays still if reduced motion is enabled. Short landscape screens use a compact HUD and keep the upgrade bench closed by default to leave the sky clear.

In the phone city picker, scroll the city cards if needed; the travel controls stay beneath the list.

Requires Node.js 22.18+ and npm. Run `npm ci` and `npm run dev`, then open the printed URL. `npm run build` produces a static site in `dist/`.

For GitHub Pages, run `npm run build:pages` and commit the generated `docs/` directory along with the source. Set the Pages publishing source to **Deploy from a branch → master → /docs**.

The picker shows your token balance and each unlocked city's progress. Use **Settings → Change city** to travel mid-show. Returning is free and restores that city's counters, money, upgrades and cooldown. Each inactive city's launchers can run for up to five minutes per absence; reopening the picker does not reset the cap. Older saves automatically keep the current show and recorded completions.

The language defaults to the country in the browser locale (not GPS or IP). If the locale has no region, its language is used if supported; unsupported regions default to English. Select the flag and language name on the world tour screen or under **Settings**. Each language tile shows its native name; the check mark indicates your choice. Changing language leaves the city and progress alone. The choice persists in this browser; **Automatic** shows and restores the browser-detected language.

Click or tap the sky to aim. Keyboard players can focus the scene and press Space or Enter. The launch counter advances at liftoff; money arrives after the flight. The floating upgrade bench reveals a card only when its launch requirement is met **and** you can afford the first level. Discoveries stay on the bench after you spend money or reload. Cards show their type, effect, level and price in one list. Each visual level adds one unit of income per manual rocket, except Golden Fireworks, which doubles all rocket income instead. On small screens, tap **Upgrade bench** to expand it. Rapid Fire lets you hold down the pointer.

Fully upgraded cards leave the bench automatically; their effects stay active. At 500 launches in a city, its national flag becomes your first signature shell. Three local silhouettes follow at 5,000, 25,000 and 100,000, then the local New Year greeting at 250,000. Paris draws the Eiffel Tower, a baguette and the Arc de Triomphe; Tokyo draws a samurai helmet, an original anime heroine and a torii gate. Specials preview on unlock and can be fired from the signature selector (20-second shared cooldown).

The bench's **Launch style** selector opens at 50 launches. Leave it on Automatic for variety or select a discovered style for manual and automated displays. Salvo fires a fan at once, Zipper sweeps it in sequence, Relay bursts and launches a successor from each burst, and Glitter leaves a sparkling afterglow. Palm, Waterfall and Chrysanthemum add sweeping fronds, descending curtains and layered petals. These are visual effects, not extra paid launches. At one million launches, press **Start Grand Finale** when ready.

Progress saves in this browser every ten seconds, on purchases and milestones, and when leaving the page. Automated launchers earn up to five minutes of offline production per absence. In **Settings → Soundtrack**, each track shows its city and country. Pick a track to loop it, or choose **Random (shuffle)** to play all available songs in random order before reshuffling. **Now playing** identifies the current song. When travelling, you can keep your current music uninterrupted, switch to the destination's song, or start shuffle. A reload during the finale returns to the finale-ready state.

## Verification

**Highscores** opens your local tour records, ranked by fastest city completion. **Settings** is for travel, language, soundtrack and audio controls.

When shuffle is active, the soundtrack dropdown in **Change city** defaults to shuffle. Confirm the destination to continue the same song and shuffle queue, or explicitly select the destination’s music for this trip.

- `npm test`: economy rules, balance simulation, campaign transitions and save validation.
- `npx playwright install chromium` then `npm run test:browser`: real-browser smoke test of play, reload, both complete finales, city travel, replay and the mobile upgrade bench. Alternatively, use an installed Google Chrome with `CHROME_CHANNEL=chrome npm run test:browser`.
- `npm run build`: strict TypeScript and production bundling.

The million-launch finale runs for about 50 seconds. Pairs of shells climb toward midnight, the city shows off all five of its signatures, and golden waterfalls frame the million in the sky before victory.

Two countdowns show the time until New Year at home (your device’s time zone) and in the selected city. Each celebrates its own midnight. Hide both under **Settings → Display** without affecting the finale.

Tune costs in `src/economy.ts`, city-specific cues in `src/cities.ts`, shared finale choreography in `src/finale.ts`, and ordinary shell unlocks in `src/patterns.ts`. Production is accounted for independently of the number of rockets drawn; even endgame batteries use a bounded canvas display.

## Add another destination

1. Place the full skyline at `src/assets/cities/<id>.png`, and optionally add `src/assets/cities/<id>.mp3` and a small JPEG at `src/assets/cities/previews/<id>.jpg`. The picker uses thumbnails; only London’s full skyline loads initially. Other skylines and tracks load on entry or explicit track selection, falling back to London when missing.
2. Add an entry in `src/cities.ts`, following the `destination(...)` examples. Supply a stable ID matching the filename, city name, ISO country and currency codes, site label, color, and local New Year greeting. The picker, saves, records and encore menu use this registry automatically.
3. Add the city-name translations to `src/locales/interface.ts`. Country names and currency formatting come from `Intl`. To introduce a new interface language, add its locale and native name to `languages` in `src/i18n.ts` and a matching translation column in each catalog under `src/locales/`.
Ordinary shells can burst in one color or a coordinated pair. Each level of Rainbow Powder gives eligible displays a 5% chance of a rainbow, up to 15%. A battery shares one palette across its volley, and relay rockets keep theirs through every hop.
