import Link from 'next/link';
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

async function getFeaturedUser(): Promise<{ user: User; list: ListEntry[] } | null> {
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

export default async function HomePage() {
  const [consensusMovies, featured] = await Promise.all([
    getTopByMedian(ContentType.MOVIE, 3),
    getFeaturedUser(),
  ]);

  const heroMovies = consensusMovies.slice(0, 3);
  const restMovies = consensusMovies.slice(3, 9);

  return (
    <>
      <main>
        {/* Hero */}
        <section className="min-h-[600px] md:min-h-[921px] flex flex-col justify-center px-4 sm:px-8 md:px-24 py-20 relative overflow-hidden">
          <div className="z-10 max-w-5xl">
            <h1 className="text-7xl md:text-[10rem] font-headline italic leading-[0.85] tracking-tight mb-8">
              the List is <br />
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
        {featured && featured.list.length > 0 && (
          <section className="py-24 bg-background">
            <div className="max-w-5xl mx-auto px-4 sm:px-8">
              <div className="flex justify-between items-end border-b border-outline-variant/20 pb-6 mb-10">
                <div>
                  <span className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-2 block">
                    Featured List
                  </span>
                  <h2 className="text-4xl font-headline italic text-on-surface">
                    <Link
                      href={`/${featured.user.username}`}
                      className="hover:text-primary transition-colors"
                    >
                      {featured.user.displayName}
                    </Link>
                    's Top Films
                  </h2>
                </div>
                <Link
                  href={`/${featured.user.username}`}
                  className="font-label text-xs text-outline hover:text-primary transition-colors uppercase tracking-widest"
                >
                  Full List →
                </Link>
              </div>

              <div>
                {featured.list.map((entry) => (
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
          <span className="font-headline italic text-primary text-xl">theList</span>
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
          © THELIST. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </>
  );
}
