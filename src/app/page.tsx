import Link from 'next/link';
import { cookies } from 'next/headers';
import { ListEntry, ContentType, User } from '@/types';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

type ConsensusRow = { contentItem: any; medianPosition: number; reviewCount: number };

async function getTopByMedian(
  type: ContentType,
  minReviews = 3,
): Promise<ConsensusRow[]> {
  try {
    const res = await fetch(
      `${API}/list/top?type=${type}&minReviews=${minReviews}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getAdminFeaturedUser(): Promise<{ user: User; list: ListEntry[] } | null> {
  try {
    const res = await fetch(`${API}/users/featured`, { cache: 'no-store' });
    if (!res.ok) return null;
    const user: User | null = await res.json();
    if (!user) return null;
    const listRes = await fetch(
      `${API}/list/${user.username}?type=${ContentType.MOVIE}`,
      { cache: 'no-store' },
    );
    const list: ListEntry[] = listRes.ok ? await listRes.json() : [];
    return { user, list: list.slice(0, 5) };
  } catch {
    return null;
  }
}

async function getCriticSpotlight(count = 4): Promise<{ user: User; topEntry: ListEntry | null }[]> {
  try {
    const res = await fetch(`${API}/users/critics`, { cache: 'no-store' });
    if (!res.ok) return [];
    const critics: User[] = await res.json();
    if (critics.length === 0) return [];

    // Shuffle and take up to `count`
    const shuffled = [...critics].sort(() => Math.random() - 0.5).slice(0, count);

    const results = await Promise.all(
      shuffled.map(async (user) => {
        try {
          const listRes = await fetch(
            `${API}/list/${user.username}?type=${ContentType.MOVIE}`,
            { cache: 'no-store' },
          );
          const list: ListEntry[] = listRes.ok ? await listRes.json() : [];
          const topEntry = list.find((e) => e.contentItem?.coverImageUrl) ?? list[0] ?? null;
          return { user, topEntry };
        } catch {
          return { user, topEntry: null };
        }
      }),
    );

    return results;
  } catch {
    return [];
  }
}

async function getGuestFeaturedList(): Promise<{ user: User; list: ListEntry[] } | null> {
  try {
    const res = await fetch(`${API}/users/critics`, { cache: 'no-store' });
    if (!res.ok) return null;
    const critics: User[] = await res.json();
    if (critics.length === 0) return null;
    const picked = critics[Math.floor(Math.random() * critics.length)];
    const listRes = await fetch(
      `${API}/list/${picked.username}?type=${ContentType.MOVIE}`,
      { cache: 'no-store' },
    );
    const list: ListEntry[] = listRes.ok ? await listRes.json() : [];
    return { user: picked, list: list.slice(0, 5) };
  } catch {
    return null;
  }
}

// ─── Avatar helpers ───────────────────────────────────────────────────────────

const AVATAR_PALETTES = [
  { bg: '#1a2e20', ring: '#3d7a52', text: '#6bbf8a' },  // forest
  { bg: '#251a35', ring: '#6344a0', text: '#9b7dd4' },  // plum
  { bg: '#1a2535', ring: '#3a6494', text: '#6b9fd4' },  // slate
  { bg: '#351a1a', ring: '#a04444', text: '#d47b7b' },  // rust
  { bg: '#352a1a', ring: '#a07a44', text: '#d4b07b' },  // ochre
  { bg: '#1a3030', ring: '#448a8a', text: '#7bcfcf' },  // teal
];

function avatarPalette(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTES[h % AVATAR_PALETTES.length];
}

/** Full-bleed poster-shaped avatar for when no cover image is available */
function CriticPosterAvatar({ name, username }: { name: string; username: string }) {
  const p = avatarPalette(username);
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-3"
      style={{ backgroundColor: p.bg }}
    >
      {/* Ring + initial */}
      <div
        className="flex items-center justify-center rounded-full"
        style={{
          width: '52%',
          aspectRatio: '1',
          border: `2px solid ${p.ring}`,
          backgroundColor: `${p.ring}22`,
        }}
      >
        <span
          className="font-headline italic leading-none select-none"
          style={{ fontSize: '2rem', color: p.text }}
        >
          {initials}
        </span>
      </div>
      {/* Decorative lines */}
      <div className="flex flex-col items-center gap-1 opacity-30" style={{ color: p.ring }}>
        <div className="h-px w-8" style={{ backgroundColor: p.ring }} />
        <div className="h-px w-5" style={{ backgroundColor: p.ring }} />
      </div>
    </div>
  );
}

// ─── Placeholder components ──────────────────────────────────────────────────

function MasterListPlaceholder({ label }: { label: string }) {
  return (
    <div className="py-20 text-center border border-dashed border-outline-variant/30">
      <div className="mb-6 flex justify-center">
        <div className="flex items-end gap-2 opacity-20">
          {[5, 8, 6, 9, 7].map((h, i) => (
            <div key={i} className="w-6 bg-primary rounded-sm" style={{ height: `${h * 6}px` }} />
          ))}
        </div>
      </div>
      <p className="text-3xl font-headline italic text-on-surface-variant mb-3">
        The list is building.
      </p>
      <p className="text-sm font-label uppercase tracking-widest text-outline max-w-xs mx-auto">
        {label} rankings appear once enough critics have weighed in on the same titles.
      </p>
    </div>
  );
}

function FeaturedCriticPlaceholder() {
  const p = AVATAR_PALETTES[0];
  return (
    <div className="flex flex-col sm:flex-row items-center gap-8 py-10 px-8 border border-outline-variant/20">
      {/* Poster-shaped avatar placeholder */}
      <div className="w-32 sm:w-40 shrink-0 self-start" style={{ aspectRatio: '3/4' }}>
        <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ backgroundColor: p.bg }}>
          <div
            className="flex items-center justify-center rounded-full"
            style={{ width: '52%', aspectRatio: '1', border: `2px solid ${p.ring}`, backgroundColor: `${p.ring}22` }}
          >
            <span className="font-headline italic leading-none text-3xl" style={{ color: p.text }}>?</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="h-px w-8 opacity-30" style={{ backgroundColor: p.ring }} />
            <div className="h-px w-5 opacity-30" style={{ backgroundColor: p.ring }} />
          </div>
        </div>
      </div>
      <div>
        <p className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2">
          Featured Critic
        </p>
        <p className="font-headline italic text-on-surface text-2xl mb-3">
          Being chosen.
        </p>
        <p className="text-on-surface-variant text-sm font-body leading-relaxed max-w-xs">
          Our featured critic is currently being selected. Check back soon.
        </p>
      </div>
    </div>
  );
}

function CriticSpotlightPlaceholders() {
  // Use seed strings so each placeholder gets a distinct palette
  const seeds = ['alpha', 'beta', 'gamma', 'delta'];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {seeds.map((seed) => {
        const p = avatarPalette(seed);
        return (
          <div key={seed} className="flex flex-col opacity-50">
            <div className="w-full aspect-[3/4] overflow-hidden mb-3 relative">
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-3"
                style={{ backgroundColor: p.bg }}
              >
                <div
                  className="flex items-center justify-center rounded-full"
                  style={{ width: '52%', aspectRatio: '1', border: `2px solid ${p.ring}`, backgroundColor: `${p.ring}22` }}
                >
                  <span className="font-headline italic leading-none text-3xl" style={{ color: p.text }}>—</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="h-px w-8" style={{ backgroundColor: p.ring, opacity: 0.4 }} />
                  <div className="h-px w-5" style={{ backgroundColor: p.ring, opacity: 0.4 }} />
                </div>
              </div>
            </div>
            <div className="h-3 w-20 bg-surface-container rounded-sm mb-1" />
            <div className="h-2 w-14 bg-surface-container rounded-sm" />
          </div>
        );
      })}
      <div className="col-span-2 md:col-span-4 pt-2">
        <p className="font-label uppercase tracking-widest text-xs text-outline">
          Critics will appear here once accounts are marked as critics.
        </p>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const LIST_TABS: { type: ContentType; label: string; href: string; param: string }[] = [
  { type: ContentType.MOVIE,      label: 'Films',  href: '/movies', param: 'films'  },
  { type: ContentType.TV,         label: 'TV',     href: '/tv',     param: 'tv'     },
  { type: ContentType.VIDEO_GAME, label: 'Games',  href: '/games',  param: 'games'  },
];

function resolveListType(raw: string | undefined): ContentType {
  if (raw === 'tv')    return ContentType.TV;
  if (raw === 'games') return ContentType.VIDEO_GAME;
  return ContentType.MOVIE;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>;
}) {
  const { list: listParam } = await searchParams;
  const cookieStore = await cookies();
  const isLoggedIn = !!cookieStore.get('access_token');

  const activeType = isLoggedIn ? resolveListType(listParam) : ContentType.MOVIE;
  const activeTab = LIST_TABS.find((t) => t.type === activeType)!;

  const [consensusMovies, guestFeatured] = await Promise.all([
    isLoggedIn ? getTopByMedian(activeType, 3) : getTopByMedian(ContentType.MOVIE, 3),
    !isLoggedIn ? getGuestFeaturedList() : Promise.resolve(null),
  ]);

  const heroMovies = consensusMovies.slice(0, 3);
  const restMovies = consensusMovies.slice(3, 9);

  // ── Logged-in view ──────────────────────────────────────────────────────────
  if (isLoggedIn) {
    const [featuredCritic, spotlight] = await Promise.all([
      getAdminFeaturedUser(),
      getCriticSpotlight(4),
    ]);

    return (
      <>
        <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-16 sm:space-y-20">

          {/* ── Master List ─────────────────────────────────────────── */}
          <section>
            <div className="mb-6">
              <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-3 block">
                Consensus
              </span>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h2 className="text-3xl sm:text-4xl font-headline italic text-on-surface">Master List</h2>
                <div className="flex items-center gap-4">
                  <Link
                    href={activeTab.href}
                    className="font-label text-xs text-outline hover:text-primary transition-colors uppercase tracking-widest"
                  >
                    All {activeTab.label} →
                  </Link>
                  <Link
                    href="/review/new"
                    className="flex items-center gap-1.5 bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] text-xs px-5 py-2.5 hover:scale-105 transition-transform duration-200"
                  >
                    <span className="material-symbols-outlined text-base leading-none">add</span>
                    Add to List
                  </Link>
                </div>
              </div>
              {/* Type switcher */}
              <div className="flex gap-1 mt-5 border-b border-outline-variant/20">
                {LIST_TABS.map((tab) => (
                  <Link
                    key={tab.param}
                    href={tab.param === 'films' ? '/' : `/?list=${tab.param}`}
                    className={`font-label uppercase tracking-widest text-xs px-5 py-2.5 border-b-2 -mb-px transition-colors ${
                      tab.type === activeType
                        ? 'border-primary text-primary'
                        : 'border-transparent text-outline hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>

            {consensusMovies.length === 0 ? (
              <MasterListPlaceholder label={activeTab.label} />
            ) : (
              <div>
                {consensusMovies.slice(0, 10).map((row, index) => (
                  <Link key={row.contentItem.id} href={`/content/${row.contentItem.id}`}>
                    <div className="group flex items-center gap-3 sm:gap-4 py-3 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-2 -mx-2">
                      <span className="font-mono text-secondary text-sm w-5 shrink-0 text-right">
                        {index + 1}
                      </span>
                      {row.contentItem.coverImageUrl && (
                        <img
                          src={row.contentItem.coverImageUrl}
                          alt=""
                          className="w-7 h-10 object-cover opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-headline italic text-on-surface text-base sm:text-lg truncate">
                          {row.contentItem.title}
                        </p>
                        <p className="text-xs font-label uppercase tracking-widest text-outline">
                          {row.contentItem.releaseYear}
                          {row.contentItem.genres?.length > 0 &&
                            <span className="hidden sm:inline"> · {row.contentItem.genres[0].name}</span>}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-primary text-sm">
                          #{row.medianPosition % 1 === 0 ? row.medianPosition : row.medianPosition.toFixed(1)}
                        </p>
                        <p className="font-label text-[10px] uppercase tracking-widest text-outline">
                          {row.reviewCount} lists
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* ── Featured Critic ──────────────────────────────────────── */}
          <section>
            <div className="border-b border-outline-variant/20 pb-6 mb-8">
              <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2 block">
                Featured Critic
              </span>
              <h2 className="text-3xl sm:text-4xl font-headline italic text-on-surface">Spotlight</h2>
            </div>

            {!featuredCritic ? (
              <FeaturedCriticPlaceholder />
            ) : (
              <div className="flex flex-col sm:flex-row gap-6 sm:gap-8">
                <div className="w-40 sm:w-56 shrink-0">
                  <Link href={`/${featuredCritic.user.username}`}>
                    <div className="group">
                      <div className="w-full aspect-[3/4] bg-surface-container overflow-hidden mb-3">
                        {featuredCritic.list[0]?.contentItem?.coverImageUrl ? (
                          <img
                            src={featuredCritic.list[0].contentItem.coverImageUrl}
                            alt=""
                            className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                          />
                        ) : (
                          <CriticPosterAvatar
                            name={featuredCritic.user.displayName}
                            username={featuredCritic.user.username}
                          />
                        )}
                      </div>
                      <p className="font-label uppercase tracking-widest text-xs text-outline group-hover:text-primary transition-colors">
                        @{featuredCritic.user.username}
                      </p>
                      <p className="font-headline italic text-on-surface text-xl">
                        {featuredCritic.user.displayName}
                      </p>
                      {featuredCritic.user.isCritic && (
                        <span className="font-label text-[10px] uppercase tracking-widest text-secondary">
                          Critic
                        </span>
                      )}
                    </div>
                  </Link>
                </div>

                <div className="flex-1">
                  {featuredCritic.user.bio && (
                    <p className="text-on-surface-variant text-sm font-body leading-relaxed mb-6 italic">
                      &ldquo;{featuredCritic.user.bio}&rdquo;
                    </p>
                  )}

                  <p className="font-label uppercase tracking-widest text-xs text-outline mb-4">
                    Top Films
                  </p>

                  {featuredCritic.list.length === 0 ? (
                    <p className="text-outline text-sm font-label uppercase tracking-widest text-xs">
                      No films ranked yet.
                    </p>
                  ) : (
                    <div>
                      {featuredCritic.list.map((entry) => (
                        <Link key={entry.id} href={`/content/${entry.contentItem.id}`}>
                          <div className="group flex items-center gap-3 py-3 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-1 -mx-1">
                            <span className="font-mono text-outline text-sm w-5 shrink-0 text-right">
                              {entry.position}
                            </span>
                            {entry.contentItem.coverImageUrl && (
                              <img
                                src={entry.contentItem.coverImageUrl}
                                alt=""
                                className="w-6 h-9 object-cover opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-headline italic text-on-surface truncate">
                                {entry.contentItem.title}
                              </p>
                              <p className="text-xs font-label uppercase tracking-widest text-outline">
                                {entry.contentItem.releaseYear}
                              </p>
                            </div>
                          </div>
                        </Link>
                      ))}
                      <Link
                        href={`/${featuredCritic.user.username}`}
                        className="inline-block mt-4 font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
                      >
                        Full list →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* ── Critic Spotlight ─────────────────────────────────────── */}
          <section>
            <div className="border-b border-outline-variant/20 pb-6 mb-8">
              <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2 block">
                The Critics
              </span>
              <h2 className="text-3xl sm:text-4xl font-headline italic text-on-surface">Critic Spotlight</h2>
            </div>

            {spotlight.length === 0 ? (
              <CriticSpotlightPlaceholders />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {spotlight.map(({ user, topEntry }) => (
                  <Link key={user.id} href={`/${user.username}`}>
                    <div className="group flex flex-col">
                      <div className="w-full aspect-[3/4] bg-surface-container overflow-hidden mb-3 relative">
                        {topEntry?.contentItem?.coverImageUrl ? (
                          <>
                            <img
                              src={topEntry.contentItem.coverImageUrl}
                              alt=""
                              className="w-full h-full object-cover opacity-50 group-hover:opacity-80 group-hover:scale-105 transition-all duration-500"
                            />
                            {/* Overlay: #1 + film title */}
                            <div className="absolute inset-0 flex flex-col justify-end p-3 bg-gradient-to-t from-black/70 to-transparent">
                              <p className="font-mono text-white text-xs opacity-70">#1</p>
                              <p className="font-headline italic text-white text-sm leading-tight line-clamp-2">
                                {topEntry.contentItem.title}
                              </p>
                            </div>
                          </>
                        ) : (
                          <CriticPosterAvatar
                            name={user.displayName}
                            username={user.username}
                          />
                        )}
                      </div>
                      <p className="font-headline italic text-on-surface group-hover:text-primary transition-colors truncate">
                        {user.displayName}
                      </p>
                      <p className="font-label uppercase tracking-widest text-xs text-outline">
                        @{user.username}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

        </main>

        <footer className="w-full flex flex-col items-center gap-8 border-t border-outline-variant/20 bg-surface-container-lowest p-12">
          <span className="font-headline italic text-primary text-xl">theRank</span>
          <p className="font-label uppercase tracking-[0.2em] text-[10px] text-outline">
            © THERANK. ALL RIGHTS RESERVED.
          </p>
        </footer>
      </>
    );
  }

  // ── Guest view ──────────────────────────────────────────────────────────────
  return (
    <>
      <main>
        {/* Hero */}
        <section className="min-h-[600px] md:min-h-[921px] flex flex-col justify-center px-4 sm:px-8 md:px-24 py-20 relative overflow-hidden">
          <div className="z-10 max-w-5xl">
            <h1 className="text-7xl md:text-[10rem] font-headline italic leading-[0.85] tracking-tight mb-8">
              the Rank is <br />
              <span className="text-primary">the rating.</span>
            </h1>
            <p className="text-xl md:text-2xl font-light text-on-surface-variant max-w-xl leading-relaxed mb-12">
              A vertical hierarchy of everything. We don&apos;t use stars. We use position. If
              it&apos;s on top, it&apos;s the best. If it&apos;s not, it&apos;s below something
              else.
            </p>
            <div className="flex flex-col md:flex-row gap-12 items-start md:items-center">
              <Link
                href="/auth/register"
                className="bg-primary text-on-primary px-10 py-5 font-label font-bold uppercase tracking-[0.2em] hover:scale-105 transition-transform duration-300"
              >
                Start Your List
              </Link>
              <div className="flex items-center gap-4 group cursor-pointer">
                <div className="w-12 h-px bg-outline-variant group-hover:w-20 transition-all duration-500" />
                <span className="font-label uppercase tracking-widest text-sm text-secondary group-hover:text-primary transition-colors">
                  The Philosophy
                </span>
              </div>
            </div>
          </div>
          <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden lg:block opacity-5 pointer-events-none">
            <span className="text-[12rem] font-headline italic tracking-tighter whitespace-nowrap rotate-90 origin-center block text-on-surface">
              THE LIST
            </span>
          </div>
        </section>

        {/* Current Standings — consensus top movies */}
        <section className="py-32 bg-surface-container-lowest">
          <div className="px-4 sm:px-8 md:px-24 mb-16 md:mb-24">
            <div className="flex justify-between items-end border-b border-outline-variant/20 pb-8">
              <div>
                <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-4 block">
                  Current Standings
                </span>
                <h2 className="text-5xl font-headline italic text-on-surface">
                  Top Films
                </h2>
              </div>
              <Link
                href="/movies"
                className="hidden md:block font-label text-xs text-outline hover:text-primary transition-colors uppercase tracking-widest"
              >
                All Movies →
              </Link>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            {heroMovies.length === 0 ? (
              <div className="py-32 text-center">
                <p className="text-5xl font-headline italic text-on-surface-variant mb-6">
                  The list is building.
                </p>
                <p className="text-on-surface-variant text-lg mb-12">
                  Rankings will appear here once enough critics have weighed in.
                </p>
                <Link
                  href="/auth/register"
                  className="bg-primary text-on-primary px-10 py-5 font-label font-bold uppercase tracking-[0.2em] hover:scale-105 transition-transform duration-300"
                >
                  Add Your Voice
                </Link>
              </div>
            ) : (
              heroMovies.map((row, index) => (
                <Link key={row.contentItem.id} href={`/content/${row.contentItem.id}`}>
                  <div
                    className={`group flex flex-col md:flex-row items-center gap-12 py-16 px-8 hover:bg-surface-container-high transition-all duration-500 cursor-pointer ${
                      index > 0 ? 'border-t border-outline-variant/10' : ''
                    }`}
                  >
                    <div className="flex items-baseline gap-2 shrink-0">
                      <span className="text-9xl md:text-[12rem] font-body font-extrabold text-secondary leading-none">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center gap-4 mb-4">
                        <span className="font-label text-xs text-outline uppercase tracking-widest">
                          {row.contentItem.releaseYear}
                          {row.contentItem.genres?.length > 0 &&
                            ` · ${row.contentItem.genres[0].name}`}
                        </span>
                        <span className="font-label text-[10px] text-outline uppercase tracking-widest">
                          {row.reviewCount} {row.reviewCount === 1 ? 'list' : 'lists'} · median #{row.medianPosition % 1 === 0 ? row.medianPosition : row.medianPosition.toFixed(1)}
                        </span>
                      </div>
                      <h3 className="text-5xl md:text-7xl font-headline italic mb-4">
                        {row.contentItem.title}
                      </h3>
                    </div>
                    {row.contentItem.coverImageUrl && (
                      <div className="w-full md:w-64 aspect-[4/5] bg-surface overflow-hidden shrink-0">
                        <img
                          alt={row.contentItem.title}
                          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700"
                          src={row.contentItem.coverImageUrl}
                        />
                      </div>
                    )}
                  </div>
                </Link>
              ))
            )}
          </div>

          {/* Rest of top movies as compact list */}
          {restMovies.length > 0 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-8 border-t border-outline-variant/10">
              {restMovies.map((row, index) => (
                <Link key={row.contentItem.id} href={`/content/${row.contentItem.id}`}>
                  <div className="group flex items-center gap-4 py-4 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-2 -mx-2">
                    <span className="font-mono text-secondary text-sm w-6 shrink-0 text-right">
                      {index + 4}
                    </span>
                    {row.contentItem.coverImageUrl && (
                      <img
                        src={row.contentItem.coverImageUrl}
                        alt=""
                        className="w-7 h-10 object-cover opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-headline italic text-on-surface text-lg truncate">
                        {row.contentItem.title}
                      </p>
                      <p className="text-xs font-label uppercase tracking-widest text-outline">
                        {row.contentItem.releaseYear}
                        {row.contentItem.genres?.length > 0 &&
                          ` · ${row.contentItem.genres.slice(0, 2).map((g: any) => g.name).join(', ')}`}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-label text-[10px] uppercase tracking-widest text-outline">
                        {row.reviewCount} lists
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured List */}
        {guestFeatured && guestFeatured.list.length > 0 && (
          <section className="py-24 bg-background">
            <div className="max-w-5xl mx-auto px-4 sm:px-8">
              <div className="flex justify-between items-end border-b border-outline-variant/20 pb-6 mb-10">
                <div>
                  <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2 block">
                    Featured List
                  </span>
                  <h2 className="text-4xl font-headline italic text-on-surface">
                    <Link
                      href={`/${guestFeatured.user.username}`}
                      className="hover:text-primary transition-colors"
                    >
                      {guestFeatured.user.displayName}
                    </Link>
                    's Top Films
                  </h2>
                </div>
                <Link
                  href={`/${guestFeatured.user.username}`}
                  className="font-label text-xs text-outline hover:text-primary transition-colors uppercase tracking-widest"
                >
                  Full List →
                </Link>
              </div>

              <div>
                {guestFeatured.list.map((entry) => (
                  <Link key={entry.id} href={`/content/${entry.contentItem.id}`}>
                    <div className="group flex items-center gap-4 py-4 border-b border-outline-variant/10 hover:bg-surface-container transition-colors px-2 -mx-2">
                      <span className="font-mono text-outline text-sm w-6 shrink-0 text-right">
                        {entry.position}
                      </span>
                      {entry.contentItem.coverImageUrl && (
                        <img
                          src={entry.contentItem.coverImageUrl}
                          alt=""
                          className="w-7 h-10 object-cover opacity-60 group-hover:opacity-100 shrink-0 transition-opacity"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-headline italic text-on-surface text-lg truncate">
                          {entry.contentItem.title}
                        </p>
                        <p className="text-xs font-label uppercase tracking-widest text-outline">
                          {entry.contentItem.releaseYear}
                        </p>
                      </div>
                      {entry.review?.body && (
                        <p className="hidden md:block text-on-surface-variant text-sm italic max-w-xs truncate">
                          &ldquo;{entry.review.body}&rdquo;
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="py-40 px-8 text-center bg-surface-container-lowest">
          <h2 className="text-6xl md:text-8xl font-headline italic mb-12 text-on-surface">
            Start Your <br />
            List
          </h2>
          <p className="text-on-surface-variant max-w-lg mx-auto mb-16 leading-relaxed">
            No stars. No scores. Just a ranked list that tells people exactly where things stand
            relative to everything else you&apos;ve seen, played, or watched.
          </p>
          <Link
            href="/auth/register"
            className="inline-block bg-primary text-on-primary px-10 py-5 font-label font-bold uppercase tracking-[0.2em] hover:scale-105 transition-transform duration-300"
          >
            Create Your List
          </Link>
        </section>
      </main>

      <footer className="w-full flex flex-col items-center gap-8 border-t border-outline-variant/20 bg-surface-container-lowest p-12">
        <div className="flex flex-col md:flex-row gap-12 items-center">
          <span className="font-headline italic text-primary text-xl">theRank</span>
          <Link
            href="/auth/login"
            className="font-label uppercase tracking-[0.2em] text-[10px] text-outline hover:text-primary transition-all"
          >
            Sign In
          </Link>
          <Link
            href="/auth/register"
            className="font-label uppercase tracking-[0.2em] text-[10px] text-outline hover:text-primary transition-all"
          >
            Join
          </Link>
        </div>
        <p className="font-label uppercase tracking-[0.2em] text-[10px] text-outline">
          © THERANK. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </>
  );
}
