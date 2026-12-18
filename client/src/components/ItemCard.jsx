import { Check, Edit3, Film, Plus, Star, Trash2, Tv } from 'lucide-react';

const STATUS_LABELS = {
  watching: 'Watching',
  watched: 'Watched',
  plan_to_watch: 'Plan to Watch',
};

export function ItemCard({ item, onEdit, onDelete, onQuickUpdate }) {
  const isSeries = item.type === 'series';

  return (
    <article className="watch-card">
      <div className="card-top">
        <div className="card-badges">
          <span className={`badge badge-type ${item.type}`}>
            {isSeries ? <Tv size={13} /> : <Film size={13} />}
            {isSeries ? 'Series' : 'Movie'}
          </span>
          <span className={`badge badge-status ${item.status}`}>
            {STATUS_LABELS[item.status]}
          </span>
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

      {isSeries && (
        <div className="series-progress">
          <span>
            Season <strong>{item.currentSeason ?? 1}</strong> · Episode{' '}
            <strong>{item.currentEpisode ?? 0}</strong>
          </span>
          <div className="progress-actions">
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                onQuickUpdate(item._id, {
                  currentEpisode: (item.currentEpisode ?? 0) + 1,
                })
              }
              title="Next episode"
            >
              <Plus size={13} /> Ep
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() =>
                onQuickUpdate(item._id, {
                  currentSeason: (item.currentSeason ?? 1) + 1,
                  currentEpisode: 1,
                })
              }
              title="Next season"
            >
              <Plus size={13} /> Season
            </button>
          </div>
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

        {item.status !== 'watched' && (
          <button
            type="button"
            className="btn btn-subtle"
            onClick={() => onQuickUpdate(item._id, { status: 'watched' })}
          >
            <Check size={14} /> Mark Watched
          </button>
        )}
      </div>
    </article>
  );
}
