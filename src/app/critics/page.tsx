import Link from 'next/link';
import { User } from '@/types';

async function getCritics(): Promise<User[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/users/critics`,
      { cache: 'no-store' },
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

async function getListCount(username: string): Promise<number> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/list/${username}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return 0;
    const list = await res.json();
    return list.length;
  } catch {
    return 0;
  }
}

export default async function CriticsPage() {
  const critics = await getCritics();

  const criticsWithCounts = await Promise.all(
    critics.map(async (critic) => ({
      ...critic,
      listCount: await getListCount(critic.username),
    })),
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16">
      {/* Header */}
      <div className="mb-16 border-b border-outline-variant/20 pb-12">
        <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-4 block">
          The Voices
        </span>
        <h1 className="text-6xl md:text-7xl font-headline italic text-on-surface leading-tight mb-6">
          Our Critics
        </h1>
        <p className="text-on-surface-variant text-lg max-w-xl leading-relaxed">
          These are the curators whose lists shape the ranking. Browse their
          lists to understand their taste before you trust their position.
        </p>
      </div>

      {/* Critics grid */}
      {criticsWithCounts.length === 0 ? (
        <div className="py-32 text-center">
          <p className="text-4xl font-headline italic text-on-surface-variant mb-4">
            No critics yet.
          </p>
          <p className="text-outline font-label uppercase tracking-widest text-xs">
            Check back soon.
          </p>
        </div>
      ) : (
        <div className="space-y-px">
          {criticsWithCounts.map((critic, index) => (
            <Link key={critic.id} href={`/${critic.username}`}>
              <div className="group flex items-center justify-between py-8 px-4 hover:bg-surface-container transition-all duration-300 border-b border-outline-variant/10">
                <div className="flex items-center gap-8">
                  <span className="font-mono text-outline text-sm w-6 shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h2 className="text-2xl font-headline italic text-on-surface group-hover:text-primary transition-colors">
                      {critic.displayName}
                    </h2>
                    <p className="text-outline font-label uppercase tracking-widest text-xs mt-1">
                      @{critic.username}
                      {critic.listCount > 0 && (
                        <span className="ml-3 text-secondary">
                          {critic.listCount} {critic.listCount === 1 ? 'entry' : 'entries'}
                        </span>
                      )}
                    </p>
                    {critic.bio && (
                      <p className="text-on-surface-variant text-sm mt-2 max-w-xl">
                        {critic.bio}
                      </p>
                    )}
                  </div>
                </div>
                <span className="font-label uppercase tracking-widest text-xs text-outline group-hover:text-primary transition-colors shrink-0 ml-8">
                  View List →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
