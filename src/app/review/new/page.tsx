'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentItem, ContentType, ListEntry } from '@/types';
import { contentApi, ExternalResult } from '@/lib/api/content';
import { reviewsApi } from '@/lib/api/reviews';
import { listApi } from '@/lib/api/list';
import { getGenresForType } from '@/lib/genres';

type Step = 'details' | 'placement';

type SearchResult =
  | { source: 'local'; item: ContentItem }
  | { source: 'external'; item: ExternalResult };

const TYPE_OPTIONS = [
  { value: ContentType.MOVIE, label: 'Film' },
  { value: ContentType.TV, label: 'TV Show' },
  { value: ContentType.VIDEO_GAME, label: 'Video Game' },
];

const inputClass =
  'w-full bg-surface border border-outline-variant px-4 py-3 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm';
const labelClass =
  'block font-label uppercase tracking-widest text-xs text-outline mb-2';

export default function NewReviewPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<Step>('details');

  // Form fields
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ContentType>(ContentType.MOVIE);
  const [releaseYear, setReleaseYear] = useState(new Date().getFullYear());
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [body, setBody] = useState('');
  const [dateWatched, setDateWatched] = useState(
    new Date().toISOString().split('T')[0],
  );

  // Search
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [matchedContent, setMatchedContent] = useState<ContentItem | null>(null);
  const [fieldsLocked, setFieldsLocked] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Placement
  const [currentList, setCurrentList] = useState<ListEntry[]>([]);
  const [createdReviewId, setCreatedReviewId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [user, loading, router]);

  // Search both local DB and external API as user types
  useEffect(() => {
    if (!title.trim() || fieldsLocked) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const [local, external] = await Promise.allSettled([
          contentApi.search({ search: title, type }),
          contentApi.searchExternal(title, type),
        ]);

        const results: SearchResult[] = [];
        if (local.status === 'fulfilled') {
          local.value.slice(0, 3).forEach((item) =>
            results.push({ source: 'local', item }),
          );
        }
        if (external.status === 'fulfilled') {
          external.value.slice(0, 6).forEach((item) =>
            results.push({ source: 'external', item }),
          );
        }
        setSearchResults(results);
        setShowDropdown(results.length > 0);
      } catch {
        setSearchResults([]);
      }
    }, 400);
  }, [title, type, fieldsLocked]);

  // Clear genres when type changes
  useEffect(() => {
    if (!fieldsLocked) setSelectedGenres([]);
  }, [type, fieldsLocked]);

  const selectLocalContent = (item: ContentItem) => {
    setMatchedContent(item);
    setTitle(item.title);
    setType(item.type);
    setReleaseYear(item.releaseYear);
    setSelectedGenres(item.genres.map((g) => g.name));
    setCoverImageUrl(item.coverImageUrl ?? '');
    setFieldsLocked(true);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const selectExternalResult = (result: ExternalResult) => {
    setMatchedContent(null); // will be created on submit
    setTitle(result.title);
    setType(result.type);
    setReleaseYear(result.releaseYear ?? new Date().getFullYear());
    setSelectedGenres(result.genres);
    setCoverImageUrl(result.coverImageUrl ?? '');
    setFieldsLocked(true);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const clearSelection = () => {
    setMatchedContent(null);
    setFieldsLocked(false);
    setTitle('');
    setSelectedGenres([]);
    setCoverImageUrl('');
  };

  const toggleGenre = (genre: string) => {
    if (fieldsLocked) return;
    setSelectedGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre],
    );
  };

  const handleDetailsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setError('');
    setSubmitting(true);

    try {
      let contentItem = matchedContent;
      if (!contentItem) {
        contentItem = await contentApi.create({
          title: title.trim(),
          type,
          releaseYear,
          genres: selectedGenres,
          coverImageUrl: coverImageUrl.trim() || undefined,
        });
      }

      const review = await reviewsApi.create({
        contentItemId: contentItem.id,
        body,
        dateReviewed: dateWatched,
      });

      setCreatedReviewId(review.id);
      const list = await listApi.getUserList(user!.username);
      setCurrentList(list);
      setStep('placement');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlacement = async (targetPosition: number) => {
    if (!createdReviewId) return;
    setSubmitting(true);
    try {
      const typeList = currentList.filter((e) => e.contentItem.type === type);
      const entryToMove = typeList.find((e) => e.review?.id === createdReviewId);
      if (entryToMove && targetPosition !== typeList.length) {
        const withoutNew = typeList.filter((e) => e.id !== entryToMove.id);
        const reordered = [
          ...withoutNew.slice(0, targetPosition - 1),
          entryToMove,
          ...withoutNew.slice(targetPosition - 1),
        ];
        await listApi.reorder(reordered.map((e) => e.id));
      }
      router.push(`/review/${createdReviewId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to place in list');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;

  const availableGenres = getGenresForType(type);

  // ── STEP 2: Placement ─────────────────────────────────────────────────────
  if (step === 'placement') {
    const typeList = currentList.filter((e) => e.contentItem.type === type);
    const typeListWithoutNew = typeList.filter((e) => e.review?.id !== createdReviewId);
    const typeLabel = TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
        <div className="mb-12">
          <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-3 block">
            Step 2 of 2
          </span>
          <h1 className="text-5xl font-headline italic text-on-surface mb-3">
            Where does it go?
          </h1>
          <p className="text-on-surface-variant">
            Rank{' '}
            <span className="text-on-surface font-semibold">&ldquo;{title}&rdquo;</span>{' '}
            among your {typeLabel} list.
          </p>
        </div>

        {error && (
          <div className="bg-error/10 border border-error/30 text-error px-4 py-3 mb-6 text-sm font-label">
            {error}
          </div>
        )}

        <div>
          <InsertButton label="Insert at #1 (top)" onClick={() => handlePlacement(1)} disabled={submitting} />
          {typeListWithoutNew.map((entry, index) => (
            <div key={entry.id}>
              <div className="flex items-center gap-4 py-3 px-4 border-t border-outline-variant/10">
                <span className="font-mono text-sm text-outline w-8 text-right shrink-0">
                  {entry.position}
                </span>
                {entry.contentItem.coverImageUrl && (
                  <img
                    src={entry.contentItem.coverImageUrl}
                    alt=""
                    className="w-6 h-9 object-cover opacity-60 shrink-0"
                  />
                )}
                <div>
                  <p className="text-on-surface font-medium">{entry.contentItem.title}</p>
                  <p className="text-outline text-xs font-label uppercase tracking-widest mt-0.5">
                    {entry.contentItem.releaseYear}
                  </p>
                </div>
              </div>
              <InsertButton
                label={`Insert at #${index + 2}`}
                onClick={() => handlePlacement(index + 2)}
                disabled={submitting}
              />
            </div>
          ))}
          {typeListWithoutNew.length === 0 && (
            <div className="py-8 text-center text-outline font-label text-sm uppercase tracking-widest border-t border-outline-variant/10">
              No {typeLabel} entries yet — this will be #1
            </div>
          )}
        </div>

        <div className="mt-8 pt-8 border-t border-outline-variant/20">
          <button
            onClick={() => router.push(`/review/${createdReviewId}`)}
            disabled={submitting}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors disabled:opacity-50"
          >
            {typeListWithoutNew.length === 0
              ? 'Confirm as #1 →'
              : `Keep at #${typeList.length} (end of ${typeLabel} list) →`}
          </button>
        </div>
      </div>
    );
  }

  // ── STEP 1: Details ────────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16">
      <div className="mb-12">
        <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-3 block">
          Step 1 of 2
        </span>
        <h1 className="text-5xl font-headline italic text-on-surface">
          Add to the List
        </h1>
      </div>

      <form onSubmit={handleDetailsSubmit} className="space-y-8">
        {error && (
          <div className="bg-error/10 border border-error/30 text-error px-4 py-3 text-sm font-label">
            {error}
          </div>
        )}

        {/* Title search */}
        <div>
          <label className={labelClass}>Title</label>
          {fieldsLocked ? (
            <div className="flex items-center gap-3 border border-primary/50 bg-surface px-4 py-3">
              <div className="flex-1">
                <p className="text-on-surface font-medium">{title}</p>
                <p className="text-xs text-outline font-label uppercase tracking-widest mt-0.5">
                  {type} · {releaseYear}
                  {matchedContent ? ' · from library' : ' · from external database'}
                </p>
              </div>
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs font-label uppercase tracking-widest text-outline hover:text-primary transition-colors"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                required
                placeholder="Start typing a title..."
                className={inputClass}
                autoComplete="off"
              />
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 bg-surface-container border border-outline-variant shadow-2xl max-h-80 overflow-y-auto">
                  {searchResults.map((result, i) => {
                    const isLocal = result.source === 'local';
                    const item = result.item;
                    const itemTitle = isLocal
                      ? (item as ContentItem).title
                      : (item as ExternalResult).title;
                    const itemYear = isLocal
                      ? (item as ContentItem).releaseYear
                      : (item as ExternalResult).releaseYear;
                    const poster = isLocal
                      ? (item as ContentItem).coverImageUrl
                      : (item as ExternalResult).coverImageUrl;

                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          isLocal
                            ? selectLocalContent(item as ContentItem)
                            : selectExternalResult(item as ExternalResult)
                        }
                        className="w-full text-left px-4 py-3 hover:bg-surface-container-high transition-colors border-b border-outline-variant/10 last:border-0 flex items-center gap-3"
                      >
                        {poster && (
                          <img
                            src={poster}
                            alt=""
                            className="w-8 h-12 object-cover shrink-0 opacity-80"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-on-surface font-medium truncate">{itemTitle}</p>
                          <p className="text-outline text-xs font-label uppercase tracking-widest">
                            {itemYear ?? '—'}
                            {isLocal && (
                              <span className="ml-2 text-primary">· in library</span>
                            )}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Type + Year — only editable if not locked */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ContentType)}
              disabled={fieldsLocked}
              className={`${inputClass} appearance-none cursor-pointer disabled:opacity-60`}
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
              value={releaseYear}
              onChange={(e) => setReleaseYear(parseInt(e.target.value))}
              required
              disabled={fieldsLocked}
              min={1888}
              max={new Date().getFullYear() + 5}
              className={`${inputClass} disabled:opacity-60`}
            />
          </div>
        </div>

        {/* Genres */}
        <div>
          <label className={labelClass}>
            Genres{' '}
            <span className="text-outline-variant normal-case tracking-normal">
              (select all that apply)
            </span>
          </label>
          <div className="flex flex-wrap gap-2 mt-1">
            {availableGenres.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                disabled={fieldsLocked && !selectedGenres.includes(genre)}
                className={`px-3 py-1.5 text-xs font-label uppercase tracking-widest border transition-colors ${
                  selectedGenres.includes(genre)
                    ? 'bg-primary border-primary text-on-primary'
                    : 'border-outline-variant text-outline hover:border-on-surface-variant hover:text-on-surface-variant disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
          {fieldsLocked && (
            <p className="text-xs text-outline font-label mt-2">
              Auto-filled from database. Click &ldquo;Change&rdquo; above to edit.
            </p>
          )}
        </div>

        {/* Cover image */}
        {!fieldsLocked && (
          <div>
            <label className={labelClass}>
              Cover Image URL{' '}
              <span className="text-outline-variant normal-case tracking-normal">(optional)</span>
            </label>
            <input
              type="url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>
        )}

        {coverImageUrl && (
          <div className="flex items-center gap-4">
            <img
              src={coverImageUrl}
              alt="Cover preview"
              className="w-16 h-24 object-cover opacity-80"
            />
            <p className="text-xs text-outline font-label uppercase tracking-widest">
              Cover preview
            </p>
          </div>
        )}

        <div className="border-t border-outline-variant/20 pt-8 space-y-6">
          <div>
            <label className={labelClass}>Your Review</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              rows={8}
              placeholder="Write your thoughts..."
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="w-56">
            <label className={labelClass}>Date Watched / Played</label>
            <input
              type="date"
              value={dateWatched}
              onChange={(e) => setDateWatched(e.target.value)}
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center gap-6 pt-4">
          <button
            type="submit"
            disabled={submitting || !title.trim() || !body.trim()}
            className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-10 py-4 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
          >
            {submitting ? 'Saving...' : 'Next: Place in List →'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function InsertButton({ label, onClick, disabled }: {
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full text-left px-4 py-2 text-xs font-label uppercase tracking-widest text-outline hover:text-primary hover:bg-surface-container transition-colors disabled:opacity-50 flex items-center gap-2"
    >
      <span className="text-primary text-base leading-none">+</span>
      {label}
    </button>
  );
}
