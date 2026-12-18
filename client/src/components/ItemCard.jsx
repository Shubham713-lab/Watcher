import { Check, Edit3, Film, Folder, Play, Plus, Sparkles, Star, Trash2, Tv } from 'lucide-react';
import {
  formatSeasonTag,
  getNormalizedSeasons,
  isEpisodicType,
  upsertSeasonCount,
} from '../utils/seasons.js';

const STATUS_LABELS = {
  watching: 'Watching',
  watched: 'Watched',
  plan_to_watch: 'Plan to Watch',
};

const TYPE_META = {
  movie: { label: 'Movie', Icon: Film },
  series: { label: 'Series', Icon: Tv },
  anime: { label: 'Anime', Icon: Sparkles },
};

export function ItemCard({ item, sectionName, onEdit, onDelete, onQuickUpdate }) {
  const isEpisodic = isEpisodicType(item.type);
  const { label: typeLabel, Icon: TypeIcon } = TYPE_META[item.type] || TYPE_META.movie;

  const seasons = isEpisodic ? getNormalizedSeasons(item) : [];
  const currentSeason = item.currentSeason ?? 1;
  const currentEpisode = item.currentEpisode ?? 0;
  const maxSeason = seasons.reduce((max, s) => Math.max(max, s.season), currentSeason);
  const totalEpisodes = seasons.reduce((sum, s) => sum + s.episodes, 0);

  function handleIncrementEpisode() {
    const nextEp = currentEpisode + 1;
    const nextSeasons = upsertSeasonCount(seasons, currentSeason, nextEp);
    onQuickUpdate(item._id, {
      currentEpisode: nextEp,
      seasons: nextSeasons,
    });
  }

  function handleNextSeason(moveToWatching = false) {
    const nextSeason = maxSeason + 1;
    const nextSeasons = upsertSeasonCount(seasons, nextSeason, 1);
    const patch = {
      currentSeason: nextSeason,
      currentEpisode: 1,
      seasons: nextSeasons,
    };
    if (moveToWatching) {
      patch.status = 'watching';
    }
    onQuickUpdate(item._id, patch);
  }

  return (
    <article className="watch-card">
      <div className="card-top">
        <div className="card-badges">
          <span className={`badge badge-type ${item.type}`}>
            <TypeIcon size={13} />
            {typeLabel}
          </span>
          <span className={`badge badge-status ${item.status}`}>
            {STATUS_LABELS[item.status]}
          </span>
          {sectionName && (
            <span className="badge badge-section">
              <Folder size={12} />
              {sectionName}
              {item.partNumber ? ` · Part ${item.partNumber}` : ''}
            </span>
          )}
          {!sectionName && item.partNumber && (
            <span className="badge badge-section">Part {item.partNumber}</span>
          )}
          {item.genre && <span className="badge badge-genre">{item.genre}</span>}
        </div>

        <div className="card-icon-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(item)}
            title="Edit"
            aria-label={`Edit ${item.title}`}
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn danger"
            onClick={() => onDelete(item)}
            title="Delete"
            aria-label={`Delete ${item.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <h3 className="card-title">{item.title}</h3>

      {isEpisodic && (
        <div className="episodic-box">
          <div className="series-progress">
            <span>
              Season <strong>{currentSeason}</strong> · Episode <strong>{currentEpisode}</strong>
            </span>
            <div className="progress-actions">
              <button
                type="button"
                className="chip-btn"
                onClick={handleIncrementEpisode}
                title="Add episode to current season"
              >
                <Plus size={13} /> Ep
              </button>
              <button
                type="button"
                className="chip-btn"
                onClick={() => handleNextSeason(false)}
                title="Start next season"
              >
                <Plus size={13} /> Season
              </button>
            </div>
          </div>

          {seasons.length > 0 && (
            <div className="season-counts" aria-label="Episodes per season">
              {seasons.map((s) => (
                <span
                  key={s.season}
                  className={`season-pill ${s.season === currentSeason ? 'active' : ''}`}
                >
                  {formatSeasonTag(s.season, s.episodes)}
                </span>
              ))}
              {seasons.length > 1 && (
                <span className="season-total">{totalEpisodes} total</span>
              )}
            </div>
          )}
        </div>
      )}

      {item.rating && (
        <div className="card-rating" aria-label={`Rated ${item.rating} out of 5`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={14}
              className={star <= item.rating ? 'star-on' : 'star-off'}
              fill={star <= item.rating ? 'currentColor' : 'none'}
            />
          ))}
        </div>
      )}

      {item.notes && <p className="card-notes">{item.notes}</p>}

      <div className="card-footer">
        <select
          className="status-select"
          value={item.status}
          onChange={(e) => onQuickUpdate(item._id, { status: e.target.value })}
          aria-label={`Change status for ${item.title}`}
        >
          <option value="watching">Watching</option>
          <option value="watched">Watched</option>
          <option value="plan_to_watch">Plan to Watch</option>
        </select>

        <div className="footer-actions">
          {item.status === 'watched' ? (
            <>
              <button
                type="button"
                className="btn btn-subtle"
                onClick={() => onQuickUpdate(item._id, { status: 'watching' })}
                title="Move back to Watching"
              >
                <Play size={13} /> Watching
              </button>
              {isEpisodic && (
                <button
                  type="button"
                  className="btn btn-subtle accent"
                  onClick={() => handleNextSeason(true)}
                  title="New season released? Start next season in Watching"
                >
                  <Plus size={13} /> New Season
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              className="btn btn-subtle"
              onClick={() => onQuickUpdate(item._id, { status: 'watched' })}
            >
              <Check size={14} /> Mark Watched
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
