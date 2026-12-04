import { useEffect, useState } from "react";
import { githubSnapshot, githubUser } from "../constants/index.js";

const CACHE_KEY = `gh-stats:v2:${githubUser.toLowerCase()}`;
/** Unauthenticated GitHub API calls allow 60 requests per hour per IP, so one refresh an hour is plenty. */
const CACHE_TTL_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 3000;
const API_URL = `https://api.github.com/users/${githubUser}/repos?per_page=100&type=owner&sort=pushed`;

const fallback = { ...githubSnapshot, source: "snapshot" };

/** Public, non-fork repositories → counts, stars, the four most used primary languages and the latest push. */
export const summarizeRepos = (repos) => {
  const own = repos.filter((repo) => !repo.fork && !repo.private);
  const counts = new Map();
  for (const repo of own) {
    if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
  }
  const languages = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 4);
  const lastPush = own.reduce((latest, repo) => (repo.pushed_at > latest ? repo.pushed_at : latest), "");

  return {
    publicRepos: own.length,
    stars: own.reduce((sum, repo) => sum + (repo.stargazers_count ?? 0), 0),
    languages,
    lastPush: lastPush.slice(0, 10) || null,
    asOf: new Date().toISOString().slice(0, 10),
  };
};

/** `{ stats, fresh }` from localStorage, or `null` when there is no usable entry. */
const readCache = () => {
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE_KEY));
    if (cached?.savedAt && cached.stats) return { stats: cached.stats, fresh: Date.now() - cached.savedAt < CACHE_TTL_MS };
  } catch {
    // Blocked or corrupt storage: use the snapshot and fetch again.
  }
  return null;
};

const writeCache = (stats) => {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), stats }));
  } catch {
    // Storage unavailable: the numbers still show for this page view.
  }
};

/**
 * Public repository stats for `githubUser`, stale-while-revalidate: the
 * first render shows the numbers cached in localStorage (any age) or else
 * `githubSnapshot` from constants, with no network wait. Only an entry older
 * than 60 minutes is refreshed, in the background, with a 3-second timeout;
 * a failed refresh (rate limit, offline, blocked) keeps what is shown.
 * `source` is "live" or "snapshot".
 */
export const useGitHubStats = () => {
  const [stats, setStats] = useState(() => {
    const cached = readCache();
    return cached ? { ...cached.stats, source: "live" } : fallback;
  });

  useEffect(() => {
    if (readCache()?.fresh) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);

    fetch(API_URL, { signal: controller.signal, headers: { Accept: "application/vnd.github+json" } })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`GitHub API ${response.status}`))))
      .then((repos) => {
        if (!Array.isArray(repos) || repos.length === 0) throw new Error("Unexpected GitHub API response");
        const summary = summarizeRepos(repos);
        writeCache(summary);
        setStats({ ...summary, source: "live" });
      })
      .catch(() => {
        // Keep what is shown; nothing to surface to visitors.
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return stats;
};
