# tools/

Small Python scripts (standard library only, Python 3.9+) that build parts
of the site from the data that's already in it. Nothing here runs on the
live site; they write plain HTML files that get committed like everything
else. Run them from the repo root.

## Where the data comes from

| What | Where it lives |
|---|---|
| The shelf (every game, system, condition) | the `RAW` block in `index.html` |
| Beaten / no ending | `BEATEN` and `NO_ENDING` in `index.html` (the tick boxes save here) |
| 100% (every achievement) | `COMPLETED` in `index.html`, same format as `BEATEN`, edited by hand (Save leaves it alone) |
| Digital games beaten / 100% | `tools/data/digital_games.json` (title, platform, box art path + source, wiki link) |
| Genre, release dates, ASMR videos | `GENRES`, `RELEASED`, `VIDEOS` in `index.html` |
| Review scores | `R` in `reviews.html` |
| Rankings lists (legacy compact data) | `tools/data/lists.json` (`lists.html` redirects to `rankings.html`) |
| RC's X posts | `tools/data/x_posts.json` (id, created_at, text, reply_to) |
| Rankings and overrated posts (word for word) | `tools/data/rankings.json` |

`tools/sitedata.py` reads all of these the same way the pages' own
JavaScript does (same slug code, same `nkey()`), so a generated page and
the shelf always agree on a game's photo filename.

## Settings: `tools/site_config.py`

* `IMAGE_EXT` / `IMAGE_FALLBACK_EXT`: photo file types, tried in that
  order (`.webp` first, then `.jpg`, then a stand-in cover in
  `images/placeholders/`). The first file that exists on disk is used, so
  re-run the builders after the photo files change.
* `SITE_URL`: used for share-card (`og:`) links and the sitemap.

## `build_game_pages.py`: one page per game

```
python3 tools/build_game_pages.py
```

Writes `game/<slug>.html` for every game on the shelf (`<slug>` is the same
name the photo uses, e.g. `game/contra-nes.html`), `games/index.html` (every
game, A to Z), and rewrites the console and A-to-Z section of `sitemap.xml`
(between the `game pages` comments; the rest of the sitemap is left alone).
Pages for games that left the shelf are deleted.

A `/game/<slug>.html` page is indexable when RC's take, review, or ranking-reason
text is at least 75 words. Those pages get `<meta name="robots" content="index, follow">`
and are listed in `sitemap.xml`. Thinner stub pages stay
`<meta name="robots" content="noindex, follow">` and stay out of the sitemap.
The block between the `game pages` comments lists the console pages, `/games/`,
and the indexable game pages. Redirect stubs are not listed. `sitemap.xml`'s `<urlset>` declares `xmlns:image` and
`xmlns:video` (`http://www.google.com/schemas/sitemap-image/1.1` and
`http://www.google.com/schemas/sitemap-video/1.1`) because review pages use
image entries. The generated console and A-to-Z entries do not include
`changefreq` or `priority`. HTML under a `*-test` folder or `preview/` is
marked `<meta name="robots" content="noindex">` and is left out of the sitemap.

Matched videos and verbatim takes come from `tools/data/seo_games.csv` and
`tools/data/takes_all_sourced.json` (not published; `tools/` is left out of
the Pages artifact). A video is embedded only when `match_confidence` is
`high` and `fuzzy_flag` is empty. A take is quoted only when
`take_is_verbatim` is `yes` and `hold_note` is empty. Ranking-thread blurbs
in the takes file are his published words and are quoted too. Nothing on a
page is a written or paraphrased opinion.

Each page has:

* title, system, condition, beaten status, genre, release date
* the photo (also used as the X / Facebook share picture; the site's
  `og-image.png` when there's no photo)
* the review score and a link to it, if reviewed
* every list on `lists.html` it's ranked on
* "In my rankings": every ranking on `rankings.html` that links to the game
  (list title, its place, a link to that list's section and to the post on
  X), plus its spots on `overrated.html` and its review, if any. Same shelf
  match as `build_rankings.py` (`game_rankings()`) and `build_overrated.py`
  (`game_overrated()`). Only shown when the game is in at least one ranking
  or on the Overrated page.
* a matched YouTube video. The page shows the thumbnail and loads the
  youtube-nocookie.com iframe on click, so YouTube's player is not
  downloaded with the page. A plain "Watch on YouTube" link sits under it.
  Long videos are 16:9 and start at `youtube_start_sec` when the match is
  a chapter. Shorts stay 9:16. Fuzzy matches are not embedded
* "What I think": his verbatim take, in his words, with the source and the
  date, plus any other ranking-thread blurb. Paraphrases and hold-note
  games are left out
* on a page with a verbatim take or a matched video (not a hold-note page):
  the `<title>`, the H1 and the share title read
  "Title (System) Review: Played on Original Hardware | The Nostalgia Pro"
  (the H1 leaves off the site name). The meta description is the first
  sentence or two of his take when he wrote one, and the factual copy line
  when the page only has a video. Review JSON-LD uses that take as
  `reviewBody`. A `reviewRating` is included only when his own score is in
  the data
* "More <console> games in the collection" on those review pages: 4 to 6
  other games on the same system (fewer only when the system has fewer),
  then the console page. Every other game page keeps "More <console> games
  from my shelf" (previous, next, up to eight related, and the console page)
* RC's X posts about it, quoted in full with the date and a link (not on a
  hold-note game)

**When to re-run:** after changing the shelf, ticking games beaten on the
site (the Save button only updates `index.html`), adding a review or list,
or adding posts to `tools/data/x_posts.json`. It's safe to run any time
and gives the same output for the same input.

### Which X posts count as "about" a game

`tools/postmatch.py` only looks at a post's subject lines, never a passing
mention: the first line (so "10. Final Fight" thread entries count), the
2nd/3rd line when it's written `Title (System)` or `A vs. B` (review,
Overrated, random game and matchup headers), and `Best:` / `Worst:` lines.
The title has to match a shelf title exactly (ignoring "The", punctuation
and `[edition]` tags) or one of the short names in `ALIASES`. Posts about
movies, music or TV and tier-list replies are skipped. If a post that
should show up doesn't, add its short name to `ALIASES`.

## `build_anniversaries.py`: the games on anniversaries.html

```
python3 tools/build_anniversaries.py
```

Rewrites the games part of `EVENTS` in `anniversaries.html` from the shelf:
one row per game per system (a Limited Edition or second copy shares the
plain copy's row), using the shelf title so the photo filename matches, and
the date from `RELEASED` (or a verified fill in
`tools/data/released_fills.json`). Year-only dates are left out. The
hardware rows at the top of `EVENTS` are hand-kept and left alone (North
American launches; Famicom and Game & Watch are Japanese).
`build_game_pages.py` runs it at the end, so the page only ever lists what's
on the shelf. Release dates are North American; fix a wrong one in
`RELEASED` in `index.html` and re-run `build_game_pages.py`.

## `build_reviews.py`: Honest and Unpopular Reviews

```
python3 tools/build_reviews.py && python3 tools/build_game_pages.py
```

Builds `reviews.html` from `tools/data/reviews.json`: every numbered review
as a card with the title, score, date (America/Phoenix) and a short 1–2
sentence excerpt, linking to its own page at `/reviews/no-N-slug.html`.
The full post text, photo, "Read on X" link and game-page links live on
that review page, not on the index. Newest first, with sorting by
number, rating or title, a console filter, and a title search. It also
rewrites `REVIEWED` in `index.html`, `REVIEWS` in `lists.html`, and the
review-page block in `sitemap.xml`. Game pages read the same JSON, so
re-run `build_game_pages.py` after it.

`sync_substack_reviews.py` fetches new "Honest and Unpopular Reviews No. N"
posts from the Substack RSS feed (the archive API only if the feed cannot
be read), appends them, and runs this builder. It writes nothing if a
numbered post cannot be parsed. A review number already in
`tools/data/reviews.json` is skipped, so a hand-added review is not
duplicated. If Substack blocks the request or returns a non-200, the
script logs an error and exits non-zero without changing files. The
scheduled workflow is `.github/workflows/substack-reviews.yml`.

## `build_digital.py`: digital games I've beaten

```
python3 tools/build_digital.py
```

Writes `digital.html` from `tools/data/digital_games.json`: a "100% complete"
group and a "Beaten" group, each game with the Xbox it was played on. Only
digital copies go here; a boxed game gets ticked on the shelf (and added to
`COMPLETED` for 100%), and the script warns if a game in the file is on the
shelf for the same Xbox. Each game shows its box art (`image`, a 300px
`.webp` in `images/digital/`, metadata stripped; `image_source` records the
page it came from) and its title links to `wiki` (Wikipedia, else
PCGamingWiki) in a new tab; games with no art get a plain stand-in tile.
Nothing is fetched by the script. Adds `digital.html` to `sitemap.xml` if
it's missing.

## `build_rankings.py`: the Rankings page

```
python3 tools/build_rankings.py
```

Writes `rankings.html` from `tools/data/rankings.json`: every ranking from
X as its own section, grouped by console, by series and topic, consoles,
by year (including the Best and Worst Games I Own series, 1985 to 2000),
tier lists and head-to-heads, with a jump list at the top. Names, order
and reasons are word for word. Each list links to its post, and each
thread entry to its own reply; the rest of an entry's post and a thread's
opening and closing posts fold away under it. The SNES top 10 shows the
May 2026 list with the January 2026 one folded under it. The SNES, PS1 and
N64 tier lists were only ever a picture, so the picture from the post is
shown (`images/rankings/`, .webp, no metadata); the NES one was typed out
in the replies and is shown as text. Only head-to-heads where the post
names the winner are in (plus the two-carts post, where the photo makes it
clear). A game links to its game page when it's on the shelf (strict
match, see the top of the script and `ALIASES` there), a console to its
console page. Adds `rankings.html` to `sitemap.xml` once. Nothing is
fetched.

## `build_best.py`: best games by console

```
python3 tools/build_best.py
```

Writes `/best/` and one indexable page per console that has a published
ranking of at least five games (`/best/ps1-games.html` and the rest). The
order is that ranking. N64 is the top 10 followed by 20 through 11. A score
is added only when Honest and Unpopular Reviews scores that same copy. The
line under a game is the ranking's reason, word for word, or the first line
of the review when the ranking has no reason. Consoles without that ranking
are skipped. The pages go in `sitemap.xml` and are linked from
`rankings.html`, the matching console page, and the menu. `build_rankings.py`
and `build_console_pages.py` emit the same links; re-run this after either
of those if a rebuild drops them. It does not change game pages.

## `build_overrated.py`: the Overrated page

```
python3 tools/build_overrated.py
```

Rewrites `overrated.html`: the Top 5 most overrated thread (from
`tools/data/rankings.json`), then every post from `tools/data/x_posts.json`
whose first line starts "Overrated Game of the Day", newest first, with the
date, the post text as written, a link to the post on X, and the shelf
photo and game page when the game is on the shelf (the Zelda one is marked
as the "Just kidding" fake-out it is), then the reviews where a game gets
called overrated (linked to `reviews.html`), then other posts. Re-run after
new posts are added to the data files. It also adds `overrated.html` to
`sitemap.xml` once.

## `build_console_pages.py`: a page per console

```
python3 tools/build_console_pages.py
python3 tools/build_game_pages.py     # refreshes sitemap.xml with the console pages
```

Writes `console/<id>.html` for every console with at least one game (linked
from each card on `consoles.html`, and from the home page). Each page has:

* RC's own "the library goes deeper" thread for that console, when there
  is one (Genesis, SNES, N64 so far): opening post, the ten games in his
  order with his text, closing post, all as posted and linked to X.
* The shelf, A to Z:
  - on a console with RC's thread, **Also on the shelf** is every game
    owned minus the "usual few" his thread names ("No Sonic. No Streets
    of Rage. No Mortal Kombat."), exactly those (plus sequels starting
    with the name), and minus the ten games already shown in the thread;
    the page lists what was left out;
  - on every other console, every game owned, A to Z, nothing left out.

## `import_x_rankings.py`: rankings from X onto `lists.html`

```
python3 tools/import_x_rankings.py new_posts.json      # add any new ranking posts
python3 tools/import_x_rankings.py --dry-run new.json  # show what would change, change nothing
python3 tools/build_game_pages.py                      # so game pages show the new list spots
```

`new_posts.json` is a list of RC's posts as `{"id", "created_at", "text"}`
(X API v2 shape is fine: `note_tweet.text` and `referenced_tweets` are
understood), plus `"reply_to"` for replies in his own threads. The posts
are merged into `tools/data/x_posts.json` (also used by the game pages), so
a thread posted across two runs still comes together.

New lists go into `lists.html` just above the
`imported from X by tools/import_x_rankings.py` line, with the post's date
and a "View on X" link. Names and order are kept exactly as posted.

It's safe to run every day. `tools/data/x_rankings_imported.json` holds:

* `imported`: post id -> title of every list it added
* `on_page`: post ids whose list was already on `lists.html` (skipped)
* `rejected`: post ids never to import (add one here after deleting a
  wrong list from `lists.html`, or it comes back on the next run)
* `titles`: post id -> a title to use instead of the one read off the post

The exact detection rules and the known ways it can get one wrong are at
the top of the script.

## `build_on_this_day.py`: the "On this day" pop-culture data

```
python3 tools/build_on_this_day.py            # uses tools/.otd-cache where it can
python3 tools/build_on_this_day.py --refresh  # downloads everything again
```

Writes `data/on-this-day/01.json` to `12.json` (one file per month, every
day of the year including Feb 29) for `onthisday.html` and the home-page
teaser. Pop culture only, 1980 on: films (US release), TV premieres and
channel launches, albums and singles, video games and consoles (North
American dates unless the line says otherwise), toys and card games, sports
moments and tech launches. Release dates come from Wikidata and are kept
only when the same date is in the lead or infobox of the English Wikipedia
article; a few lines come from Wikipedia's own *On this day* feed. Every
line links its Wikipedia article.

It's a family-friendly page, so the script drops anything negative or
political: a word blocklist, Wikidata genres (horror, war, crime thriller...)
and main subjects (serial killers, drugs, war, politics...), adult TV
networks, and a hand-picked list from a read-through (`MANUAL_EXCLUDE_NAMES`,
grouped by reason, so anything can be put back by deleting its name).
`tools/.otd-cache/chosen.tsv` lists every line chosen and
`tools/.otd-cache/dropped.tsv` every candidate dropped and why. The cache is
big (a few GB of raw downloads) and git-ignored.

## `build_otd_shelf.py`: "From my shelf" on the On this day page

```
python3 tools/build_otd_shelf.py
```

Writes `data/on-this-day/shelf.json`: for each day, the games on the shelf
released that day (from `RELEASED` in `index.html`; month-only dates are
skipped) and the consoles from `EVENTS` in `anniversaries.html`, each with
its game or console page and photo. Offline and quick, and
`build_game_pages.py` runs it at the end, so it keeps up with the shelf.

## `build_daily.py`: shelf data for Shelf vs. Mine and the other shelf games

```
python3 tools/build_daily.py
```

Writes `data/shelf-games.json`, which `match.html`, `first.html`,
`spines.html` and `tonight.html` load: every game on the shelf (title,
system, condition, photo, release year, beaten, genre, whether it has a game
page), straight from the `RAW` block in `index.html` via `sitedata.py`.

**When to re-run:** after changing the shelf or adding photos (same time as
`build_game_pages.py`).

`shelf-games.json` also has `rv`: the review number on `reviews.html`
(`/reviews.html#r-N`) for games I've reviewed, else null.

## Shelf vs. Mine and Which Came First?: where things live

* `match.html`: Shelf vs. Mine. Ticks are saved in localStorage
  (`np-match-v1`); the share card is drawn on a canvas in the browser.
* `index.html`: the two tiles under the stats bar.
* `first.html`: Which Came First? (see below).
* Both games are in the nav (`NAV` in `pagekit.py`, so generated pages
  keep them), `sitemap.xml` and the `sw.js` offline list.
* The Which Came First? day number starts at 2026-10-26. That date lives in
  `EPOCH` in `first.html`, in `np-progress.js` (`Date.UTC(2026, 9, 26)`),
  and in the "Homepage tiles" script in `index.html`. Change them together.

## Which Came First? (`first.html`)

Ten pairs a day from `data/shelf-games.json`: games with a release year on
file (`RELEASED` in `index.html`) and a photo of my copy, never the same year
in a pair, never more than 15 years apart, never the same title twice in a
day. The pairs come from a mulberry32 generator seeded with the day number,
so everyone gets the same run. They're worked out in the browser from the
current shelf, so changing the shelf (or the release dates) can change the
pairs for days that haven't been played yet; past results saved on people's
devices aren't affected. One miss ends the daily run; after that, practice
mode deals endless random pairs and keeps a best streak. Everything is saved
in localStorage (`np-first-v1`).

## Weekly roundup signup

The "Get the weekly roundup" box (homepage under the tiles, homepage footer,
Shelf vs. Mine and Which Came First? footers) is a plain form: it opens
`https://nostalgiapro.substack.com/subscribe?email=...` in a new tab, where
Substack asks the visitor to confirm. Substack's embed iframe was tried and
came out as a white box on the dark site, so it isn't used. Nothing from
Substack loads until someone presses Subscribe, and the service worker
ignores other sites' requests, so it can't get in the way.

## `otd_card.py`: the On this day share card as a PNG

```
python3 tools/otd_card.py                       # today (Arizona time) -> otd-MM-DD.png
python3 tools/otd_card.py 10-26 card.png        # MM-DD or YYYY-MM-DD
```

Opens `onthisday.html` in headless Chromium (the repo served on a throwaway
local port) and calls the page's own `npOtdCard()`, so the PNG is exactly
what the "Share today's card" button draws: 1200x675, the date, 3 to 5 of
the day's items with things on my shelf first (photographed games, then
consoles) marked ON MY SHELF, then one pop-culture item per category, and
the URL. Prints the file path. Needs Playwright
(`pip install playwright && python3 -m playwright install chromium`) and a
connection for the Google Fonts.

## Seasonal themes (`data/themes.json`, `themes.css`, `theme.js`)

Every page that loads `/retro.css` also loads `/themes.css` and `/theme.js`
(`pagekit.head()` adds them to generated pages). `theme.js` works out
today's date in Arizona time, picks the first theme in `data/themes.json`
whose `start`..`end` window (MM-DD, inclusive, can wrap past New Year) has
today in it, and sets `<html data-theme="...">`. No match means the normal
look. The choice is cached per day in localStorage (`np-theme-v1`) so the
colours are applied before the page paints.

* Halloween, 10-26 to 10-31: orange and purple, a slow flicker on the
  headline, and a homepage row of horror games from the shelf (the list is
  in `themes.json`). Friday the 13th is left out of that row.
* Autumn, 11-01 to 11-30: autumn colours and a homepage strip for Planes,
  Trains and Automobiles (1987) with original pixel art (plane, train,
  station wagon, drawn in `theme.js` as SVG, no stills or logos) plus the
  photographed 1987 games on the shelf. Thanksgiving week (the Sunday before
  through the Saturday after the 4th Thursday) adds a pie and changes the
  label to "Thanksgiving week".

Preview any theme on any page with `?theme=<id>` (`?theme=autumn`,
`?theme=halloween`, `?theme=default`). Animations are off for
`prefers-reduced-motion`.

**Adding a season (e.g. December):** add an entry to `themes` in
`data/themes.json` (`id`, `name`, `start`, `end`, optional `strip`), add an
`html[data-theme="<id>"]` block to `themes.css` that overrides the colour
variables, and if it needs its own homepage strip add a branch for its id in
`strip()` in `theme.js`. The homepage strip goes in `<div id="themeSlot">`.
Bump the `sw.js` cache version when you ship it.

## Streaks & badges (`streaks.html`, `np-progress.js`)

`np-progress.js` reads what the two games already store (`np-first-v1`,
`np-match-v1`), works out current and best streaks, and keeps
unlocked badges in `np-badges-v1`. Which Came First? and Shelf
vs. Mine call `NPProgress.check()` when something finishes; a new badge
shows a small toast that links to `/streaks.html`. Badges are defined in the
`BADGES` list at the top of the file (name, description, 9x9 pixel icon,
test). All of it stays in the browser.

## Spine shelf (`spines.html`) and Play tonight (`tonight.html`)

Both read `data/shelf-games.json`. The spine shelf draws every game as a
spine by console (filter with `?console=NES`); photos only load when a spine
is pulled out. Play tonight spins a reel over photographed games, filtered
by console and decade; with reduced motion it shows the pick straight away.
(`shelf.html` "Virtual shelf" and `stats.html` "The numbers" are older,
separate pages.)

## Latest YouTube video (homepage)

A click-to-play box under the homepage links. Nothing loads from YouTube
until it's pressed; then it embeds the channel's uploads playlist from
youtube-nocookie.com: `embed/videoseries?list=UUdHnuHu3XbvwJhgM5r5ZgIA`
(channel `UCdHnuHu3XbvwJhgM5r5ZgIA`, @TheNostalgiaPro). The uploads list is
always newest first, so it needs no updating. Shorts count as uploads too.

## Site-wide bits (added Nov 26, 2026)

* `site_head.py`: the shared `<head>` lines on every public page (favicon,
  self-hosted fonts from `/fonts/`, the GoatCounter page view `/count.js`).
  `pagekit.head()` uses it for generated pages; run it after adding a
  hand-made page. Test folders (`*-test/`, `preview/`) are skipped.
* `check_counts.py`: compares game counts across `index.html`, `data/shelf-games.json`, `consoles.html`, `stats.html`, and `/best/`. Exits non-zero if any disagree.
* `sync_counts.py`: writes the shelf's game and system counts into the
  hand-made pages' titles, share tags and fallbacks. It also rewrites
  standing whole-collection lines ("collection of N games", and a homepage
  feed line that states the total owned) from that same shelf count.
  `build_game_pages.py` runs it at the end. The tweet text in
  `tools/data/x_posts.json` stays as posted; `pagekit.clean_post_text`
  fills in the shelf count when a page is built.
* `make_og_image.py`: draws the default share image `og-image.png`
  (1200x630) with the counts from the data. `sync_counts.py` runs it and it
  only redraws when the counts change (`--force` to redraw anyway). Needs
  Pillow, fontTools and brotli. The old 846 card is kept as
  `og-image-846-old.png`.
* `fetch_video_dates.py`: upload dates for the ASMR shorts
  (`tools/data/video_dates.json`), used by the game pages' structured data.
  Re-run when new shorts are added to `VIDEOS`, then `build_game_pages.py`.
* `growth.js` `STORE_LIVE`: false while the Android app is off Google Play.
  Set it to true to bring back the Play badge, the rate card and the
  "Get the Android app" links. `APP_STORE_URL` is the live App Store
  listing beside it. Leave that empty to show "coming soon" instead.

## `build_search_index.py` and `apply_site_header.py`: sticky header

```
python3 tools/build_search_index.py
python3 tools/apply_site_header.py
```

`build_search_index.py` writes `data/search-index.json` for the site-wide
Content Router search and Random Game pool. `apply_site_header.py` adds
`css/site-header.css` and `js/site-header.js` to every public page and
strips the old shop bar and 18-button nav grids. `pagekit.py` already
emits the same header assets, so regenerating game, console, review, and
best pages keeps the unified header. Re-run both after a shelf or review
change.

## `arcade_seo.py`: crawlable notes on the arcade and `/play/`

```
python3 tools/arcade_seo.py
```

Writes a visible game-info block, a real `<h1>`, and `VideoGame` JSON-LD
onto each `/arcade/<game>/` page and `/play/`. Also gives `/arcade/` a
proper `<h1>` plus `CollectionPage` / `ItemList` JSON-LD. The game canvas
and controls stay as they are. Safe to re-run.
