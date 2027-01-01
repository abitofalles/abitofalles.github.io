// Fetches public channel statistics for @abitofalles and writes data/youtube.json.
// Run by .github/workflows/youtube-stats.yml with the YT_API_KEY secret.
//
// Video count: YouTube's channel total (statistics.videoCount) is cached and can lag
// behind new uploads, so we also count the public videos in the channel's uploads
// playlist and use the higher of the two. Quota: 1 unit for the channel + 1 unit per
// 50 uploads (about 2 units per run at the moment).
import { writeFile, mkdir } from 'node:fs/promises';

const HANDLE = '@abitofalles';
const key = process.env.YT_API_KEY;

if (!key) {
  console.log('YT_API_KEY is not set yet, skipping.');
  process.exit(0);
}

async function api(path, params) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  url.search = new URLSearchParams({ ...params, key }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API error ${res.status} on ${path}: ${await res.text()}`);
  return res.json();
}

let channel;
try {
  const body = await api('channels', { part: 'statistics,contentDetails', forHandle: HANDLE });
  channel = body.items?.[0];
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
const stats = channel?.statistics;
if (!stats) {
  console.error(`No channel found for ${HANDLE}.`);
  process.exit(1);
}

const toNum = (v) => (v === undefined ? null : Number(v));
let videos = toNum(stats.videoCount);

// Count public uploads directly. If this fails, keep the channel total.
const uploads = channel.contentDetails?.relatedPlaylists?.uploads;
if (uploads) {
  try {
    let count = 0;
    let pageToken = '';
    for (let page = 0; page < 20; page++) {
      const params = { part: 'status', playlistId: uploads, maxResults: '50' };
      if (pageToken) params.pageToken = pageToken;
      const body = await api('playlistItems', params);
      count += (body.items || []).filter((i) => i.status?.privacyStatus === 'public').length;
      pageToken = body.nextPageToken;
      if (!pageToken) break;
    }
    console.log(`Channel total: ${videos}, public uploads counted: ${count}`);
    if (videos === null || count > videos) videos = count;
  } catch (e) {
    console.log(`Could not count uploads, using channel total. ${e.message}`);
  }
}

const out = {
  subscribers: stats.hiddenSubscriberCount ? null : toNum(stats.subscriberCount),
  views: toNum(stats.viewCount),
  videos,
  updated: new Date().toISOString().slice(0, 10),
};

await mkdir('data', { recursive: true });
await writeFile('data/youtube.json', JSON.stringify(out, null, 2) + '\n');
console.log('Saved', out);
