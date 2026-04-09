import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Review, ContentType } from '@/types';

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Cinema',
  [ContentType.TV]: 'Television',
  [ContentType.VIDEO_GAME]: 'Video Game',
};

async function getReview(id: string): Promise<Review | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/reviews/${id}`,
      { next: { revalidate: 30 } },
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function ReviewPage({
  params,
}: {
  params: { reviewId: string };
}) {
  const review = await getReview(params.reviewId);
  if (!review) notFound();

  const { contentItem, reviewer, body, dateReviewed, listEntry } = review;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16">
      {/* Breadcrumb */}
      {reviewer && (
        <div className="mb-12">
          <Link
            href={`/${reviewer.username}`}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
          >
            ← {reviewer.displayName}&apos;s List
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="mb-12">
        <div className="flex flex-wrap items-center gap-3 mb-4 font-label uppercase tracking-widest text-xs text-outline">
          <span>{TYPE_LABELS[contentItem.type]}</span>
          <span>·</span>
          <span>{contentItem.releaseYear}</span>
          {contentItem.genres.map((g) => (
            <span key={g.id}>· {g.name}</span>
          ))}
          <span>·</span>
          <span>
            {new Date(dateReviewed).toLocaleDateString('en-GB', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
        </div>

        <h1 className="text-6xl font-headline italic text-on-surface leading-tight">
          {contentItem.title}
        </h1>

        {listEntry && reviewer && (
          <p className="mt-4 font-label uppercase tracking-widest text-xs text-outline">
            #{listEntry.position} on{' '}
            <Link
              href={`/${reviewer.username}`}
              className="text-primary hover:text-on-surface transition-colors"
            >
              {reviewer.displayName}&apos;s list
            </Link>
          </p>
        )}
      </div>

      {/* Review body */}
      <div className="border-t border-outline-variant/20 pt-12">
        <p className="text-on-surface-variant leading-relaxed text-lg whitespace-pre-wrap font-body">
          {body}
        </p>
      </div>

      {/* Footer */}
      {reviewer && (
        <div className="mt-16 pt-8 border-t border-outline-variant/10">
          <Link
            href={`/${reviewer.username}`}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
          >
            View full list →
          </Link>
        </div>
      )}
    </div>
  );
}
