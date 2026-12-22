// Boost X — entrypoint for make.fun bounty "Boost make.fun's newest posts on X"
// (slug boost-x-daily-20261222-2000).
//
// What this program does: it reads POSTS.json from the repository root,
// checks that it is a well-formed list of 1-4 of our own X post URLs, and
// copies it byte-for-byte to the harness output directory. Nothing here is
// scored — the house reads POSTS.json from the repository and the posts
// themselves — but the entry still needs a program that exits 0 twice and
// writes the same bytes both times, so that is what this does.
//
// Node 22, standard library only, no network, no environment secrets.
// Paths are resolved from this file's own location, never from the
// working directory, so the run is identical from any CWD.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Repository root: the folder holding this file.
const ROOT = dirname(fileURLToPath(import.meta.url));
const POSTS_FILE = join(ROOT, "POSTS.json");

// Output directory: the harness sets MAKEFUN_OUTPUT_DIR; default /output.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const raw = readFileSync(POSTS_FILE, "utf8");
const data = JSON.parse(raw);

if (typeof data !== "object" || data === null || Array.isArray(data)) {
  throw new Error("POSTS.json must be a JSON object with a \"posts\" list");
}
if (!Array.isArray(data.posts)) {
  throw new Error("POSTS.json must hold a \"posts\" array");
}
if (data.posts.length < 1 || data.posts.length > 4) {
  throw new Error(`POSTS.json must list 1-4 posts, found ${data.posts.length}`);
}

const STATUS_URL =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/[0-9]+$/;
const handles = new Set();
const seen = new Set();
for (const url of data.posts) {
  if (typeof url !== "string" || !STATUS_URL.test(url)) {
    throw new Error(`POSTS.json holds an entry that is not an X status URL: ${url}`);
  }
  // The gate reads a post named twice as one post, so a duplicate only
  // wastes one of the 4 slots — refuse it here instead of silently losing it.
  if (seen.has(url)) {
    throw new Error(`POSTS.json names the same post twice: ${url}`);
  }
  seen.add(url);
  // The gate refuses a list whose posts are not all from one X account.
  handles.add(STATUS_URL.exec(url)[3].toLowerCase());
}
if (handles.size !== 1) {
  throw new Error(`POSTS.json names posts from ${handles.size} X accounts, must be 1`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
copyFileSync(POSTS_FILE, join(OUTPUT_DIR, "POSTS.json"));

console.log(`boost-x: copied ${data.posts.length} post URL(s) to ${OUTPUT_DIR}/POSTS.json`);
