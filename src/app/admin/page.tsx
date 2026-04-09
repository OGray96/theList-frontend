'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentItem, ContentType, User } from '@/types';
import { contentApi, ExternalResult } from '@/lib/api/content';
import { usersApi } from '@/lib/api/users';
import { getGenresForType } from '@/lib/genres';

type Tab = 'content' | 'users';

const TAB_OPTIONS: { value: Tab; label: string }[] = [
  { value: 'content', label: 'Content' },
  { value: 'users', label: 'Users' },
];

const TYPE_OPTIONS = [
  { value: ContentType.MOVIE, label: 'Film' },
  { value: ContentType.TV, label: 'TV Show' },
  { value: ContentType.VIDEO_GAME, label: 'Video Game' },
];

const inputClass =
  'w-full bg-surface border border-outline-variant px-4 py-3 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm';
const labelClass =
  'block font-label uppercase tracking-widest text-xs text-outline mb-2';

interface FormState {
  title: string;
  type: ContentType;
  releaseYear: number;
  genres: string[];
  coverImageUrl: string;
  description: string;
}

const emptyForm = (): FormState => ({
  title: '',
  type: ContentType.MOVIE,
  releaseYear: new Date().getFullYear(),
  genres: [],
  coverImageUrl: '',
  description: '',
});

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>('content');
  const [content, setContent] = useState<ContentItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [externalResults, setExternalResults] = useState<ExternalResult[]>([]);
  const [showExternalDropdown, setShowExternalDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!loading) {
      if (!user) { router.replace('/auth/login'); return; }
      if (!(user as any).isAdmin) { router.replace('/'); return; }
    }
  }, [user, loading, router]);

  useEffect(() => {
    loadContent();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') loadUsers();
  }, [activeTab]);

  // External search for pre-fill
  useEffect(() => {
    if (!form.title.trim() || editingId) {
      setExternalResults([]);
      setShowExternalDropdown(false);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await contentApi.searchExternal(form.title, form.type);
        setExternalResults(results);
        setShowExternalDropdown(results.length > 0);
      } catch {
        setExternalResults([]);
      }
    }, 400);
  }, [form.title, form.type, editingId]);

  const loadContent = async () => {
    const items = await contentApi.search({});
    setContent(items);
  };

  const loadUsers = async () => {
    try {
      const items = await usersApi.getAll();
      setUsers(items);
    } catch {
      setError('Failed to load users');
    }
  };

  const handleToggleCritic = async (u: User) => {
    try {
      const updated = await usersApi.setCritic(u.username, !u.isCritic);
      setUsers((prev) => prev.map((x) => (x.id === updated.user.id ? updated.user : x)));
    } catch (err: any) {
      setError(err.message || 'Failed to update user');
    }
  };

  const applyExternal = (result: ExternalResult) => {
    setForm({
      title: result.title,
      type: result.type,
      releaseYear: result.releaseYear ?? new Date().getFullYear(),
      genres: result.genres,
      coverImageUrl: result.coverImageUrl ?? '',
      description: result.description ?? '',
    });
    setShowExternalDropdown(false);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await contentApi.update(editingId, {
          title: form.title,
          type: form.type,
          releaseYear: form.releaseYear,
          genres: form.genres,
          coverImageUrl: form.coverImageUrl || undefined,
          description: form.description || undefined,
        });
      } else {
        await contentApi.create({
          title: form.title,
          type: form.type,
          releaseYear: form.releaseYear,
          genres: form.genres,
          coverImageUrl: form.coverImageUrl || undefined,
          description: form.description || undefined,
        });
      }
      setForm(emptyForm());
      setEditingId(null);
      await loadContent();
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: ContentItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      type: item.type,
      releaseYear: item.releaseYear,
      genres: item.genres.map((g) => g.name),
      coverImageUrl: item.coverImageUrl ?? '',
      description: item.description ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this content item? All associated reviews will also be deleted.')) return;
    try {
      await contentApi.delete(id);
      await loadContent();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    }
  };

  const toggleGenre = (genre: string) =>
    setForm((f) => ({
      ...f,
      genres: f.genres.includes(genre)
        ? f.genres.filter((g) => g !== genre)
        : [...f.genres, genre],
    }));

  const filteredContent = search.trim()
    ? content.filter((c) =>
        c.title.toLowerCase().includes(search.toLowerCase()),
      )
    : content;

  if (loading || !user) return null;

  const availableGenres = getGenresForType(form.type);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-16">
      <div className="mb-8 border-b border-outline-variant/20 pb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-2 block">
              Admin
            </span>
            <h1 className="text-4xl font-headline italic text-on-surface">
              Dashboard
            </h1>
          </div>
          <span className="font-label uppercase tracking-widest text-xs text-outline">
            {activeTab === 'content' ? `${content.length} items` : `${users.length} users`}
          </span>
        </div>
        <div className="flex gap-1">
          {TAB_OPTIONS.map((t) => (
            <button
              key={t.value}
              onClick={() => setActiveTab(t.value)}
              className={`font-label uppercase tracking-widest text-xs px-5 py-2 border transition-colors ${
                activeTab === t.value
                  ? 'bg-primary border-primary text-on-primary'
                  : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-error/10 border border-error/30 text-error px-4 py-3 mb-8 text-sm font-label">
          {error}
        </div>
      )}

      {activeTab === 'users' && (
        <section>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant/20">
                <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4">User</th>
                <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4 hidden md:table-cell">Username</th>
                <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4 hidden md:table-cell">Joined</th>
                <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4">Critic</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-outline-variant/10 hover:bg-surface-container transition-colors">
                  <td className="py-3 pr-4">
                    <div>
                      <p className="text-on-surface">{u.displayName}</p>
                      {u.isAdmin && (
                        <span className="text-primary font-label uppercase tracking-widest text-xs">Admin</span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-outline font-label text-xs hidden md:table-cell">
                    @{u.username}
                  </td>
                  <td className="py-3 pr-4 text-outline text-xs hidden md:table-cell">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`font-label uppercase tracking-widest text-xs ${u.isCritic ? 'text-primary' : 'text-outline'}`}>
                      {u.isCritic ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleToggleCritic(u)}
                      className={`font-label uppercase tracking-widest text-xs transition-colors ${
                        u.isCritic
                          ? 'text-outline hover:text-error'
                          : 'text-outline hover:text-primary'
                      }`}
                    >
                      {u.isCritic ? 'Revoke Critic' : 'Make Critic'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div className="py-16 text-center text-outline font-label uppercase tracking-widest text-xs">
              No users found.
            </div>
          )}
        </section>
      )}

      {activeTab === 'content' && <>
      {/* Add / Edit form */}
      <section className="mb-16 bg-surface-container p-8">
        <h2 className="font-label uppercase tracking-widest text-xs text-outline mb-6">
          {editingId ? 'Editing content' : 'Add new content'}
        </h2>

        <div className="space-y-6">
          {/* Title with external search */}
          <div>
            <label className={labelClass}>Title</label>
            <div className="relative">
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Search by title to auto-fill from TMDB / RAWG..."
                className={inputClass}
                autoComplete="off"
              />
              {showExternalDropdown && (
                <div className="absolute z-20 top-full left-0 right-0 bg-surface-container-high border border-outline-variant shadow-2xl max-h-72 overflow-y-auto">
                  {externalResults.map((result, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => applyExternal(result)}
                      className="w-full text-left px-4 py-3 hover:bg-surface-container-highest transition-colors border-b border-outline-variant/10 last:border-0 flex items-center gap-3"
                    >
                      {result.coverImageUrl && (
                        <img
                          src={result.coverImageUrl}
                          alt=""
                          className="w-8 h-12 object-cover shrink-0 opacity-80"
                        />
                      )}
                      <div>
                        <p className="text-on-surface font-medium">{result.title}</p>
                        <p className="text-outline text-xs font-label uppercase tracking-widest">
                          {result.releaseYear ?? '—'} · {result.genres.slice(0, 3).join(', ')}
                        </p>
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowExternalDropdown(false)}
                    className="w-full text-left px-4 py-2 text-xs font-label uppercase tracking-widest text-outline hover:text-primary transition-colors"
                  >
                    × Close
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Type</label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, type: e.target.value as ContentType, genres: [] }))
                }
                className={`${inputClass} appearance-none cursor-pointer`}
              >
                {TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Release Year</label>
              <input
                type="number"
                value={form.releaseYear}
                onChange={(e) =>
                  setForm((f) => ({ ...f, releaseYear: parseInt(e.target.value) }))
                }
                min={1888}
                max={new Date().getFullYear() + 5}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Genres</label>
            <div className="flex flex-wrap gap-2">
              {availableGenres.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => toggleGenre(genre)}
                  className={`px-3 py-1.5 text-xs font-label uppercase tracking-widest border transition-colors ${
                    form.genres.includes(genre)
                      ? 'bg-primary border-primary text-on-primary'
                      : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Cover Image URL</label>
              <input
                type="url"
                value={form.coverImageUrl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, coverImageUrl: e.target.value }))
                }
                placeholder="https://..."
                className={inputClass}
              />
            </div>
            {form.coverImageUrl && (
              <div className="flex items-end pb-1">
                <img
                  src={form.coverImageUrl}
                  alt="Preview"
                  className="h-24 w-16 object-cover opacity-80"
                />
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={3}
              placeholder="Optional synopsis or description..."
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="flex items-center gap-4 pt-2">
            <button
              onClick={handleSave}
              disabled={saving || !form.title.trim()}
              className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-8 py-3 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
            >
              {saving ? 'Saving...' : editingId ? 'Update' : 'Add Content'}
            </button>
            {editingId && (
              <button
                onClick={() => { setEditingId(null); setForm(emptyForm()); }}
                className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors"
              >
                Cancel edit
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Content library */}
      <section>
        <div className="flex items-center gap-4 mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter library..."
            className="bg-surface border border-outline-variant px-4 py-2 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm w-64"
          />
          <span className="text-xs font-label uppercase tracking-widest text-outline">
            {filteredContent.length} results
          </span>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-outline-variant/20">
              <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4">
                Title
              </th>
              <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4 hidden md:table-cell">
                Type
              </th>
              <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4 hidden md:table-cell">
                Year
              </th>
              <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 hidden lg:table-cell">
                Genres
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filteredContent.map((item) => (
              <tr key={item.id} className="border-b border-outline-variant/10 hover:bg-surface-container transition-colors">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    {item.coverImageUrl && (
                      <img
                        src={item.coverImageUrl}
                        alt=""
                        className="w-6 h-9 object-cover opacity-70 shrink-0"
                      />
                    )}
                    <span className="text-on-surface-variant">{item.title}</span>
                  </div>
                </td>
                <td className="py-3 pr-4 text-outline font-label text-xs uppercase tracking-widest hidden md:table-cell">
                  {item.type}
                </td>
                <td className="py-3 pr-4 text-outline hidden md:table-cell">
                  {item.releaseYear}
                </td>
                <td className="py-3 text-outline text-xs hidden lg:table-cell">
                  {item.genres.map((g) => g.name).join(', ')}
                </td>
                <td className="py-3 text-right">
                  <div className="flex items-center justify-end gap-4">
                    <button
                      onClick={() => handleEdit(item)}
                      className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="font-label uppercase tracking-widest text-xs text-outline hover:text-error transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredContent.length === 0 && (
          <div className="py-16 text-center text-outline font-label uppercase tracking-widest text-xs">
            No content in library yet.
          </div>
        )}
      </section>
      </>}
    </div>
  );
}
