import { useCallback, useEffect, useMemo, useState } from 'react';
import { Film, Folder, FolderPlus, LogOut, Plus, Search, Sparkles, Tv } from 'lucide-react';
import { authApi, getToken, itemsApi, sectionsApi, setToken } from './api.js';
import { AuthForm } from './components/AuthForm.jsx';
import { ItemCard } from './components/ItemCard.jsx';
import { ItemModal } from './components/ItemModal.jsx';
import { SectionModal } from './components/SectionModal.jsx';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'watching', label: 'Watching' },
  { id: 'watched', label: 'Watched' },
  { id: 'plan_to_watch', label: 'Plan to Watch' },
];

const BUILTIN_SECTIONS = [
  { id: 'all', label: 'All', Icon: null },
  { id: 'type:movie', label: 'Movies', Icon: Film },
  { id: 'type:series', label: 'Series', Icon: Tv },
  { id: 'type:anime', label: 'Anime', Icon: Sparkles },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [items, setItems] = useState([]);
  const [sections, setSections] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [error, setError] = useState('');

  const [activeSection, setActiveSection] = useState('all');
  const [activeTab, setActiveTab] = useState('watching');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);

  const loadLibrary = useCallback(async () => {
    setLoadingItems(true);
    setError('');
    try {
      const [itemsData, sectionsData] = await Promise.all([
        itemsApi.list(),
        sectionsApi.list(),
      ]);
      setItems(itemsData.items || []);
      setSections(sectionsData.sections || []);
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
      loadLibrary();
    } else {
      setItems([]);
      setSections([]);
    }
  }, [user, loadLibrary]);

  function handleLogout() {
    setToken(null);
    setUser(null);
    setItems([]);
    setSections([]);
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

  async function handleCreateSection(name) {
    const { section } = await sectionsApi.create({ name });
    setSections((prev) => [...prev, section]);
    return section;
  }

  async function handleRenameSection(id, name) {
    const { section } = await sectionsApi.update(id, { name });
    setSections((prev) => prev.map((s) => (s._id === section._id ? section : s)));
  }

  async function handleDeleteSection(id) {
    await sectionsApi.remove(id);
    setSections((prev) => prev.filter((s) => s._id !== id));
    setItems((prev) =>
      prev.map((it) => (it.sectionId === id ? { ...it, sectionId: null } : it))
    );
    if (activeSection === `section:${id}`) {
      setActiveSection('all');
    }
  }

  const sectionNameById = useMemo(() => {
    const map = new Map();
    for (const sec of sections) {
      map.set(sec._id, sec.name);
    }
    return map;
  }, [sections]);

  const sectionCounts = useMemo(() => {
    const next = {
      all: items.length,
      'type:movie': 0,
      'type:series': 0,
      'type:anime': 0,
    };
    for (const sec of sections) {
      next[`section:${sec._id}`] = 0;
    }
    for (const item of items) {
      if (next[`type:${item.type}`] !== undefined) {
        next[`type:${item.type}`] += 1;
      }
      if (item.sectionId && next[`section:${item.sectionId}`] !== undefined) {
        next[`section:${item.sectionId}`] += 1;
      }
    }
    return next;
  }, [items, sections]);

  const sectionItems = useMemo(() => {
    if (activeSection === 'all') return items;
    if (activeSection.startsWith('type:')) {
      const targetType = activeSection.slice(5);
      return items.filter((item) => item.type === targetType);
    }
    if (activeSection.startsWith('section:')) {
      const targetId = activeSection.slice(8);
      return items
        .filter((item) => item.sectionId === targetId)
        .sort((a, b) => {
          const ap = a.partNumber ?? Number.MAX_SAFE_INTEGER;
          const bp = b.partNumber ?? Number.MAX_SAFE_INTEGER;
          if (ap !== bp) return ap - bp;
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        });
    }
    return items;
  }, [items, activeSection]);

  const statusCounts = useMemo(() => {
    const next = { all: sectionItems.length, watching: 0, watched: 0, plan_to_watch: 0 };
    for (const item of sectionItems) {
      if (next[item.status] !== undefined) {
        next[item.status] += 1;
      }
    }
    return next;
  }, [sectionItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionItems.filter((item) => {
      if (activeTab !== 'all' && item.status !== activeTab) return false;
      if (q) {
        const secName = item.sectionId ? sectionNameById.get(item.sectionId) || '' : '';
        const hay = `${item.title} ${item.genre || ''} ${secName} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sectionItems, activeTab, searchQuery, sectionNameById]);

  const defaultModalType = activeSection.startsWith('type:')
    ? activeSection.slice(5)
    : 'movie';
  const defaultModalSectionId = activeSection.startsWith('section:')
    ? activeSection.slice(8)
    : '';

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
          <div className="sections-bar" aria-label="Sections">
            {BUILTIN_SECTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`section-pill ${activeSection === id ? 'active' : ''}`}
                onClick={() => setActiveSection(id)}
              >
                {Icon && <Icon size={14} />}
                <span>{label}</span>
                <span className="tab-count">{sectionCounts[id] ?? 0}</span>
              </button>
            ))}

            {sections.map((sec) => {
              const id = `section:${sec._id}`;
              return (
                <button
                  key={sec._id}
                  type="button"
                  className={`section-pill custom ${activeSection === id ? 'active' : ''}`}
                  onClick={() => setActiveSection(id)}
                >
                  <Folder size={14} />
                  <span>{sec.name}</span>
                  <span className="tab-count">{sectionCounts[id] ?? 0}</span>
                </button>
              );
            })}

            <button
              type="button"
              className="section-pill add-section-btn"
              onClick={() => setSectionModalOpen(true)}
            >
              <FolderPlus size={14} />
              <span>{sections.length > 0 ? 'Manage Sections' : 'New Section'}</span>
            </button>
          </div>

          <div className="filters">
            <div className="status-tabs" role="tablist">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  <span className="tab-count">{statusCounts[tab.id]}</span>
                </button>
              ))}
            </div>

            <div className="search-box">
              <Search size={15} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, genre, section, or notes..."
              />
            </div>
          </div>
        </section>

        {error && <p className="error-banner">{error}</p>}

        {loadingItems ? (
          <div className="empty-state">
            <p className="muted">Loading your movies, series &amp; anime...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">
              {sectionItems.length === 0 ? 'Nothing in this section yet' : 'No matching titles'}
            </p>
            <p className="muted">
              {sectionItems.length === 0
                ? 'Add a movie, series, or anime to start tracking here.'
                : 'Try switching status tabs or clearing your search filter.'}
            </p>
            {sectionItems.length === 0 && (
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
            )}
          </div>
        ) : (
          <section className="cards-grid">
            {filteredItems.map((item) => (
              <ItemCard
                key={item._id}
                item={item}
                sectionName={item.sectionId ? sectionNameById.get(item.sectionId) : ''}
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
          sections={sections}
          defaultType={defaultModalType}
          defaultSectionId={defaultModalSectionId}
          defaultStatus={activeTab}
          onClose={() => {
            setModalOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSaveItem}
          onQuickCreateSection={handleCreateSection}
        />
      )}

      {sectionModalOpen && (
        <SectionModal
          sections={sections}
          onClose={() => setSectionModalOpen(false)}
          onCreate={handleCreateSection}
          onRename={handleRenameSection}
          onDelete={handleDeleteSection}
        />
      )}
    </div>
  );
}
