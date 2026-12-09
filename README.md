# Sidra — video portfolio

A single static page that gathers Sidra's videos in one place: her YouTube videos and
shorts, and the videos from her Facebook page. Plain HTML, CSS and a little JavaScript —
no build step, no framework, no tracking, no cookies. It is made to be served as-is by
GitHub Pages, and it keeps its YouTube list up to date by itself.

## What is in here

```
index.html                        the page (all sections, both languages)
assets/styles.css                 all styling
assets/config.js                  the links and the Facebook list — the settings file
assets/videos-data.js             the YouTube videos and shorts (written by the workflow)
assets/app.js                     builds the grids, the language toggle, the player
assets/yt/*.jpg                   cover images for the YouTube videos and shorts
assets/fb/*.jpg                   cover images for the Facebook videos
scripts/update-videos.mjs         reads her channel and rewrites assets/videos-data.js
.github/workflows/update-videos.yml   runs that script every day on GitHub
.nojekyll                         tells GitHub Pages to serve the files untouched
```

## The page

- **Hero** — her name, the channel handle, how many videos and shorts there are.
- **About** — a short introduction.
- **Videos** — every long-form video from her channel, newest first. Each card shows the
  real cover image, the length and the upload date. Clicking a card plays the video in a
  player over the page (privacy-friendly `youtube-nocookie` embed, nothing loads until you click).
- **Shorts** — her shorts in a sideways strip, newest first, same player.
- **Facebook** — the videos from her page. Facebook has no public embed like YouTube, so
  each card opens the video on Facebook in a new tab.
- **Contact** — her YouTube channel and her Facebook page. No email address is on the page.

The small button in the header switches the page between English and Arabic (right to left).
Video titles stay exactly as they are on the platforms, in the language she published them.

## Keeping the video list up to date

When she uploads something to YouTube, it appears on the page on its own. Nobody has to
remember anything.

How it works: `.github/workflows/update-videos.yml` runs `scripts/update-videos.mjs` once a
day. The script reads her channel's public upload feed
(`https://www.youtube.com/feeds/videos.xml?channel_id=UCJio_14c_-1Sb0VqTH7RAxw`), which lists
the 15 newest uploads. Any upload that is not on the site yet is added at the top of the
right list, with its real title, upload date and cover image saved into `assets/yt/`, and the
workflow commits the change. GitHub Pages then republishes the site.

- **Shorts or video?** The feed links each upload as either `/shorts/<id>` or `/watch?v=<id>`,
  and that decides the list. If the feed cannot say, the upload goes to the videos list rather
  than being dropped.
- **When YouTube's feed is down** (it answers 503 from time to time), the script reads her
  channel's own Videos and Shorts pages instead and takes each new title from YouTube's
  oEmbed endpoint. Those entries start without an upload date, and the next run that can read
  the feed fills the date in. If neither source answers, the run ends green with a warning and
  nothing is lost: the feed lists the last 15 uploads, so the next day catches up.
- **Length badge:** the feed does not carry video length and YouTube will not give it to a
  plain request, so a newly added card shows its cover, title and date without the length.
- **Videos already on the page are never touched or re-sorted.** The script only adds.
- **Quiet months:** GitHub switches a daily schedule off after 60 days with no activity in a
  repository, so the script also refreshes the timestamp in `assets/videos-data.js` at least
  every 45 days. That keeps the schedule alive for the next upload.
- **Cost:** it runs on GitHub's free minutes and uses the repository's own built-in token.
  There are no keys, no accounts and nothing paid to maintain.

### Running it by hand

On GitHub: **Actions → Update videos from YouTube → Run workflow**. That is the same job the
schedule runs. Tick the `force` box to make it commit even when there is nothing new, which
is a way to test that the pipeline and the Pages rebuild still work.

On your own computer, from the repository root:

```
node scripts/update-videos.mjs
```

Then commit and push whatever it changed. Node 18 or newer is enough; there is nothing to
install.

### Facebook stays manual

Facebook has no public feed like YouTube's, and it shows a page's videos only to logged-in
visitors, so the Facebook section cannot refresh itself. When she posts a new Facebook video,
add one line to `facebookVideos` in `assets/config.js`:

```
{ id: "123456789", title: "the video's title", date: "2026-12-20", url: "https://www.facebook.com/SidraElsabryWorld/videos/.../123456789/", thumb: "assets/fb/123456789.jpg" }
```

Put the cover image in `assets/fb/`. The newest video goes at the top.

## Changing something

`assets/config.js` holds the settings:

| What | Field |
| --- | --- |
| YouTube channel link | `youtubeChannel` |
| Facebook page link | `facebookPage` |
| Show an email in Contact | `contactEmail` (leave `""` to keep it off the page) |
| Facebook videos | `facebookVideos` — `{ id, title, date, url, thumb }` |

The YouTube lists are in `assets/videos-data.js`, which the daily workflow writes. To change
one of those by hand, edit the file and keep the shape: `videos` entries are
`{ id, title, date, duration, thumb }`, `shorts` entries are `{ id, title, date, thumb }`.
A later run of the workflow keeps whatever is there and only adds what is missing.

If `facebookPage` is empty the Facebook section shows a marked placeholder instead of an
empty box. If `contactEmail` is empty the email button stays hidden.

## Running it locally

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` straight from disk also works.

## Publishing on GitHub Pages

1. Create a repository and put these files at its root.
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**,
   branch `main`, folder `/ (root)`.
3. The page appears at `https://<username>.github.io/<repository>/` within a minute or two.

Nothing else is needed: there is no build, no dependencies and no secrets. The daily workflow
declares the permissions it needs (`contents: write` to commit, `pages: write` to ask for a
rebuild) in the workflow file itself, so there is nothing to switch on in the repository
settings.

## Where the content came from

- YouTube videos and shorts: read from the public channel
  `https://youtube.com/@sidraelsabryworld` (channel id `UCJio_14c_-1Sb0VqTH7RAxw`) on
  9 December 2026, newest first. Titles, dates and durations are hers; the cover images are
  the channel's own thumbnails, copied locally so the page does not depend on YouTube's
  image servers.
- Facebook videos: her page `https://www.facebook.com/SidraElsabryWorld` (the page behind
  the share link `facebook.com/share/1L7RcJQu2f/`). Facebook shows a page's full video list
  only to logged-in visitors, so the ten videos here are the ones that render publicly,
  each taken from its own public video page with its title, date and cover image. Every card
  links to that video on Facebook.

## Notes

- This page is about a child: it shows her name and the videos she has already published
  publicly. No contact details, no school, no location and no other personal information is
  on it.
- Everything here is free to host: GitHub Pages, no paid services.
