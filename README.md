# Sidra — video portfolio

A single static page that gathers Sidra's videos in one place: her YouTube videos and
shorts, and the videos from her Facebook page. Plain HTML, CSS and a little JavaScript —
no build step, no framework, no tracking, no cookies. It is made to be served as-is by
GitHub Pages.

## What is in here

```
index.html            the page (all sections, both languages)
assets/styles.css     all styling
assets/config.js      the videos and links — the only file you normally edit
assets/app.js         builds the grids, the language toggle, the player
assets/yt/*.jpg       cover images for the YouTube videos and shorts
assets/fb/*.jpg       cover images for the Facebook videos
.nojekyll             tells GitHub Pages to serve the files untouched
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

## Changing something

Everything editable lives in `assets/config.js`:

| What | Field |
| --- | --- |
| YouTube channel link | `youtubeChannel` |
| Facebook page link | `facebookPage` |
| Show an email in Contact | `contactEmail` (leave `""` to keep it off the page) |
| Long-form videos | `videos` — `{ id, title, date, duration, thumb }` |
| Shorts | `shorts` — `{ id, title, thumb }` |
| Facebook videos | `facebookVideos` — `{ id, title, date, url, thumb }` |

To add a YouTube video, paste the 11 characters after `watch?v=` as `id`, copy its cover
image into `assets/yt/<id>.jpg` and point `thumb` at it. The newest video goes at the top of
the list; the page does not re-sort.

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

Nothing else is needed: there is no build, no dependencies and no secrets.

## Where the content came from

- YouTube videos and shorts: read from the public channel
  `https://youtube.com/@sidraelsabryworld` (channel id `UCJio_14c_-1Sb0VqTHR7Axw`) on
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
