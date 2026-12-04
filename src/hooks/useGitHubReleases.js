import { useEffect, useState } from "react";
import { releaseSources } from "../constants/index.js";

/**
 * Latest GitHub release of each repository in `releaseSources`, so version
 * badges and download links follow new releases without a code change.
 *
 * Stale-while-revalidate: the first render already shows a tag, from
 * localStorage (any age) or else the fallback written in `releaseSources`,
 * so nothing waits on the network. Only an entry older than 60 minutes is
 * refreshed, in the background, with a 3-second timeout so a slow network
 * never holds a request open. Unauthenticated API calls are limited to 60 an
 * hour per IP, and every page that shows a badge reads the same cache. A
 * failed refresh keeps what is on screen.
 */

const CACHE_PREFIX = "gh-release:v2:";
const CACHE_TTL_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 3000;

const fallbackFor = (source) => ({
  tag: source.fallbackTag,
  url: source.fallbackUrl,
  publishedAt: null,
  assets: null,
  live: false,
});

/** `{ release, fresh }` from localStorage, or `null` when there is no usable entry. */
const readCache = (repo) => {
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE_PREFIX + repo));
    if (cached?.savedAt && cached.release?.tag) {
      return { release: cached.release, fresh: Date.now() - cached.savedAt < CACHE_TTL_MS };
    }
  } catch {
    // Blocked or corrupt storage: use the fallback and fetch again.
  }
  return null;
};

const writeCache = (repo, release) => {
  try {
    window.localStorage.setItem(CACHE_PREFIX + repo, JSON.stringify({ savedAt: Date.now(), release }));
  } catch {
    // Storage unavailable: the badge still shows for this page view.
  }
};

const fetchRelease = async (source) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`https://api.github.com/repos/${source.repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status}`);
    const data = await response.json();
    if (!data?.tag_name) throw new Error("No release tag");
    return {
      tag: data.tag_name,
      url: data.html_url || source.fallbackUrl,
      publishedAt: data.published_at?.slice(0, 10) ?? null,
      assets: Array.isArray(data.assets) ? data.assets.length : null,
      live: true,
    };
  } finally {
    window.clearTimeout(timer);
  }
};

/** One background refresh per repository per page load, shared by every component that asks; `null` when it fails. */
const pending = new Map();
const refreshRelease = (id) => {
  const source = releaseSources[id];
  if (!pending.has(id)) {
    pending.set(
      id,
      fetchRelease(source)
        .then((release) => {
          writeCache(source.repo, release);
          return release;
        })
        .catch(() => null),
    );
  }
  return pending.get(id);
};

const initialState = () =>
  Object.fromEntries(
    Object.entries(releaseSources).map(([id, source]) => [id, readCache(source.repo)?.release ?? fallbackFor(source)]),
  );

/** `{ [id]: { tag, url, publishedAt, assets, live } }` for every repository in `releaseSources`. */
export const useGitHubReleases = () => {
  const [releases, setReleases] = useState(initialState);

  useEffect(() => {
    let active = true;
    for (const [id, source] of Object.entries(releaseSources)) {
      if (readCache(source.repo)?.fresh) continue;
      refreshRelease(id).then((release) => {
        if (active && release) setReleases((current) => ({ ...current, [id]: release }));
      });
    }
    return () => {
      active = false;
    };
  }, []);

  return releases;
};

/** The release of one `releaseSources` entry, or `null` when there is none. */
export const useRelease = (projectId) => useGitHubReleases()[projectId] ?? null;

/**
 * Fills `{tag}` with `release`'s tag and `{tag:<id>}` with the tag of that
 * entry of `releases` (a project with two repositories names the second one
 * this way). Strings without a placeholder pass through.
 */
export const withTag = (text, release, releases = null) => {
  if (typeof text !== "string") return text;
  const filled = release ? text.replaceAll("{tag}", release.tag) : text;
  return releases ? filled.replace(/\{tag:([\w-]+)\}/g, (match, id) => releases[id]?.tag ?? match) : filled;
};

/**
 * Links with `release: "<id>"` point at that repository's latest release and
 * fill `{tag}` in their label; any label may name another repository's tag as
 * `{tag:<id>}`. Other links pass through.
 */
export const useResolvedLinks = (items = []) => {
  const releases = useGitHubReleases();
  return items.map((link) => {
    const release = link.release && releases[link.release];
    const label = withTag(link.label, release, releases);
    return release ? { ...link, href: release.url, label } : { ...link, label };
  });
};
