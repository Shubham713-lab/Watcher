export function isEpisodicType(type) {
  return type === 'series' || type === 'anime';
}

export function formatSeasonTag(season, episodes) {
  const padded = String(season).padStart(2, '0');
  return `S${padded} - ${episodes}`;
}

/**
 * Return a sorted array of { season, episodes } for an item, falling back to
 * currentSeason/currentEpisode for legacy items without an explicit seasons list.
 */
export function getNormalizedSeasons(item) {
  if (!isEpisodicType(item?.type)) return [];

  if (Array.isArray(item.seasons) && item.seasons.length > 0) {
    return [...item.seasons]
      .map((s) => ({ season: Number(s.season), episodes: Number(s.episodes) }))
      .sort((a, b) => a.season - b.season);
  }

  return [
    {
      season: item.currentSeason ?? 1,
      episodes: item.currentEpisode ?? 0,
    },
  ];
}

/**
 * Return a new sorted seasons array with the given season's episode count updated or added.
 */
export function upsertSeasonCount(seasons, seasonNum, episodesNum) {
  const map = new Map();
  for (const s of seasons || []) {
    map.set(Number(s.season), Number(s.episodes));
  }
  map.set(Number(seasonNum), Number(episodesNum));

  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([season, episodes]) => ({ season, episodes }));
}
