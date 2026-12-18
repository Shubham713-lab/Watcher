import { useState } from 'react';
import { FolderPlus, Pencil, Trash2, X } from 'lucide-react';

const PRESET_SUGGESTIONS = ['Marvel Universe', 'DC Universe', 'Star Wars', 'Studio Ghibli'];

export function SectionModal({ sections, onClose, onCreate, onRename, onDelete }) {
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    setBusy(true);
    try {
      await onCreate(name.trim());
      setName('');
    } catch (err) {
      setError(err.message || 'Could not create section');
    } finally {
      setBusy(false);
    }
  }

  async function handleRename(id) {
    if (!editingName.trim()) return;
    setError('');
    setBusy(true);
    try {
      await onRename(id, editingName.trim());
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      setError(err.message || 'Could not rename section');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(section) {
    if (!window.confirm(`Delete section "${section.name}"? Your movies & series inside it will stay in your list.`)) {
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onDelete(section._id);
    } catch (err) {
      setError(err.message || 'Could not delete section');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Custom Sections</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="muted small section-help">
          Group multi-part movies or universes together (for example, Marvel Universe).
        </p>

        <form onSubmit={handleCreate} className="inline-create-form">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Marvel Universe, Harry Potter..."
            maxLength={60}
            autoFocus
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            <FolderPlus size={15} /> Add
          </button>
        </form>

        <div className="suggestion-chips">
          {PRESET_SUGGESTIONS.filter(
            (s) => !sections.some((sec) => sec.name.toLowerCase() === s.toLowerCase())
          ).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="chip-btn"
              onClick={() => setName(suggestion)}
            >
              + {suggestion}
            </button>
          ))}
        </div>

        {error && <p className="error-banner">{error}</p>}

        <div className="section-list">
          {sections.length === 0 ? (
            <p className="muted small">No custom sections yet.</p>
          ) : (
            sections.map((section) => (
              <div key={section._id} className="section-list-row">
                {editingId === section._id ? (
                  <div className="section-edit-row">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      maxLength={60}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-xs"
                      disabled={busy}
                      onClick={() => handleRename(section._id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="section-list-name">{section.name}</span>
                    <div className="card-icon-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Rename ${section.name}`}
                        onClick={() => {
                          setEditingId(section._id);
                          setEditingName(section.name);
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete ${section.name}`}
                        onClick={() => handleDelete(section)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
