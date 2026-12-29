// Fetches public channel statistics for @abitofalles and writes data/youtube.json.
// Run by .github/workflows/youtube-stats.yml with the YT_API_KEY secret.
import { writeFile, mkdir } from 'node:fs/promises';

const HANDLE = '@abitofalles';
const key = process.env.YT_API_KEY;

if (!key) {
  console.log('YT_API_KEY is not set yet, skipping.');
  process.exit(0);
}

const url = new URL('https://www.googleapis.com/youtube/v3/channels');
url.search = new URLSearchParams({ part: 'statistics', forHandle: HANDLE, key }).toString();

const res = await fetch(url);
if (!res.ok) {
  console.error(`YouTube API error ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const body = await res.json();
const stats = body.items?.[0]?.statistics;
if (!stats) {
  console.error(`No channel found for ${HANDLE}.`);
  process.exit(1);
}

const toNum = (v) => (v === undefined ? null : Number(v));
const out = {
  subscribers: stats.hiddenSubscriberCount ? null : toNum(stats.subscriberCount),
  views: toNum(stats.viewCount),
  videos: toNum(stats.videoCount),
  updated: new Date().toISOString().slice(0, 10),
};

await mkdir('data', { recursive: true });
await writeFile('data/youtube.json', JSON.stringify(out, null, 2) + '\n');
console.log('Saved', out);
