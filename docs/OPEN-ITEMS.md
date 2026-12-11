# Open Items

Feature ideas for [discgolfstats](https://julvol.github.io/discgolfstats/). Tick an item off once it's done, and remove items that are no longer wanted.

Each item has a fixed number that stays the same when other items are added or removed. New items get the next free number (currently #64); numbers of removed items are not reused.

## Charts and trends

- [x] **#1 Score over time per player and layout:** a line chart of the completed rounds at the top of each layout in "Letzte Ergebnisse" of a player (from 3 completed rounds on), with the PB and the newest round labeled and a tooltip per round with a link to the match.
- [x] **#14 Activity calendar:** a GitHub-style grid at the top of the matches marking the days with ranked matches, one year at a time (buttons to switch the year). Hovering or tapping a day shows the courses played, clicking it filters the matches to that day.

## Records

- [x] **#6 Records page:** a "Rekorde" section with the top 3 for most aces, most birdies in a round, longest birdie streak and most rounds played (ties shown in full), linking to the players and matches.
- [x] **#17 More records:** two more cards in "Rekorde": the longest bogey-free run (par or better on consecutive holes) within one round, and the number of completed bogey-free rounds (no hole over par) per player, linking to the most recent one.
- [x] **#36 Longest weekly streak:** a record card for the most consecutive calendar weeks with at least one ranked match per player, with the current streak marked if it is still running.
- [ ] **#44 List of all aces:** the aces card can be expanded to show every ace with player, date, course and hole, each linking to its match. <-- We tackle that when the situation actually is real. Aces have never happened until now, and two aces for one player is unthinkable as of now because everyone is so bad...

## Usability

- [x] **#7 Shareable links:** the URL always describes what is open (`?partie=2026-10-03-1430`, `?spieler=…`, `?parcours=Course (Layout)`, `?suche=…`), so a link opens that exact view. Every match, player and course also has two buttons in its bottom right corner: one copies the link, the other shares a short summary (e.g. the result of a match, a player's PBs, a course's leaderboard) followed by the link.
- [x] **#9 Installable app:** a web app manifest and a service worker, so the site can go on a phone's home screen and still opens offline with the data of the last visit (with a note when it was loaded).
- [ ] **#27 Highlights in the match card:** small icons in the header of a match for special moments in it, e.g. an ace, a new personal best or a bogey-free round, with a popover saying who. The match filter could find them too (e.g. "ass"). <-- maybe, but not high priority
- [x] **#29 Playing partners:** a "Mitspieler" table in a player's section below "Gespielte Bahnen": who they played with how often (number of shared ranked matches only, no score comparison), most first, each name linking to that player.
- [x] **#35 Result as an image:** the share button of a match shares an image of its result and scorecard (with the link) instead of the summary text: the share menu on phones, copied to the clipboard (or downloaded) on computers.
- [x] **#38 Wider scorecard on big screens:** an expanded match with more than 9 holes gets wider on big screens (the same width for all of them), so its scorecard shows up to 18 holes per row instead of 9.
- [x] **#48 Course map:** a small map above the course list with a pin per course (outline: white = played, black = unplayed; fill: the weather of the next 90 minutes in the 4-day weather colors); tapping a pin opens that course. Leaflet with OpenStreetMap tiles; the view fits the played courses.
- [ ] **#62 Push notification for the weekly streak:** a push notification on the phone (installed app, Android) when the own running weekly streak ("Längste Wochen-Serie") has no match yet this week on Friday. GitHub Pages can't send anything by itself, so: a button in the app (e.g. "Benachrichtigungen aktivieren") asks for permission and shows the push subscription, which is stored as a repository secret (never in the public code); a scheduled GitHub Actions workflow (e.g. Friday 9:00) loads the Google Sheet, works out the streak like the website and sends a Web Push (VAPID keys also as secrets) if the streak is running but this week is still open; `sw.js` shows it and opens the records when tapped. Scheduled runs can be 10–60 minutes late (fine here). Rejected alternative: Periodic Background Sync in the app alone (Chrome decides whether and how often it runs, so the reminder could just not come). Still open: the time, only for me or for the other players too, maybe a second reminder on Sunday.
- [ ] **#63 Link previews:** Open Graph tags, so a shared link to https://julvol.github.io/discgolfstats/ shows a proper preview in messengers, as on the [landing page](https://julvol.github.io/): title "discgolfstats", description "Statistiken meiner Disc Golf-Partien." (also for the empty `description` tag) and a 1200×630 image with the app icon and ".discgolfstats." in Montserrat on the peach background with dark brown bands ([suggestion](link-preview-suggestion.png)). The image is a static copy and has to be redrawn if the icon changes. Links with `?partie=…` etc. get the same general preview (crawlers don't run the script).

## Match details

- [x] **#23 Weather per match:** a "Wetter" line below start, duration and end of an expanded match with the temperature, sky, wind with gusts and rain while it was played, loaded from Open-Meteo when the match is opened, using the course's coordinates from `course_data/course_coordinates.csv`.
- [x] **#49 Disc golf weather for the week:** a compact 4-day strip "Wetter in den nächsten 4 Tagen" in an opened course, between the next 90 minutes and the next suitable 90 minutes, marking the daylight hours with disc golf weather (no rain, gusts up to 30 km/h, for at least 90 minutes), rain, wind or both, with a legend.
- [x] **#50 Current time in the 4-day weather:** a red line in "Wetter in den nächsten 4 Tagen" showing the current time on today's bar, if it is no disc golf weather right now and the time is within the shown hours.
- [x] **#51 Next disc golf weather in the 4-day weather:** the 90 minutes of "Nächstes Disc Golf-Wetter" marked with a box in "Wetter in den nächsten 4 Tagen".
- [ ] **#60 Rethink how rain and wind show in the 4-day weather:** when rain joins a longer stretch of wind, the bar is split into rain above and wind below, which makes the wind look weaker during the rain although it is as strong as before. Find a way to show rain, wind (>30 km/h) and strong wind (>45 km/h), alone and combined, so the wind visibly continues and strong wind still stands out. A first try (wind always full height, rain as blue stripes on it, crossed with the brown strong-wind stripes) was reverted because it did not look right.
- [ ] **#61 Round rating:** a rating per round, similar to UDisc's round rating but not the same. UDisc compares the score with many other players' scores on the same layout; we have too few rounds per layout for that (many layouts played only once), so the idea is to judge a hole by its length (from `hole_lengths.csv`), which predicts the strokes much better than par (par added nothing in a first test, and it changes now and then). Expected strokes per hole for the group's average player = r + b · length (fitted on all hole scores with one skill value per player, so frequent players don't become the benchmark; first fit: about 3.07 + 2.92 per 100 m), strokes gained = sum of (expected − strokes) over the played holes (works for incomplete rounds, at least 6 holes), scaled to 18 holes; rating = 100 + 5 · strokes gained per 18 holes (100 = group average). Maybe a player rating from the best rounds of the last ones. Still open: the scale (should not look like UDisc's), refitting on every load (old ratings shift) or fixed numbers, a correction per layout once it has enough rounds, a weather bonus. <-- not sure yet whether we want it

## Data upkeep

- [x] **#11 Warnings for missing course data:** tests in `tests/` (run with `node --test`) check that every played layout has hole lengths with the right number of holes, and that `hole_lengths.csv` and `isomorph_holes.csv` are consistent.
