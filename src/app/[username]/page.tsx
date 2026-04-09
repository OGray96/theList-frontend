'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ListEntry, User, ContentType } from '@/types';
import { listApi } from '@/lib/api/list';
import { usersApi } from '@/lib/api/users';
import { useAuth } from '@/context/AuthContext';
import RankedList from '@/components/list/RankedList';
import DraggableList from '@/components/list/DraggableList';
import ListFilters from '@/components/list/ListFilters';

type HistoryEntry = {
  id: string;
  contentItemId: string;
  contentItem: any;
  fromPosition: number | null;
  toPosition: number | null;
  changedAt: string;
};

interface Filters {
  type: string;
  genre: string;
  year: string;
}

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [entries, setEntries] = useState<ListEntry[]>([]);
  const [filters, setFilters] = useState<Filters>({ type: ContentType.MOVIE, genre: '', year: '' });
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'list' | 'history'>('list');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const isOwner = currentUser?.username === username;

  useEffect(() => {
    Promise.all([
      usersApi.getProfile(username),
      listApi.getUserList(username),
    ])
      .then(([{ user }, list]) => {
        setProfileUser(user);
        setEntries(list);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  useEffect(() => {
    if (!currentUser || isOwner) return;
    usersApi.getFollowStatus(username).then(({ isFollowing }) => setIsFollowing(isFollowing)).catch(() => {});
  }, [currentUser, username, isOwner]);

  const handleFollow = async () => {
    if (!currentUser) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await usersApi.unfollow(username);
        setIsFollowing(false);
      } else {
        await usersApi.follow(username);
        setIsFollowing(true);
      }
    } finally {
      setFollowLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'history' || history.length > 0) return;
    setHistoryLoading(true);
    listApi.getHistory(username)
      .then(setHistory)
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, [activeTab, username, history.length]);

  const allGenres = useMemo(() => {
    const names = new Set<string>();
    entries.forEach((e) => e.contentItem.genres.forEach((g) => names.add(g.name)));
    return Array.from(names).sort();
  }, [entries]);

  const allYears = useMemo(() => {
    const years = new Set<number>();
    entries.forEach((e) => years.add(e.contentItem.releaseYear));
    return Array.from(years).sort((a, b) => b - a);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const item = entry.contentItem;
      if (filters.type && item.type !== filters.type) return false;
      if (filters.year && item.releaseYear !== parseInt(filters.year)) return false;
      if (
        filters.genre &&
        !item.genres.some((g) =>
          g.name.toLowerCase().includes(filters.genre.toLowerCase()),
        )
      )
        return false;
      return true;
    });
  }, [entries, filters]);

  const isFiltered = !!(filters.type || filters.genre || filters.year);
  const isTypeOnlyFilter = !!(filters.type && !filters.genre && !filters.year);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16 text-outline font-label uppercase tracking-widest text-xs">
        Loading...
      </div>
    );
  }

  if (notFound || !profileUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-24 text-center">
        <p className="text-4xl font-headline italic text-on-surface-variant">
          User not found.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16">
      {/* Profile header */}
      <div className="mb-12 flex items-start justify-between gap-4 border-b border-outline-variant/20 pb-12">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-headline italic text-on-surface">
              {profileUser.displayName}
            </h1>
            {profileUser.isCritic && (
              <span className="font-label uppercase tracking-widest text-xs px-2 py-0.5 border border-primary/40 text-primary">
                Critic
              </span>
            )}
          </div>
          <p className="text-outline font-label uppercase tracking-widest text-xs mt-1">
            @{profileUser.username}
          </p>
          {profileUser.bio && (
            <p className="text-on-surface-variant mt-4 max-w-lg leading-relaxed">
              {profileUser.bio}
            </p>
          )}
          <p className="text-outline font-label text-xs uppercase tracking-widest mt-4">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} on the list
          </p>
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          {isOwner ? (
            <Link
              href="/review/new"
              className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.15em] text-xs px-6 py-3 hover:scale-105 transition-transform duration-300"
            >
              + Add Review
            </Link>
          ) : currentUser && (
            <button
              onClick={handleFollow}
              disabled={followLoading}
              className={`font-label font-bold uppercase tracking-[0.15em] text-xs px-6 py-3 border transition-all duration-200 disabled:opacity-50 ${
                isFollowing
                  ? 'border-outline text-outline hover:border-error hover:text-error'
                  : 'border-primary/30 text-primary hover:bg-primary hover:text-on-primary'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 mb-8 border-b border-outline-variant/20">
        <button
          onClick={() => setActiveTab('list')}
          className={`font-label uppercase tracking-widest text-xs px-4 py-3 border-b-2 transition-colors ${
            activeTab === 'list'
              ? 'border-primary text-primary'
              : 'border-transparent text-outline hover:text-on-surface'
          }`}
        >
          List
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`font-label uppercase tracking-widest text-xs px-4 py-3 border-b-2 transition-colors ${
            activeTab === 'history'
              ? 'border-primary text-primary'
              : 'border-transparent text-outline hover:text-on-surface'
          }`}
        >
          History
        </button>
      </div>

      {activeTab === 'list' && (
        <>
          {/* Filters */}
          {entries.length > 0 && (
            <div className="mb-8">
              <ListFilters
                filters={filters}
                genres={allGenres}
                years={allYears}
                onChange={setFilters}
              />
            </div>
          )}

          {/* Filtered count — only show when genre or year narrows the type list */}
          {isFiltered && !isTypeOnlyFilter && (
            <p className="text-xs text-outline font-label uppercase tracking-widest mb-4">
              Showing {filteredEntries.length} of {entries.filter(e => !filters.type || e.contentItem.type === filters.type).length} entries
            </p>
          )}

          {/* List */}
          {isOwner && isTypeOnlyFilter ? (
            <DraggableList key={filters.type} initialEntries={filteredEntries} />
          ) : isOwner && !isFiltered ? (
            <DraggableList initialEntries={entries} />
          ) : (
            <RankedList entries={isFiltered ? filteredEntries : entries} />
          )}
        </>
      )}

      {activeTab === 'history' && (
        <div>
          {historyLoading ? (
            <div className="py-12 text-center text-outline font-label uppercase tracking-widest text-xs">
              Loading...
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-outline font-label uppercase tracking-widest text-xs">
              No position changes recorded yet.
            </div>
          ) : (
            <div>
              {history.map((h) => {
                const moved =
                  h.fromPosition !== null && h.toPosition !== null
                    ? h.toPosition - h.fromPosition
                    : null;
                return (
                  <div
                    key={h.id}
                    className="flex items-center gap-4 py-4 border-b border-outline-variant/10"
                  >
                    {h.contentItem?.coverImageUrl && (
                      <img
                        src={h.contentItem.coverImageUrl}
                        alt=""
                        className="w-7 h-10 object-cover opacity-60 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-headline italic text-on-surface text-base truncate">
                        {h.contentItem?.title ?? 'Unknown'}
                      </p>
                      <p className="text-xs font-label uppercase tracking-widest text-outline mt-0.5">
                        {new Date(h.changedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm text-on-surface">
                        {h.fromPosition !== null ? `#${h.fromPosition}` : '—'}
                        {' → '}
                        {h.toPosition !== null ? `#${h.toPosition}` : '—'}
                      </p>
                      {moved !== null && moved !== 0 && (
                        <p
                          className={`font-label text-[10px] uppercase tracking-widest mt-0.5 ${
                            moved < 0 ? 'text-primary' : 'text-outline'
                          }`}
                        >
                          {moved < 0 ? `▲ ${Math.abs(moved)} up` : `▼ ${moved} down`}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
