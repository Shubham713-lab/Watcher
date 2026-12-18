import { useEffect, useState } from 'react';
import { Star, X } from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  type: 'movie',
  status: 'watching',
  currentSeason: 1,
  currentEpisode: 1,
  rating: null,
  genre: '',
  notes: '',
};

export function ItemModal({ item, defaultStatus, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setForm({
        title: item.title || '',
        type: item.type || 'movie',
        status: item.status || 'watching',
        currentSeason: item.currentSeason ?? 1,
        currentEpisode: item.currentEpisode ?? 1,
        rating: item.rating ?? null,
        genre: item.genre || '',
        notes: item.notes || '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        status: defaultStatus && defaultStatus !== 'all' ? defaultStatus : 'watching',
      });
    }
  }, [item, defaultStatus]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        type: form.type,
        status: form.status,
        genre: form.genre.trim(),
        notes: form.notes.trim(),
        rating: form.rating,
      };

      if (form.type === 'series') {
        payload.currentSeason = Number(form.currentSeason) || 1;
        payload.currentEpisode = Number(form.currentEpisode) || 0;
      }

      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save title');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{item ? 'Edit Title' : 'Add Movie or Series'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <label className="field">
            <span>Title *</span>
            <input
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Severance, Interstellar"
              required
              autoFocus
            />
          </label>

          <div className="field-row">
            <label className="field">
              <span>Type</span>
              <select value={form.type} onChange={(e) => updateField('type', e.target.value)}>
                <option value="movie">Movie</option>
                <option value="series">Series</option>
              </select>
            </label>

            <label className="field">
              <span>Status</span>
              <select value={form.status} onChange={(e) => updateField('status', e.target.value)}>
                <option value="watching">Watching</option>
                <option value="watched">Watched</option>
                <option value="plan_to_watch">Plan to Watch</option>
              </select>
            </label>
          </div>

          {form.type === 'series' && (
            <div className="field-row">
              <label className="field">
                <span>Season</span>
                <input
                  type="number"
                  min={1}
                  value={form.currentSeason}
                  onChange={(e) => updateField('currentSeason', e.target.value)}
                />
              </label>

              <label className="field">
                <span>Episode</span>
                <input
                  type="number"
                  min={0}
                  value={form.currentEpisode}
                  onChange={(e) => updateField('currentEpisode', e.target.value)}
                />
              </label>
            </div>
          )}

          <div className="field-row">
            <label className="field">
              <span>Genre (optional)</span>
              <input
                type="text"
                value={form.genre}
                onChange={(e) => updateField('genre', e.target.value)}
                placeholder="Sci-Fi, Thriller, Comedy..."
              />
            </label>

            <div className="field">
              <span>Rating (optional)</span>
              <div className="star-picker">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${form.rating >= star ? 'filled' : ''}`}
                    onClick={() => updateField('rating', form.rating === star ? null : star)}
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star size={18} fill={form.rating >= star ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="field">
            <span>Notes (optional)</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Where you left off, thoughts, or who recommended it..."
            />
          </label>

          {error && <p className="error-banner">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : item ? 'Save Changes' : 'Add to List'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
