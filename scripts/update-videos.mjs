#!/usr/bin/env node
/**
 * Keeps the YouTube lists on the site in sync with her channel.
 *
 * Reads the channel's public upload feed (the 15 newest uploads), adds any video
 * that is not on the site yet, saves its cover image into assets/yt/, and rewrites
 * assets/videos-data.js. Videos that are already on the site are left alone.
 *
 * A new upload goes to the shorts list when the feed links it as /shorts/<id>.
 * When the feed cannot say, it goes to the videos list instead of being dropped.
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
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const DATA_FILE = "assets/videos-data.js";
const THUMB_DIR = "assets/yt";
const FORCE = process.env.FORCE === "1";
const UA =
  "Mozilla/5.0 (compatible; sidra-portfolio-bot/1.0; +https://github.com/sidraelsabry/sidra-portfolio)";

async function fetchText(url, tries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": UA, "accept-language": "en" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.text();
    } catch (error) {
      lastError = error;
      if (attempt < tries) await new Promise((r) => setTimeout(r, 1500 * attempt));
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
  const feed = parseFeed(await fetchText(FEED));
  const state = await loadExisting();
  const known = new Set([...state.videos, ...state.shorts].map((item) => item.id));
  const added = [];

  for (const entry of feed) {
    if (known.has(entry.id)) continue;
    known.add(entry.id);
    const thumb = await fetchThumb(entry.id);
    if (entry.isShort) {
      state.shorts.push({ id: entry.id, title: entry.title, date: entry.date, thumb });
      added.push(`- short: ${entry.title} (${entry.date})`);
    } else {
      state.videos.push({ id: entry.id, title: entry.title, date: entry.date, thumb });
      added.push(`- video: ${entry.title} (${entry.date})`);
    }
  }

  // GitHub switches a daily schedule off after 60 quiet days in a repository,
  // so the file is refreshed at least every HEARTBEAT_DAYS even when nothing new
  // arrived. That keeps the automation alive for the next upload.
  const HEARTBEAT_DAYS = 45;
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

  if (!added.length && !FORCE && !heartbeat) {
    console.log(`Nothing new: all ${feed.length} uploads in the feed are already on the site.`);
    await summary(["### Video check", "", "No new uploads. The site is up to date."]);
    return;
  }

  const byNewest = (a, b) => (b.date || "").localeCompare(a.date || "");
  state.videos.sort(byNewest);
  state.shorts.sort(byNewest);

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
  console.log(
    added.length
      ? `Added ${added.length} new upload(s):\n${added.join("\n")}`
      : FORCE
        ? "Forced refresh, no new uploads."
        : "Heartbeat refresh, no new uploads."
  );
  console.log(`Site now lists ${state.videos.length} videos and ${state.shorts.length} shorts.`);
  await summary([
    "### Video check",
    "",
    added.length
      ? `Added ${added.length} new upload(s):`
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
