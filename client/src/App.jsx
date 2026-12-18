import { useCallback, useEffect, useMemo, useState } from 'react';
import { Film, LogOut, Plus, Search } from 'lucide-react';
import { authApi, getToken, itemsApi, setToken } from './api.js';
import { AuthForm } from './components/AuthForm.jsx';
import { ItemCard } from './components/ItemCard.jsx';
import { ItemModal } from './components/ItemModal.jsx';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'watching', label: 'Watching' },
  { id: 'watched', label: 'Watched' },
  { id: 'plan_to_watch', label: 'Plan to Watch' },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('watching');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    setError('');
    try {
      const data = await itemsApi.list();
      setItems(data.items || []);
    } catch (err) {
      if (err.status === 401) {
        setToken(null);
        setUser(null);
      } else {
        setError(err.message || 'Failed to load your watchlist');
      }
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    async function restoreSession() {
      if (!getToken()) {
        setCheckingAuth(false);
        return;
      }
      try {
        const data = await authApi.me();
        setUser(data.user);
      } catch {
        setToken(null);
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    }
    restoreSession();
  }, []);

  useEffect(() => {
    if (user) {
      loadItems();
    } else {
      setItems([]);
    }
  }, [user, loadItems]);

  function handleLogout() {
    setToken(null);
    setUser(null);
    setItems([]);
  }

  async function handleSaveItem(payload) {
    if (editingItem) {
      const { item } = await itemsApi.update(editingItem._id, payload);
      setItems((prev) => prev.map((it) => (it._id === item._id ? item : it)));
    } else {
      const { item } = await itemsApi.create(payload);
      setItems((prev) => [item, ...prev]);
    }
  }

  async function handleQuickUpdate(id, patch) {
    setError('');
    try {
      const { item } = await itemsApi.update(id, patch);
      setItems((prev) => prev.map((it) => (it._id === item._id ? item : it)));
    } catch (err) {
      setError(err.message || 'Could not update item');
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Remove "${item.title}" from your list?`)) return;
    setError('');
    try {
      await itemsApi.remove(item._id);
      setItems((prev) => prev.filter((it) => it._id !== item._id));
    } catch (err) {
      setError(err.message || 'Could not delete item');
    }
  }

  const counts = useMemo(() => {
    const next = { all: items.length, watching: 0, watched: 0, plan_to_watch: 0 };
    for (const item of items) {
      if (next[item.status] !== undefined) {
        next[item.status] += 1;
      }
    }
    return next;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab !== 'all' && item.status !== activeTab) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.genre || ''} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeTab, typeFilter, searchQuery]);

  if (checkingAuth) {
    return (
      <div className="center-screen">
        <p className="muted">Loading Watcher...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthenticated={setUser} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand-icon">
            <Film size={20} />
          </span>
          <div>
            <h1>Watcher</h1>
            <span className="muted small">Signed in as {user.name}</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Add Title
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </header>

      <main className="main-content">
        <section className="toolbar">
          <div className="status-tabs" role="tablist">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                <span className="tab-count">{counts[tab.id]}</span>
              </button>
            ))}
          </div>

          <div className="filters">
            <div className="search-box">
              <Search size={15} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, genre, or notes..."
              />
            </div>

            <div className="type-pills">
              {[
                { id: 'all', label: 'All' },
                { id: 'movie', label: 'Movies' },
                { id: 'series', label: 'Series' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`pill-btn ${typeFilter === opt.id ? 'active' : ''}`}
                  onClick={() => setTypeFilter(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && <p className="error-banner">{error}</p>}

        {loadingItems ? (
          <div className="empty-state">
            <p className="muted">Loading your movies &amp; series...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">
              {items.length === 0 ? 'Your list is empty' : 'No matching titles'}
            </p>
            <p className="muted">
              {items.length === 0
                ? 'Add a movie or series you are watching or have watched.'
                : 'Try switching tabs or clearing your search filter.'}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={16} /> Add First Title
              </button>
            )}
          </div>
        ) : (
          <section className="cards-grid">
            {filteredItems.map((item) => (
              <ItemCard
                key={item._id}
                item={item}
                onEdit={(it) => {
                  setEditingItem(it);
                  setModalOpen(true);
                }}
                onDelete={handleDelete}
                onQuickUpdate={handleQuickUpdate}
              />
            ))}
          </section>
        )}
      </main>

      {modalOpen && (
        <ItemModal
          item={editingItem}
          defaultStatus={activeTab}
          onClose={() => {
            setModalOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSaveItem}
        />
      )}
    </div>
  );
}
