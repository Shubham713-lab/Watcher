import { useEffect, useState } from 'react';
import { FolderPlus, Plus, Star, Trash2, X } from 'lucide-react';
import {
  getNormalizedSeasons,
  isEpisodicType,
  upsertSeasonCount,
} from '../utils/seasons.js';

const EMPTY_FORM = {
  title: '',
  type: 'movie',
  status: 'watching',
  sectionId: '',
  partNumber: '',
  currentSeason: 1,
  currentEpisode: 1,
  seasons: [{ season: 1, episodes: 1 }],
  rating: null,
  genre: '',
  notes: '',
};

export function ItemModal({
  item,
  sections,
  defaultType,
  defaultSectionId,
  defaultStatus,
  onClose,
  onSave,
  onQuickCreateSection,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [creatingSection, setCreatingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      const episodic = isEpisodicType(item.type);
      setForm({
        title: item.title || '',
        type: item.type || 'movie',
        status: item.status || 'watching',
        sectionId: item.sectionId || '',
        partNumber: item.partNumber ?? '',
        currentSeason: item.currentSeason ?? 1,
        currentEpisode: item.currentEpisode ?? 1,
        seasons: episodic ? getNormalizedSeasons(item) : [{ season: 1, episodes: 1 }],
        rating: item.rating ?? null,
        genre: item.genre || '',
        notes: item.notes || '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        type: defaultType || 'movie',
        sectionId: defaultSectionId || '',
        status: defaultStatus && defaultStatus !== 'all' ? defaultStatus : 'watching',
      });
    }
  }, [item, defaultType, defaultSectionId, defaultStatus]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleCurrentChange(seasonVal, episodeVal) {
    const season = Math.max(1, Number(seasonVal) || 1);
    const episode = Math.max(0, Number(episodeVal) || 0);
    setForm((prev) => ({
      ...prev,
      currentSeason: season,
      currentEpisode: episode,
      seasons: upsertSeasonCount(prev.seasons, season, episode),
    }));
  }

  function handleSeasonEpisodesChange(seasonNum, episodesVal) {
    const episodes = Math.max(0, Number(episodesVal) || 0);
    setForm((prev) => ({
      ...prev,
      seasons: upsertSeasonCount(prev.seasons, seasonNum, episodes),
      currentEpisode:
        Number(prev.currentSeason) === seasonNum ? episodes : prev.currentEpisode,
    }));
  }

  function handleAddSeasonRow() {
    setForm((prev) => {
      const maxSeason = prev.seasons.reduce((m, s) => Math.max(m, s.season), 0);
      const nextSeason = maxSeason + 1;
      return {
        ...prev,
        seasons: upsertSeasonCount(prev.seasons, nextSeason, 0),
      };
    });
  }

  function handleRemoveSeasonRow(seasonNum) {
    setForm((prev) => ({
      ...prev,
      seasons: prev.seasons.filter((s) => s.season !== seasonNum),
    }));
  }

  async function handleQuickSectionSubmit() {
    if (!newSectionName.trim()) return;
    setError('');
    try {
      const created = await onQuickCreateSection(newSectionName.trim());
      setForm((prev) => ({ ...prev, sectionId: created._id }));
      setNewSectionName('');
      setCreatingSection(false);
    } catch (err) {
      setError(err.message || 'Could not create section');
    }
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
        sectionId: form.sectionId || null,
        partNumber: form.partNumber === '' ? null : Number(form.partNumber),
        genre: form.genre.trim(),
        notes: form.notes.trim(),
        rating: form.rating,
      };

      if (isEpisodicType(form.type)) {
        const curSeason = Math.max(1, Number(form.currentSeason) || 1);
        const curEp = Math.max(0, Number(form.currentEpisode) || 0);
        payload.currentSeason = curSeason;
        payload.currentEpisode = curEp;
        payload.seasons =
          form.seasons.length > 0
            ? form.seasons
            : [{ season: curSeason, episodes: curEp }];
      }

      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save title');
    } finally {
      setSaving(false);
    }
  }

  const episodic = isEpisodicType(form.type);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{item ? 'Edit Title' : 'Add Movie, Series, or Anime'}</h2>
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
              placeholder="e.g., Attack on Titan, Iron Man, Severance"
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
                <option value="anime">Anime</option>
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

          <div className="field-row">
            <div className="field">
              <div className="field-label-row">
                <span>Custom Section (optional)</span>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setCreatingSection((v) => !v)}
                >
                  <FolderPlus size={13} /> {creatingSection ? 'Cancel' : 'New Section'}
                </button>
              </div>

              {creatingSection ? (
                <div className="inline-create-form compact">
                  <input
                    type="text"
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder="e.g., Marvel Universe"
                    maxLength={60}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={handleQuickSectionSubmit}
                    disabled={!newSectionName.trim()}
                  >
                    Create
                  </button>
                </div>
              ) : (
                <select
                  value={form.sectionId}
                  onChange={(e) => updateField('sectionId', e.target.value)}
                >
                  <option value="">None</option>
                  {sections.map((sec) => (
                    <option key={sec._id} value={sec._id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <label className="field">
              <span>Part # (optional)</span>
              <input
                type="number"
                min={1}
                value={form.partNumber}
                onChange={(e) => updateField('partNumber', e.target.value)}
                placeholder="e.g., 1, 2, 3"
              />
            </label>
          </div>

          {episodic && (
            <div className="seasons-editor">
              <div className="field-row">
                <label className="field">
                  <span>Current Season</span>
                  <input
                    type="number"
                    min={1}
                    value={form.currentSeason}
                    onChange={(e) =>
                      handleCurrentChange(e.target.value, form.currentEpisode)
                    }
                  />
                </label>

                <label className="field">
                  <span>Current Episode</span>
                  <input
                    type="number"
                    min={0}
                    value={form.currentEpisode}
                    onChange={(e) =>
                      handleCurrentChange(form.currentSeason, e.target.value)
                    }
                  />
                </label>
              </div>

              <div className="seasons-breakdown">
                <div className="field-label-row">
                  <span>Episodes per Season (e.g. S01 - 12, S02 - 13)</span>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={handleAddSeasonRow}
                  >
                    <Plus size={12} /> Add Season
                  </button>
                </div>

                <div className="season-rows">
                  {form.seasons.map((s) => (
                    <div key={s.season} className="season-input-chip">
                      <span className="season-code">
                        S{String(s.season).padStart(2, '0')} -
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={s.episodes}
                        onChange={(e) =>
                          handleSeasonEpisodesChange(s.season, e.target.value)
                        }
                        aria-label={`Season ${s.season} episodes`}
                      />
                      {form.seasons.length > 1 && (
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => handleRemoveSeasonRow(s.season)}
                          aria-label={`Remove season ${s.season}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="field-row">
            <label className="field">
              <span>Genre (optional)</span>
              <input
                type="text"
                value={form.genre}
                onChange={(e) => updateField('genre', e.target.value)}
                placeholder="Shonen, Sci-Fi, Thriller..."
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
              rows={2}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Where you left off, next season info, or thoughts..."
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
