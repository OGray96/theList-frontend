'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentItem, ContentType, User } from '@/types';
import { contentApi, ExternalResult } from '@/lib/api/content';
import { usersApi } from '@/lib/api/users';
import { getGenresForType } from '@/lib/genres';

type Tab = 'content' | 'users' | 'import' | 'seed';

const TAB_OPTIONS: { value: Tab; label: string }[] = [
  { value: 'content', label: 'Content' },
  { value: 'users', label: 'Users' },
  { value: 'import', label: 'Import' },
  { value: 'seed', label: 'Seed' },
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

  // Import state
  const [importRows, setImportRows] = useState<{ title: string; type: ContentType; year: number }[]>([]);
  const [importStatus, setImportStatus] = useState<'idle' | 'preview' | 'running' | 'done'>('idle');
  const [importProgress, setImportProgress] = useState(0);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  // Seed state
  const [seedStatus, setSeedStatus] = useState<any>(null);
  const [seedRunning, setSeedRunning] = useState(false);
  const [seedResult, setSeedResult] = useState<any>(null);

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
    if (activeTab === 'seed') loadSeedStatus();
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

  const loadSeedStatus = async () => {
    try {
      const data = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/seed/status`, { credentials: 'include' });
      setSeedStatus(await data.json());
    } catch { /* ignore */ }
  };

  const runSeedBatch = async () => {
    setSeedRunning(true);
    setSeedResult(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/seed/run`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setSeedResult(data);
      await loadSeedStatus();
    } catch {
      setSeedResult({ error: 'Batch failed' });
    } finally {
      setSeedRunning(false);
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

  const handleToggleFeatured = async (u: User) => {
    try {
      const updated = await usersApi.setFeatured(u.username, !u.isFeatured);
      // Clear isFeatured on all others since only one can be featured
      setUsers((prev) =>
        prev.map((x) =>
          x.id === updated.user.id ? updated.user : { ...x, isFeatured: false },
        ),
      );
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

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      // Skip header row if first cell looks like a label
      const startIdx = /^(title|name)/i.test(lines[0]) ? 1 : 0;
      const typeMap: Record<string, ContentType> = {
        movie: ContentType.MOVIE,
        film: ContentType.MOVIE,
        tv: ContentType.TV,
        'tv show': ContentType.TV,
        tvshow: ContentType.TV,
        show: ContentType.TV,
        series: ContentType.TV,
        game: ContentType.VIDEO_GAME,
        videogame: ContentType.VIDEO_GAME,
        'video game': ContentType.VIDEO_GAME,
      };
      const rows: { title: string; type: ContentType; year: number }[] = [];
      const errs: string[] = [];
      for (let i = startIdx; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
        const [rawTitle, rawType, rawYear] = cols;
        if (!rawTitle) continue;
        const resolvedType = typeMap[rawType?.toLowerCase()];
        if (!resolvedType) {
          errs.push(`Row ${i + 1}: unrecognised type "${rawType}" — use Movie, TV, or Game`);
          continue;
        }
        const year = parseInt(rawYear);
        if (!year || year < 1888 || year > new Date().getFullYear() + 5) {
          errs.push(`Row ${i + 1}: invalid year "${rawYear}"`);
          continue;
        }
        rows.push({ title: rawTitle, type: resolvedType, year });
      }
      setImportRows(rows);
      setImportErrors(errs);
      setImportStatus('preview');
      setImportProgress(0);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const runImport = async () => {
    setImportStatus('running');
    setImportProgress(0);
    const errs: string[] = [...importErrors];
    for (let i = 0; i < importRows.length; i++) {
      const row = importRows[i];
      try {
        await contentApi.create({
          title: row.title,
          type: row.type,
          releaseYear: row.year,
          genres: [],
        });
      } catch (err: any) {
        errs.push(`"${row.title}": ${err.message || 'failed'}`);
      }
      setImportProgress(i + 1);
    }
    setImportErrors(errs);
    setImportStatus('done');
    await loadContent();
  };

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
                <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 pr-4 hidden lg:table-cell">Featured</th>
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
                  <td className="py-3 pr-4 hidden lg:table-cell">
                    <span className={`font-label uppercase tracking-widest text-xs ${u.isFeatured ? 'text-secondary' : 'text-outline'}`}>
                      {u.isFeatured ? 'Featured' : '—'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-4">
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
                      <button
                        onClick={() => handleToggleFeatured(u)}
                        className={`font-label uppercase tracking-widest text-xs transition-colors ${
                          u.isFeatured
                            ? 'text-secondary hover:text-error'
                            : 'text-outline hover:text-secondary'
                        }`}
                      >
                        {u.isFeatured ? 'Unfeature' : 'Feature'}
                      </button>
                    </div>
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

          <div>
            <label className={labelClass}>Type</label>
            <div className="flex gap-2">
              {TYPE_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: o.value as ContentType, genres: [] }))}
                  className={`flex-1 py-3 font-label uppercase tracking-widest text-xs border transition-colors ${
                    form.type === o.value
                      ? 'bg-primary border-primary text-on-primary'
                      : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Genres
              {form.genres.length > 0 && (
                <span className="ml-2 normal-case tracking-normal text-primary">
                  {form.genres.length} selected
                </span>
              )}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {availableGenres.map((genre) => {
                const active = form.genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={`relative flex items-center justify-between gap-1.5 px-3 py-2.5 text-xs font-label tracking-wide border transition-all ${
                      active
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'border-outline-variant/50 text-outline hover:border-outline hover:text-on-surface-variant'
                    }`}
                  >
                    <span className="truncate">{genre}</span>
                    {active && (
                      <span className="material-symbols-outlined text-xs leading-none shrink-0" style={{ fontSize: '14px' }}>
                        check
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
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

      {activeTab === 'import' && (
        <section>
          <div className="mb-6">
            <p className="text-on-surface-variant text-sm font-body mb-1">
              Upload a CSV file with columns: <span className="font-mono text-on-surface">title, type, year</span>
            </p>
            <p className="text-outline text-xs font-label uppercase tracking-widest">
              Type values: Movie, TV, Game — first row can be a header and will be skipped
            </p>
          </div>

          {importStatus === 'idle' || importStatus === 'preview' ? (
            <label className="inline-flex items-center gap-3 cursor-pointer bg-surface border border-outline-variant px-6 py-3 hover:border-primary transition-colors font-label uppercase tracking-widest text-xs text-outline hover:text-primary">
              <span className="material-symbols-outlined text-base leading-none">upload_file</span>
              Choose CSV file
              <input type="file" accept=".csv,.txt" onChange={handleImportFile} className="sr-only" />
            </label>
          ) : null}

          {importStatus === 'preview' && importRows.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <p className="font-label uppercase tracking-widest text-xs text-outline">
                  {importRows.length} rows ready to import
                </p>
                <button
                  onClick={runImport}
                  className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-8 py-3 hover:scale-105 transition-transform duration-300"
                >
                  Import All
                </button>
              </div>
              <div className="border border-outline-variant/20 overflow-hidden max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-surface-container-high">
                    <tr className="border-b border-outline-variant/20">
                      <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 px-4">Title</th>
                      <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 px-4">Type</th>
                      <th className="text-left font-label uppercase tracking-widest text-xs text-outline py-3 px-4">Year</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importRows.map((row, i) => (
                      <tr key={i} className="border-b border-outline-variant/10">
                        <td className="py-2 px-4 text-on-surface-variant">{row.title}</td>
                        <td className="py-2 px-4 text-outline font-label text-xs uppercase tracking-widest">{row.type}</td>
                        <td className="py-2 px-4 text-outline">{row.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {importStatus === 'running' && (
            <div className="mt-8">
              <p className="font-label uppercase tracking-widest text-xs text-outline mb-3">
                Importing {importProgress} / {importRows.length}…
              </p>
              <div className="w-full bg-surface-container h-1">
                <div
                  className="bg-primary h-1 transition-all duration-300"
                  style={{ width: `${(importProgress / importRows.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {importStatus === 'done' && (
            <div className="mt-8">
              <p className="font-label uppercase tracking-widest text-xs text-primary mb-4">
                Done — {importRows.length - importErrors.filter(e => !e.startsWith('Row')).length} items imported
              </p>
              <button
                onClick={() => { setImportStatus('idle'); setImportRows([]); setImportErrors([]); }}
                className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
              >
                Import another file
              </button>
            </div>
          )}

          {importErrors.length > 0 && (
            <div className="mt-6 bg-error/10 border border-error/30 p-4">
              <p className="font-label uppercase tracking-widest text-xs text-error mb-2">
                {importErrors.length} {importErrors.length === 1 ? 'issue' : 'issues'}
              </p>
              <ul className="space-y-1">
                {importErrors.map((e, i) => (
                  <li key={i} className="text-error text-xs font-body">{e}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {activeTab === 'seed' && (
        <section className="space-y-8">
          <div>
            <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2 block">OMDb</span>
            <h2 className="text-2xl font-headline italic text-on-surface">Seed Content</h2>
            <p className="text-on-surface-variant text-sm font-body mt-2">
              Each batch uses up to 950 of your 1,000 daily OMDb requests. Movies and TV shows are
              imported with posters and deduplicated automatically.
            </p>
          </div>

          {seedStatus && (
            <div className="border border-outline-variant/20 p-6 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Inserted', value: seedStatus.totalInserted?.toLocaleString() ?? '—' },
                  { label: 'Progress', value: `${seedStatus.percentComplete ?? 0}%` },
                  { label: 'Cursor', value: `${seedStatus.cursor ?? 0} / ${seedStatus.totalCombinations ?? 0}` },
                  { label: 'Last Run', value: seedStatus.lastRunAt ? new Date(seedStatus.lastRunAt).toLocaleDateString() : 'Never' },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="font-label uppercase tracking-widest text-xs text-outline mb-1">{label}</p>
                    <p className="font-headline italic text-on-surface text-xl">{value}</p>
                  </div>
                ))}
              </div>
              <div className="w-full bg-surface-container h-1">
                <div
                  className="bg-primary h-1 transition-all duration-500"
                  style={{ width: `${seedStatus.percentComplete ?? 0}%` }}
                />
              </div>
            </div>
          )}

          {seedResult && !seedResult.error && (
            <div className="bg-primary/10 border border-primary/30 p-4 text-sm font-body text-on-surface">
              Batch complete — <strong>{seedResult.inserted}</strong> new titles added,{' '}
              <strong>{seedResult.skipped}</strong> already existed,{' '}
              <strong>{seedResult.requests}</strong> requests used.
            </div>
          )}
          {seedResult?.error && (
            <div className="bg-error/10 border border-error/30 p-4 text-sm font-body text-error">
              {seedResult.error}
            </div>
          )}

          <button
            onClick={runSeedBatch}
            disabled={seedRunning}
            className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] text-xs px-8 py-4 hover:scale-105 transition-transform duration-200 disabled:opacity-50 disabled:hover:scale-100"
          >
            {seedRunning ? 'Running batch… (takes ~2 mins)' : 'Run Batch (950 requests)'}
          </button>
        </section>
      )}
    </div>
  );
}
