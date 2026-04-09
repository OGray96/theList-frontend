'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ContentType, ListEntry, Review, ContentItem } from '@/types';
import { listApi } from '@/lib/api/list';
import { reviewsApi } from '@/lib/api/reviews';
import { contentApi } from '@/lib/api/content';
import { getGenresForType } from '@/lib/genres';

const MASTER_USERNAME = process.env.NEXT_PUBLIC_MASTER_USERNAME || '';

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Film',
  [ContentType.TV]: 'Television',
  [ContentType.VIDEO_GAME]: 'Video Game',
};

const TYPE_HEADINGS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Movies',
  [ContentType.TV]: 'TV Shows',
  [ContentType.VIDEO_GAME]: 'Video Games',
};

function truncateBody(body: string, chars = 140): string {
  if (body.length <= chars) return body;
  return body.slice(0, chars).trimEnd() + '…';
}

function ReviewCard({ review, showPosition = false }: { review: Review; showPosition?: boolean }) {
  return (
    <Link href={`/review/${review.id}`}>
      <div className="group flex gap-4 py-5 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-3 -mx-3">
        {review.contentItem.coverImageUrl && (
          <img
            src={review.contentItem.coverImageUrl}
            alt=""
            className="w-10 h-14 object-cover opacity-70 shrink-0 group-hover:opacity-100 transition-opacity"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {showPosition && review.listEntry && (
              <span className="font-mono text-primary text-xs font-bold">
                #{review.listEntry.position}
              </span>
            )}
            <h4 className="font-headline italic text-on-surface text-lg leading-tight">
              {review.contentItem.title}
            </h4>
          </div>
          <p className="text-xs font-label uppercase tracking-widest text-outline mb-2">
            <Link
              href={`/${review.reviewer?.username}`}
              className="hover:text-primary transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              @{review.reviewer?.username}
            </Link>
            {' · '}{review.contentItem.releaseYear}
          </p>
          {review.body && (
            <p className="text-on-surface-variant text-sm italic leading-relaxed">
              &ldquo;{truncateBody(review.body)}&rdquo;
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

interface Props {
  type: ContentType;
}

export default function TypePage({ type }: Props) {
  const { user } = useAuth();
  const router = useRouter();

  const [adminList, setAdminList] = useState<ListEntry[]>([]);
  const [criticReviews, setCriticReviews] = useState<Review[]>([]);
  const [feedReviews, setFeedReviews] = useState<Review[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [loadingCritic, setLoadingCritic] = useState(true);
  const [loadingFeed, setLoadingFeed] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ContentItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [genreFilter, setGenreFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const genres = getGenresForType(type);

  useEffect(() => {
    setAdminList([]);
    setCriticReviews([]);
    setFeedReviews([]);
    setLoadingAdmin(true);
    setLoadingCritic(true);

    if (MASTER_USERNAME) {
      listApi
        .getUserList(MASTER_USERNAME, { type })
        .then(setAdminList)
        .catch(() => {})
        .finally(() => setLoadingAdmin(false));
    } else {
      setLoadingAdmin(false);
    }

    reviewsApi
      .getRecent({ type, criticOnly: true, limit: 10 })
      .then(setCriticReviews)
      .catch(() => {})
      .finally(() => setLoadingCritic(false));
  }, [type]);

  useEffect(() => {
    if (!user) { setFeedReviews([]); return; }
    setLoadingFeed(true);
    reviewsApi
      .getFeed({ type })
      .then(setFeedReviews)
      .catch(() => {})
      .finally(() => setLoadingFeed(false));
  }, [user, type]);

  // Debounced content search
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); setSearchOpen(false); return; }
    const t = setTimeout(() => {
      contentApi.search({ search: searchQuery, type })
        .then((items) => { setSearchResults(items.slice(0, 8)); setSearchOpen(true); })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, type]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredList = useMemo(() => {
    return adminList.filter((entry) => {
      const item = entry.contentItem;
      if (genreFilter && !item.genres.some((g) => g.name === genreFilter)) return false;
      if (yearFilter && item.releaseYear !== parseInt(yearFilter)) return false;
      return true;
    });
  }, [adminList, genreFilter, yearFilter]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-16">
      {/* Header */}
      <div className="mb-10 border-b border-outline-variant/20 pb-8">
        <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-2 block">
          {TYPE_LABELS[type]}
        </span>
        <h1 className="text-4xl sm:text-6xl font-headline italic text-on-surface mb-6">
          {TYPE_HEADINGS[type]}
        </h1>

        {/* Search row */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Title search → content detail */}
          <div className="relative flex-1" ref={searchRef}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
              placeholder="Search titles to see all reviews..."
              className="w-full bg-surface border border-outline-variant px-4 py-2 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm"
            />
            {searchOpen && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-20 bg-[#1A1614] border border-outline-variant/40 shadow-xl mt-0.5 max-h-80 overflow-y-auto">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    onMouseDown={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      router.push(`/content/${item.id}`);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-surface-container text-left border-b border-outline-variant/10 last:border-0 transition-colors"
                  >
                    {item.coverImageUrl && (
                      <img src={item.coverImageUrl} alt="" className="w-7 h-10 object-cover opacity-70 shrink-0" />
                    )}
                    <div>
                      <p className="font-headline italic text-on-surface text-sm">{item.title}</p>
                      <p className="font-label uppercase tracking-widest text-xs text-outline">{item.releaseYear}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && userSearch.trim()) {
                window.location.href = `/${userSearch.trim()}`;
              }
            }}
            placeholder="Find a user → Enter"
            className="bg-surface border border-outline-variant px-4 py-2 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm sm:w-52"
          />
          <button
            onClick={() => setFiltersOpen((o) => !o)}
            className={`flex items-center gap-2 px-4 py-2 border font-label uppercase tracking-widest text-xs transition-colors ${
              filtersOpen || genreFilter || yearFilter
                ? 'border-primary text-primary'
                : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-base leading-none">tune</span>
            Filters
            {(genreFilter || yearFilter) && (
              <span className="bg-primary text-on-primary rounded-full w-4 h-4 text-[10px] flex items-center justify-center font-bold">
                {[genreFilter, yearFilter].filter(Boolean).length}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible filters */}
        {filtersOpen && (
          <div className="mt-4 pt-4 border-t border-outline-variant/20 space-y-4">
            {/* Year filter */}
            <div className="flex items-center gap-3">
              <label className="font-label uppercase tracking-widest text-xs text-outline shrink-0">
                Year
              </label>
              <input
                type="number"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                placeholder="e.g. 2023"
                min={1888}
                max={new Date().getFullYear() + 5}
                className="bg-surface border border-outline-variant px-3 py-1.5 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm w-32"
              />
              {yearFilter && (
                <button
                  onClick={() => setYearFilter('')}
                  className="font-label uppercase tracking-widest text-xs text-outline hover:text-error transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Genre pills */}
            <div>
              <p className="font-label uppercase tracking-widest text-xs text-outline mb-2">Genre</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setGenreFilter('')}
                  className={`px-3 py-1 text-xs font-label uppercase tracking-widest border transition-colors ${
                    !genreFilter
                      ? 'bg-primary border-primary text-on-primary'
                      : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
                  }`}
                >
                  All
                </button>
                {genres.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGenreFilter(g === genreFilter ? '' : g)}
                    className={`px-3 py-1 text-xs font-label uppercase tracking-widest border transition-colors ${
                      genreFilter === g
                        ? 'bg-primary border-primary text-on-primary'
                        : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {(genreFilter || yearFilter) && (
              <button
                onClick={() => { setGenreFilter(''); setYearFilter(''); }}
                className="font-label uppercase tracking-widest text-xs text-outline hover:text-error transition-colors"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
        {/* Left: Admin ranking */}
        <div>
          <h2 className="font-label uppercase tracking-widest text-xs text-outline mb-6">
            The Ranking
            {(genreFilter || yearFilter) && filteredList.length !== adminList.length && (
              <span className="ml-2 text-secondary">{filteredList.length} results</span>
            )}
          </h2>

          {loadingAdmin ? (
            <div className="py-12 text-center text-outline font-label uppercase tracking-widest text-xs">
              Loading...
            </div>
          ) : filteredList.length === 0 ? (
            <div className="py-12 text-center text-outline font-label uppercase tracking-widest text-xs">
              {adminList.length === 0 ? 'Nothing ranked yet.' : 'No matches.'}
            </div>
          ) : (
            <div>
              {filteredList.map((entry) => (
                <Link
                  key={entry.id}
                  href={`/content/${entry.contentItem.id}`}
                >
                  <div className="group flex items-center gap-4 py-4 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-2 -mx-2">
                    <span className="font-mono text-outline text-sm w-8 shrink-0 text-right">
                      {entry.position}
                    </span>
                    {entry.contentItem.coverImageUrl && (
                      <img
                        src={entry.contentItem.coverImageUrl}
                        alt=""
                        className="w-8 h-12 object-cover opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-headline italic text-on-surface text-lg truncate">
                        {entry.contentItem.title}
                      </p>
                      <p className="text-xs font-label uppercase tracking-widest text-outline">
                        {entry.contentItem.releaseYear}
                        {entry.contentItem.genres.length > 0 &&
                          ` · ${entry.contentItem.genres.slice(0, 2).map((g) => g.name).join(', ')}`}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right: Feed + Critic Reviews */}
        <div className="space-y-10">
          {/* Following feed */}
          {user && (
            <div>
              <h2 className="font-label uppercase tracking-widest text-xs text-outline mb-4">
                Following
              </h2>
              {loadingFeed ? (
                <div className="py-6 text-outline font-label uppercase tracking-widest text-xs">
                  Loading...
                </div>
              ) : feedReviews.length === 0 ? (
                <div className="py-6 text-outline font-label text-xs">
                  No activity from people you follow.{' '}
                  <Link href="/critics" className="text-primary hover:underline">
                    Browse critics
                  </Link>{' '}
                  to find people to follow.
                </div>
              ) : (
                <div>
                  {feedReviews.map((r) => (
                    <ReviewCard key={r.id} review={r} showPosition />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Critic reviews */}
          <div>
            <h2 className="font-label uppercase tracking-widest text-xs text-outline mb-4">
              Recent Critic Reviews
            </h2>
            {loadingCritic ? (
              <div className="py-6 text-outline font-label uppercase tracking-widest text-xs">
                Loading...
              </div>
            ) : criticReviews.length === 0 ? (
              <div className="py-6 text-outline font-label text-xs">
                No critic reviews yet.
              </div>
            ) : (
              <div>
                {criticReviews.map((r) => (
                  <ReviewCard key={r.id} review={r} showPosition />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
