'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { contentApi } from '@/lib/api/content';
import { ContentItem, ContentType } from '@/types';

interface StatsData {
  contentItem: ContentItem;
  stats: { min: number; max: number; median: number; reviewCount: number };
  entries: Array<{
    id: string;
    position: number;
    user: { username: string; displayName: string; isCritic: boolean };
    review: { id: string; body: string } | null;
  }>;
}

const TYPE_HREF: Record<ContentType, string> = {
  [ContentType.MOVIE]: '/movies',
  [ContentType.TV]: '/tv',
  [ContentType.VIDEO_GAME]: '/games',
};

export default function ContentDetailPage() {
  const { contentId } = useParams<{ contentId: string }>();
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    contentApi
      .getStats(contentId)
      .then(setData)
      .catch(() => setError('Could not load this title.'))
      .finally(() => setLoading(false));
  }, [contentId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center text-outline font-label uppercase tracking-widest text-xs">
        Loading...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center text-error font-label uppercase tracking-widest text-xs">
        {error || 'Not found'}
      </div>
    );
  }

  const { contentItem, stats, entries } = data;
  const sortedEntries = [...entries].sort((a, b) => a.position - b.position);
  const topEntry = sortedEntries.find((e) => e.review?.body) ?? sortedEntries[0];
  const bottomEntry =
    [...sortedEntries].reverse().find((e) => e.review?.body) ??
    sortedEntries[sortedEntries.length - 1];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      {/* Back link */}
      <Link
        href={TYPE_HREF[contentItem.type]}
        className="inline-flex items-center gap-1 font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors mb-8"
      >
        <span className="material-symbols-outlined text-base leading-none">arrow_back</span>
        {contentItem.type === ContentType.MOVIE ? 'Movies' : contentItem.type === ContentType.TV ? 'TV' : 'Games'}
      </Link>

      {/* Header */}
      <div className="flex gap-6 mb-10 border-b border-outline-variant/20 pb-10">
        {contentItem.coverImageUrl && (
          <img
            src={contentItem.coverImageUrl}
            alt={contentItem.title}
            className="w-24 sm:w-36 object-cover shrink-0 self-start"
          />
        )}
        <div>
          <p className="font-label uppercase tracking-widest text-xs text-primary mb-2">
            {contentItem.type} · {contentItem.releaseYear}
          </p>
          <h1 className="text-3xl sm:text-5xl font-headline italic text-on-surface mb-3">
            {contentItem.title}
          </h1>
          {contentItem.genres.length > 0 && (
            <p className="font-label uppercase tracking-widest text-xs text-outline mb-3">
              {contentItem.genres.map((g) => g.name).join(' · ')}
            </p>
          )}
          {contentItem.description && (
            <p className="text-on-surface-variant text-sm font-body leading-relaxed max-w-lg">
              {contentItem.description}
            </p>
          )}
        </div>
      </div>

      {stats.reviewCount === 0 ? (
        <div className="py-12 text-center text-outline font-label uppercase tracking-widest text-xs">
          No one has ranked this title yet.
        </div>
      ) : (
        <>
          {/* Stats bar */}
          <div className="grid grid-cols-3 gap-4 mb-10">
            <div className="bg-surface-container p-4 text-center">
              <p className="font-mono text-primary text-2xl font-bold">#{stats.min}</p>
              <p className="font-label uppercase tracking-widest text-xs text-outline mt-1">Highest rank</p>
            </div>
            <div className="bg-surface-container p-4 text-center border-x border-outline-variant/10">
              <p className="font-mono text-primary text-2xl font-bold">#{stats.median % 1 === 0 ? stats.median : stats.median.toFixed(1)}</p>
              <p className="font-label uppercase tracking-widest text-xs text-outline mt-1">Median · {stats.reviewCount} lists</p>
            </div>
            <div className="bg-surface-container p-4 text-center">
              <p className="font-mono text-primary text-2xl font-bold">#{stats.max}</p>
              <p className="font-label uppercase tracking-widest text-xs text-outline mt-1">Lowest rank</p>
            </div>
          </div>

          {/* Highlight: top + bottom */}
          {stats.reviewCount >= 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              {topEntry && (
                <div className="bg-surface-container p-4 border border-primary/10">
                  <p className="font-label uppercase tracking-widest text-xs text-primary mb-2">
                    Ranked highest
                  </p>
                  <p className="font-headline italic text-on-surface text-lg mb-1">
                    #{topEntry.position} on{' '}
                    <Link href={`/${topEntry.user.username}`} className="hover:text-primary transition-colors">
                      @{topEntry.user.username}
                    </Link>
                    {topEntry.user.isCritic && (
                      <span className="ml-1 font-label text-xs text-secondary uppercase tracking-widest">Critic</span>
                    )}
                    's list
                  </p>
                  {topEntry.review?.body && (
                    <p className="text-on-surface-variant text-sm italic leading-relaxed mt-2">
                      &ldquo;{topEntry.review.body.slice(0, 120)}{topEntry.review.body.length > 120 ? '…' : ''}&rdquo;
                    </p>
                  )}
                  {topEntry.review && (
                    <Link
                      href={`/review/${topEntry.review.id}`}
                      className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors mt-2 inline-block"
                    >
                      Read review →
                    </Link>
                  )}
                </div>
              )}
              {bottomEntry && bottomEntry.id !== topEntry?.id && (
                <div className="bg-surface-container p-4 border border-outline-variant/10">
                  <p className="font-label uppercase tracking-widest text-xs text-outline mb-2">
                    Ranked lowest
                  </p>
                  <p className="font-headline italic text-on-surface text-lg mb-1">
                    #{bottomEntry.position} on{' '}
                    <Link href={`/${bottomEntry.user.username}`} className="hover:text-primary transition-colors">
                      @{bottomEntry.user.username}
                    </Link>
                    {bottomEntry.user.isCritic && (
                      <span className="ml-1 font-label text-xs text-secondary uppercase tracking-widest">Critic</span>
                    )}
                    's list
                  </p>
                  {bottomEntry.review?.body && (
                    <p className="text-on-surface-variant text-sm italic leading-relaxed mt-2">
                      &ldquo;{bottomEntry.review.body.slice(0, 120)}{bottomEntry.review.body.length > 120 ? '…' : ''}&rdquo;
                    </p>
                  )}
                  {bottomEntry.review && (
                    <Link
                      href={`/review/${bottomEntry.review.id}`}
                      className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors mt-2 inline-block"
                    >
                      Read review →
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}

          {/* All entries */}
          <div>
            <h2 className="font-label uppercase tracking-widest text-xs text-outline mb-4">
              All Rankings
            </h2>
            {sortedEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-4 py-4 border-b border-outline-variant/10"
              >
                <span className="font-mono text-primary text-sm w-8 shrink-0 text-right pt-0.5">
                  #{entry.position}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/${entry.user.username}`}
                      className="font-label uppercase tracking-widest text-xs text-on-surface hover:text-primary transition-colors"
                    >
                      @{entry.user.username}
                    </Link>
                    {entry.user.isCritic && (
                      <span className="font-label text-[10px] uppercase tracking-widest text-secondary">Critic</span>
                    )}
                  </div>
                  {entry.review?.body && (
                    <p className="text-on-surface-variant text-sm italic leading-relaxed mt-1">
                      &ldquo;{entry.review.body.slice(0, 160)}{entry.review.body.length > 160 ? '…' : ''}&rdquo;
                    </p>
                  )}
                  {entry.review && (
                    <Link
                      href={`/review/${entry.review.id}`}
                      className="font-label uppercase tracking-widest text-[10px] text-outline hover:text-primary transition-colors mt-1 inline-block"
                    >
                      Full review →
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
