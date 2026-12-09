#!/usr/bin/env node
/**
 * Keeps the YouTube lists on the site in sync with her channel.
 *
 * Two sources, in this order:
 *   1. her channel's public upload feed (the 15 newest uploads) — has titles, dates
 *      and tells a short from a video;
 *   2. if that feed is down, the channel's own Videos and Shorts pages, with the
 *      title of each new upload read from YouTube's oEmbed endpoint.
 *
 * New uploads are added at the top of the right list and their cover image is saved
 * into assets/yt/. Anything already on the site is left alone, except that a date
 * missing from an earlier fallback run is filled in when the feed has it.
 *
 * When neither source answers, the run ends quietly with a warning: the feed lists
 * the last 15 uploads, so the next day's run catches up. Nothing is lost.
 *
 * Run it by hand with:  node scripts/update-videos.mjs
 * In GitHub Actions it runs daily, from .github/workflows/update-videos.yml.
 *
 * FORCE=1 rewrites the file even when nothing new arrived, to test the pipeline.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const CHANNEL_ID = "UCJio_14c_-1Sb0VqTH7RAxw";
const HANDLE = "sidraelsabryworld";
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const TABS = {
  videos: `https://www.youtube.com/@${HANDLE}/videos`,
  shorts: `https://www.youtube.com/@${HANDLE}/shorts`,
};
const DATA_FILE = "assets/videos-data.js";
const THUMB_DIR = "assets/yt";
const HEARTBEAT_DAYS = 45;
const FORCE = process.env.FORCE === "1";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function fetchText(url, tries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (attempt < tries) await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  throw lastError;
}

function decodeXml(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&");
}

function parseFeed(xml) {
  const entries = [];
  for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const block = match[1];
    const id = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    if (!id) continue;
    const rawTitle = (block.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "";
    const published = (block.match(/<published>([^<]+)<\/published>/) || [])[1] || "";
    const link = (block.match(/<link rel="alternate" href="([^"]+)"/) || [])[1] || "";
    entries.push({
      id,
      title: decodeXml(rawTitle).trim(),
      date: published.slice(0, 10),
      isShort: /\/shorts\//.test(link),
    });
  }
  return entries;
}

function idsFromTab(html) {
  const ids = [];
  for (const match of html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)) {
    if (!ids.includes(match[1])) ids.push(match[1]);
  }
  return ids;
}

// Fallback source: the channel's two tabs, newest first. No dates, and the title
// of each new upload comes from oEmbed when it is added.
async function entriesFromTabs() {
  const [videosHtml, shortsHtml] = await Promise.all([
    fetchText(TABS.videos),
    fetchText(TABS.shorts),
  ]);
  const shorts = idsFromTab(shortsHtml);
  const videos = idsFromTab(videosHtml).filter((id) => !shorts.includes(id));
  const entries = [
    ...shorts.map((id) => ({ id, title: "", date: "", isShort: true })),
    ...videos.map((id) => ({ id, title: "", date: "", isShort: false })),
  ];
  if (!entries.length) throw new Error("the channel pages returned no videos");
  return entries;
}

async function oembedTitle(id) {
  try {
    const raw = await fetchText(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
      2
    );
    const title = JSON.parse(raw).title;
    return typeof title === "string" ? title.trim() : "";
  } catch {
    return "";
  }
}

async function loadExisting() {
  try {
    const source = await readFile(DATA_FILE, "utf8");
    const videos = source.match(/^window\.SIDRA_CONFIG\.videos = (\[.*\]);$/m);
    const shorts = source.match(/^window\.SIDRA_CONFIG\.shorts = (\[.*\]);$/m);
    return {
      videos: videos ? JSON.parse(videos[1]) : [],
      shorts: shorts ? JSON.parse(shorts[1]) : [],
    };
  } catch {
    return { videos: [], shorts: [] };
  }
}

async function fetchThumb(id) {
  await mkdir(THUMB_DIR, { recursive: true });
  const local = path.join(THUMB_DIR, `${id}.jpg`);
  if (existsSync(local)) return local;
  for (const name of ["maxresdefault", "hqdefault"]) {
    try {
      const res = await fetch(`https://i.ytimg.com/vi/${id}/${name}.jpg`, {
        headers: { "user-agent": UA },
      });
      if (!res.ok) continue;
      const bytes = Buffer.from(await res.arrayBuffer());
      if (bytes.length < 3000) continue; // YouTube answers a missing cover with a tiny grey image
      await writeFile(local, bytes);
      return local;
    } catch {
      /* try the next size */
    }
  }
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function summary(lines) {
  const text = lines.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) {
    return writeFile(process.env.GITHUB_STEP_SUMMARY, text, { flag: "a" }).catch(() => {});
  }
  return Promise.resolve();
}

async function main() {
  let entries = null;
  let source = "the upload feed";

  try {
    entries = parseFeed(await fetchText(FEED));
  } catch (error) {
    console.warn(`Upload feed unavailable (${error.message}). Trying the channel pages.`);
  }

  if (!entries) {
    try {
      entries = await entriesFromTabs();
      source = "the channel pages";
    } catch (error) {
      console.warn(`Channel pages unavailable too (${error.message}).`);
      entries = null;
      source = null;
    }
  }

  const state = await loadExisting();

  if (!entries) {
    console.log("::warning::YouTube did not answer, so nothing was checked today. The feed lists the last 15 uploads, so the next run catches up.");
    await summary([
      "### Video check",
      "",
      "YouTube did not answer today, so nothing was checked. Nothing is lost: the feed",
      "lists the last 15 uploads and the next run picks up anything new.",
    ]);
  }

  const known = new Map([...state.videos, ...state.shorts].map((item) => [item.id, item]));
  const added = [];
  let datesFilled = 0;
  const newVideos = [];
  const newShorts = [];

  for (const entry of entries || []) {
    const existing = known.get(entry.id);
    if (existing) {
      // fill a date left empty by an earlier fallback run
      if (!existing.date && entry.date) {
        existing.date = entry.date;
        datesFilled++;
      }
      continue;
    }
    const title = entry.title || (await oembedTitle(entry.id));
    if (!title) {
      console.warn(`Skipping ${entry.id}: no title could be read, so it waits for the next run.`);
      continue;
    }
    const thumb = await fetchThumb(entry.id);
    const item = { id: entry.id, title, date: entry.date || "", thumb };
    known.set(entry.id, item);
    if (entry.isShort) {
      newShorts.push(item);
      added.push(`- short: ${title}${entry.date ? ` (${entry.date})` : ""}`);
    } else {
      newVideos.push(item);
      added.push(`- video: ${title}${entry.date ? ` (${entry.date})` : ""}`);
    }
  }

  // newest first, as the source lists them
  state.videos = [...newVideos, ...state.videos];
  state.shorts = [...newShorts, ...state.shorts];

  // GitHub switches a daily schedule off after 60 quiet days in a repository, so the
  // file is refreshed at least every HEARTBEAT_DAYS even when nothing new arrived.
  let lastRefresh = 0;
  try {
    const current = await readFile(DATA_FILE, "utf8");
    const found = current.match(/Refreshed: (\S+)/);
    if (found) lastRefresh = Date.parse(found[1]) || 0;
  } catch {
    lastRefresh = 0;
  }
  const quietDays = (Date.now() - lastRefresh) / 86400000;
  const heartbeat = !existsSync(DATA_FILE) || quietDays >= HEARTBEAT_DAYS;

  if (!added.length && !datesFilled && !FORCE && !heartbeat) {
    console.log(
      entries
        ? `Nothing new: every upload in ${source} is already on the site.`
        : "Nothing to do."
    );
    await summary(["### Video check", "", "No new uploads. The site is up to date."]);
    return;
  }

  const stamp = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const output =
    "/* Generated by scripts/update-videos.mjs. Do not edit by hand:\n" +
    "   the next run of the workflow overwrites this file.\n" +
    `   Source: ${FEED}\n` +
    `   Refreshed: ${stamp} */\n` +
    "window.SIDRA_CONFIG = window.SIDRA_CONFIG || {};\n" +
    `window.SIDRA_CONFIG.videos = ${JSON.stringify(state.videos)};\n` +
    `window.SIDRA_CONFIG.shorts = ${JSON.stringify(state.shorts)};\n`;

  await writeFile(DATA_FILE, output, "utf8");
  if (datesFilled) console.log(`Filled in ${datesFilled} missing date(s) from the upload feed.`);
  console.log(
    added.length
      ? `Added ${added.length} new upload(s) from ${source}:\n${added.join("\n")}`
      : FORCE
        ? "Forced refresh, no new uploads."
        : datesFilled
          ? "Dates refreshed, no new uploads."
          : "Heartbeat refresh, no new uploads."
  );
  console.log(`Site now lists ${state.videos.length} videos and ${state.shorts.length} shorts.`);
  await summary([
    "### Video check",
    "",
    added.length
      ? `Added ${added.length} new upload(s) from ${source}:`
      : FORCE
        ? "Forced refresh, no new uploads."
        : "Heartbeat refresh, no new uploads.",
    "",
    ...added,
    "",
    `Site now lists ${state.videos.length} videos and ${state.shorts.length} shorts.`,
  ]);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
