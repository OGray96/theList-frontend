'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentItem, ContentType, ListEntry } from '@/types';
import { contentApi, ExternalResult } from '@/lib/api/content';
import { reviewsApi } from '@/lib/api/reviews';
import { listApi } from '@/lib/api/list';

type Step = 'write' | 'place';

type SearchResult =
  | { source: 'local'; item: ContentItem }
  | { source: 'external'; item: ExternalResult };

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Film',
  [ContentType.TV]: 'TV',
  [ContentType.VIDEO_GAME]: 'Game',
};

export default function NewReviewPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<Step>('write');

  // Content selection
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState<ContentType>(ContentType.MOVIE);
  const [matchedContent, setMatchedContent] = useState<ContentItem | null>(null);
  const [externalResult, setExternalResult] = useState<ExternalResult | null>(null);
  const [locked, setLocked] = useState(false);

  // Search
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const searchRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Review fields
  const [body, setBody] = useState('');
  const [dateWatched, setDateWatched] = useState(new Date().toISOString().split('T')[0]);

  // Placement
  const [currentList, setCurrentList] = useState<ListEntry[]>([]);
  const [createdReviewId, setCreatedReviewId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [user, loading, router]);

  // Debounced search
  useEffect(() => {
    if (!title.trim() || locked) {
      setSearchResults([]);
      setShowDropdown(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const [local, external] = await Promise.allSettled([
          contentApi.search({ search: title }),
          contentApi.searchExternal(title, contentType),
        ]);
        const results: SearchResult[] = [];
        if (local.status === 'fulfilled')
          local.value.slice(0, 3).forEach((item) => results.push({ source: 'local', item }));
        if (external.status === 'fulfilled')
          external.value.slice(0, 6).forEach((item) => results.push({ source: 'external', item }));
        setSearchResults(results);
        setShowDropdown(results.length > 0);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }, [title, locked, contentType]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectLocal = (item: ContentItem) => {
    setMatchedContent(item);
    setExternalResult(null);
    setTitle(item.title);
    setContentType(item.type);
    setLocked(true);
    setShowDropdown(false);
    setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const selectExternal = (result: ExternalResult) => {
    setMatchedContent(null);
    setExternalResult(result);
    setTitle(result.title);
    setContentType(result.type);
    setLocked(true);
    setShowDropdown(false);
    setTimeout(() => textareaRef.current?.focus(), 80);
  };

  const clearSelection = () => {
    setMatchedContent(null);
    setExternalResult(null);
    setLocked(false);
    setTitle('');
    setSearchResults([]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!locked) return;
    setError('');
    setSubmitting(true);
    try {
      let contentItem = matchedContent;
      if (!contentItem && externalResult) {
        contentItem = await contentApi.create({
          title: externalResult.title,
          type: externalResult.type,
          releaseYear: externalResult.releaseYear ?? new Date().getFullYear(),
          genres: externalResult.genres,
          coverImageUrl: externalResult.coverImageUrl ?? undefined,
          description: externalResult.description ?? undefined,
        });
      }
      if (!contentItem) throw new Error('Please select a title from the search results.');

      const review = await reviewsApi.create({
        contentItemId: contentItem.id,
        body: body.trim() || undefined,
        dateReviewed: dateWatched,
      });

      setCreatedReviewId(review.id);
      const list = await listApi.getUserList(user!.username);
      setCurrentList(list);
      setStep('place');
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlacement = async (targetPosition: number) => {
    if (!createdReviewId) return;
    setSubmitting(true);
    try {
      const typeList = currentList.filter((e) => e.contentItem.type === contentType);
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
      router.push(`/${user!.username}`);
    } catch (err: any) {
      setError(err.message || 'Failed to place in list');
      setSubmitting(false);
    }
  };

  if (loading) return null;

  // ── STEP 2: Placement ───────────────────────────────────────────────────────
  if (step === 'place') {
    const typeList = currentList.filter((e) => e.contentItem.type === contentType);
    const withoutNew = typeList.filter((e) => e.review?.id !== createdReviewId);
    const typeLabel = TYPE_LABELS[contentType];
    const cover = matchedContent?.coverImageUrl ?? externalResult?.coverImageUrl;

    return (
      <PlacementStep
        title={title}
        typeLabel={typeLabel}
        cover={cover ?? null}
        list={withoutNew}
        totalCount={typeList.length}
        submitting={submitting}
        error={error}
        onPlace={handlePlacement}
        onSkip={() => router.push(`/${user!.username}`)}
      />
    );
  }

  // ── STEP 1: Write ───────────────────────────────────────────────────────────
  const selectedCover = matchedContent?.coverImageUrl ?? externalResult?.coverImageUrl;
  const selectedYear = matchedContent?.releaseYear ?? externalResult?.releaseYear;
  const selectedType = matchedContent?.type ?? externalResult?.type;

  return (
    <div className="min-h-screen">
      <div className="border-b border-outline-variant/20">
        <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
          <p className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2">
            New Entry
          </p>
          <h1 className="text-3xl sm:text-4xl font-headline italic text-on-surface">
            What did you watch?
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
        {error && (
          <div className="bg-error/10 border border-error/30 text-error px-4 py-3 mb-6 text-sm font-label">
            {error}
          </div>
        )}

        {/* ── Title search ── */}
        <div className="pb-8 border-b border-outline-variant/10">
          {locked ? (
            <div className="flex items-center gap-4 p-4 bg-surface-container border border-outline-variant/20">
              {selectedCover ? (
                <img src={selectedCover} alt="" className="w-12 object-cover shrink-0" style={{ height: '68px' }} />
              ) : (
                <div className="w-12 shrink-0 bg-surface flex items-center justify-center" style={{ height: '68px' }}>
                  <span className="material-symbols-outlined text-outline opacity-40 text-2xl">movie</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-headline italic text-on-surface text-xl leading-tight truncate">{title}</p>
                <p className="font-label uppercase tracking-widest text-xs text-outline mt-1">
                  {selectedYear && `${selectedYear} · `}
                  {selectedType && TYPE_LABELS[selectedType]}
                  {matchedContent && <span className="text-primary ml-2">· in library</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={clearSelection}
                className="shrink-0 font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors px-3 py-1 border border-outline-variant/30 hover:border-outline"
              >
                Change
              </button>
            </div>
          ) : (
            <div ref={searchRef} className="relative">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline text-xl leading-none pointer-events-none">
                  search
                </span>
                {searching && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-label text-xs text-outline animate-pulse">
                    Searching…
                  </span>
                )}
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                  placeholder="Search films, TV shows, games..."
                  autoComplete="off"
                  autoFocus
                  className="w-full bg-surface border border-outline-variant pl-12 pr-4 py-4 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-base"
                />
              </div>
              <div className="flex items-center gap-2 mt-3">
                {([ContentType.MOVIE, ContentType.TV, ContentType.VIDEO_GAME] as ContentType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setContentType(t)}
                    className={`font-label uppercase tracking-widest text-xs px-3 py-1.5 border transition-colors ${
                      contentType === t
                        ? 'bg-primary border-primary text-on-primary'
                        : 'border-outline-variant text-outline hover:border-outline hover:text-on-surface-variant'
                    }`}
                  >
                    {TYPE_LABELS[t]}
                  </button>
                ))}
              </div>

              {showDropdown && searchResults.length > 0 && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-[#1A1614] border border-outline-variant/40 shadow-2xl max-h-80 overflow-y-auto">
                  {searchResults.some((r) => r.source === 'local') && (
                    <p className="px-4 py-2 font-label uppercase tracking-widest text-[10px] text-secondary border-b border-outline-variant/10">
                      In Library
                    </p>
                  )}
                  {searchResults.filter((r) => r.source === 'local').map((result, i) => {
                    const item = result.item as ContentItem;
                    return (
                      <button key={`local-${i}`} type="button" onClick={() => selectLocal(item)}
                        className="w-full text-left px-4 py-3 hover:bg-surface-container transition-colors border-b border-outline-variant/10 last:border-0 flex items-center gap-3">
                        {item.coverImageUrl
                          ? <img src={item.coverImageUrl} alt="" className="w-8 h-11 object-cover shrink-0 opacity-80" />
                          : <div className="w-8 h-11 bg-surface-container shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-on-surface font-headline italic truncate">{item.title}</p>
                          <p className="text-outline text-xs font-label uppercase tracking-widest mt-0.5">
                            {item.releaseYear} · {TYPE_LABELS[item.type]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                  {searchResults.some((r) => r.source === 'external') && (
                    <p className="px-4 py-2 font-label uppercase tracking-widest text-[10px] text-outline border-b border-outline-variant/10 border-t border-outline-variant/10">
                      From Database
                    </p>
                  )}
                  {searchResults.filter((r) => r.source === 'external').map((result, i) => {
                    const item = result.item as ExternalResult;
                    return (
                      <button key={`ext-${i}`} type="button" onClick={() => selectExternal(item)}
                        className="w-full text-left px-4 py-3 hover:bg-surface-container transition-colors border-b border-outline-variant/10 last:border-0 flex items-center gap-3">
                        {item.coverImageUrl
                          ? <img src={item.coverImageUrl} alt="" className="w-8 h-11 object-cover shrink-0 opacity-80" />
                          : <div className="w-8 h-11 bg-surface-container shrink-0" />}
                        <div className="min-w-0">
                          <p className="text-on-surface font-headline italic truncate">{item.title}</p>
                          <p className="text-outline text-xs font-label uppercase tracking-widest mt-0.5">
                            {item.releaseYear ?? '—'} · {TYPE_LABELS[item.type]}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                  <div className="px-4 py-3 border-t border-outline-variant/10">
                    <p className="text-outline text-xs font-label">
                      Not seeing it?{' '}
                      <a href="/admin" className="text-primary hover:text-on-surface transition-colors">
                        Add it to the library
                      </a>
                    </p>
                  </div>
                </div>
              )}
              {!searching && title.trim().length > 1 && searchResults.length === 0 && !showDropdown && (
                <p className="mt-3 text-outline text-xs font-label">
                  Nothing found.{' '}
                  <a href="/admin" className="text-primary hover:text-on-surface transition-colors">
                    Add it to the library →
                  </a>
                </p>
              )}
            </div>
          )}
        </div>

        {/* ── Review body (optional) ── */}
        <div className="py-8 border-b border-outline-variant/10">
          <div className="flex items-baseline justify-between mb-4">
            <label className="font-label uppercase tracking-[0.3em] text-xs text-secondary">
              Your Review
            </label>
            <span className="font-label text-xs text-outline">Optional</span>
          </div>
          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
            placeholder={locked ? `What did you think of ${title}? (you can add this later)` : 'Select a title above first…'}
            disabled={!locked}
            className="w-full bg-transparent border-0 text-on-surface placeholder-outline/40 focus:outline-none font-body text-base leading-relaxed resize-none disabled:opacity-30 disabled:cursor-not-allowed"
          />
          {body.length > 0 && (
            <p className="text-outline text-xs font-label mt-1 text-right">
              {body.split(/\s+/).filter(Boolean).length} words
            </p>
          )}
        </div>

        {/* ── Date ── */}
        <div className="py-6 flex items-center gap-4">
          <label className="font-label uppercase tracking-widest text-xs text-outline shrink-0">
            Date watched
          </label>
          <input
            type="date"
            value={dateWatched}
            onChange={(e) => setDateWatched(e.target.value)}
            className="bg-transparent border-0 border-b border-outline-variant text-on-surface-variant font-body text-sm focus:outline-none focus:border-primary pb-1 transition-colors"
          />
        </div>

        {/* ── Submit ── */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="submit"
            disabled={submitting || !locked}
            className="flex-1 sm:flex-none bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-10 py-4 hover:scale-105 transition-transform duration-200 disabled:opacity-40 disabled:hover:scale-100 disabled:cursor-not-allowed"
          >
            {submitting ? 'Saving...' : 'Next: Place in List →'}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors text-center py-4 sm:py-0"
          >
            Cancel
          </button>
        </div>
        {!locked && (
          <p className="pt-3 text-xs font-label uppercase tracking-widest text-outline/50">
            Select a title above to continue
          </p>
        )}
      </form>
    </div>
  );
}

// ── Placement step ────────────────────────────────────────────────────────────

function PlacementStep({
  title,
  typeLabel,
  cover,
  list,
  totalCount,
  submitting,
  error,
  onPlace,
  onSkip,
}: {
  title: string;
  typeLabel: string;
  cover: string | null;
  list: ListEntry[];
  totalCount: number;
  submitting: boolean;
  error: string;
  onPlace: (pos: number) => void;
  onSkip: () => void;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  // hoverIndex = 0 means "above item 0" (position 1)
  // hoverIndex = n means "below item n-1" (position n+1)

  const isEmpty = list.length === 0;

  if (isEmpty) {
    return (
      <div className="min-h-screen flex flex-col">
        <div className="border-b border-outline-variant/20 bg-surface-container-lowest">
          <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
            <p className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2">
              Step 2 of 2
            </p>
            <h1 className="text-3xl sm:text-4xl font-headline italic text-on-surface">
              Your first {typeLabel}
            </h1>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center gap-6">
          {cover && (
            <img src={cover} alt="" className="w-24 object-cover opacity-80" style={{ height: '136px' }} />
          )}
          <div>
            <p className="font-headline italic text-on-surface text-2xl mb-1">{title}</p>
            <p className="font-label uppercase tracking-widest text-xs text-primary">#1 on your list</p>
          </div>
          <button
            onClick={() => onPlace(1)}
            disabled={submitting}
            className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-10 py-4 hover:scale-105 transition-transform duration-200 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Confirm →'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Sticky header */}
      <div className="sticky top-0 z-10 border-b border-outline-variant/20 bg-background/95 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 sm:px-8 py-4 flex items-center gap-4">
          {cover && (
            <img src={cover} alt="" className="w-8 object-cover shrink-0" style={{ height: '44px' }} />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-label uppercase tracking-[0.3em] text-xs text-secondary">
              Where does it go?
            </p>
            <p className="font-headline italic text-on-surface truncate">{title}</p>
          </div>
          <button
            onClick={onSkip}
            disabled={submitting}
            className="shrink-0 font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
          >
            Add to bottom
          </button>
        </div>
        {error && (
          <div className="max-w-2xl mx-auto px-4 sm:px-8 pb-3">
            <p className="text-error text-xs font-label">{error}</p>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="max-w-2xl mx-auto px-4 sm:px-8 pt-5 pb-2">
        <p className="text-outline text-xs font-label uppercase tracking-widest">
          Tap between two entries to insert — hover to preview
        </p>
      </div>

      {/* List with insert zones */}
      <div className="max-w-2xl mx-auto px-4 sm:px-8 pb-24">

        {/* Insert above #1 */}
        <InsertZone
          position={1}
          active={hoverIndex === 0}
          onEnter={() => setHoverIndex(0)}
          onLeave={() => setHoverIndex(null)}
          onPlace={onPlace}
          disabled={submitting}
          newTitle={title}
          newCover={cover}
        />

        {list.map((entry, index) => (
          <div key={entry.id}>
            {/* Existing entry */}
            <div
              className={`flex items-center gap-3 sm:gap-4 py-3 px-2 border-b border-outline-variant/10 transition-opacity ${
                hoverIndex !== null ? 'opacity-40' : 'opacity-100'
              }`}
            >
              <span className="font-mono text-secondary text-sm w-6 shrink-0 text-right">
                {index + 1}
              </span>
              {entry.contentItem.coverImageUrl ? (
                <img
                  src={entry.contentItem.coverImageUrl}
                  alt=""
                  className="w-8 h-11 object-cover shrink-0"
                />
              ) : (
                <div className="w-8 h-11 bg-surface-container shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-headline italic text-on-surface text-base truncate">
                  {entry.contentItem.title}
                </p>
                <p className="text-outline text-xs font-label uppercase tracking-widest">
                  {entry.contentItem.releaseYear}
                </p>
              </div>
            </div>

            {/* Insert zone after this entry */}
            <InsertZone
              position={index + 2}
              active={hoverIndex === index + 1}
              onEnter={() => setHoverIndex(index + 1)}
              onLeave={() => setHoverIndex(null)}
              onPlace={onPlace}
              disabled={submitting}
              newTitle={title}
              newCover={cover}
            />
          </div>
        ))}

        {/* Skip to bottom */}
        <div className="pt-8 text-center">
          <button
            onClick={onSkip}
            disabled={submitting}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
          >
            Add at the bottom (#{totalCount}) →
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Insert zone ───────────────────────────────────────────────────────────────

function InsertZone({
  position,
  active,
  onEnter,
  onLeave,
  onPlace,
  disabled,
  newTitle,
  newCover,
}: {
  position: number;
  active: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onPlace: (pos: number) => void;
  disabled: boolean;
  newTitle: string;
  newCover: string | null;
}) {
  return (
    <button
      type="button"
      onClick={() => onPlace(position)}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
      disabled={disabled}
      className="w-full group focus:outline-none disabled:opacity-50"
      aria-label={`Insert at position ${position}`}
    >
      {/* Collapsed: thin hit-target line */}
      {!active && (
        <div className="h-6 flex items-center px-2">
          <div className="flex-1 h-px bg-transparent group-hover:bg-primary/30 transition-colors" />
          <span className="mx-2 text-primary/0 group-hover:text-primary/50 font-label text-xs transition-colors">
            + #{position}
          </span>
          <div className="flex-1 h-px bg-transparent group-hover:bg-primary/30 transition-colors" />
        </div>
      )}

      {/* Expanded: ghost card showing where it will land */}
      {active && (
        <div className="py-1.5 px-2">
          <div className="flex items-center gap-3 sm:gap-4 py-3 px-2 border border-primary/40 bg-primary/5">
            <span className="font-mono text-primary text-sm w-6 shrink-0 text-right font-bold">
              {position}
            </span>
            {newCover ? (
              <img src={newCover} alt="" className="w-8 h-11 object-cover shrink-0 opacity-90" />
            ) : (
              <div className="w-8 h-11 bg-primary/10 shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-headline italic text-primary text-base truncate">{newTitle}</p>
              <p className="font-label uppercase tracking-widest text-xs text-primary/60">
                Tap to place here
              </p>
            </div>
            <span className="material-symbols-outlined text-primary text-xl shrink-0">
              arrow_downward
            </span>
          </div>
        </div>
      )}
    </button>
  );
}
