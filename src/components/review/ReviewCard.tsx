import Link from 'next/link';
import { Review, ContentType } from '@/types';

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Film',
  [ContentType.TV]: 'TV',
  [ContentType.VIDEO_GAME]: 'Game',
};

const TYPE_COLORS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'bg-blue-900 text-blue-300',
  [ContentType.TV]: 'bg-purple-900 text-purple-300',
  [ContentType.VIDEO_GAME]: 'bg-green-900 text-green-300',
};

interface Props {
  review: Review;
  position?: number;
}

export default function ReviewCard({ review, position }: Props) {
  const { contentItem, reviewer, body, dateReviewed } = review;

  return (
    <article className="bg-slate-900 border border-slate-800 rounded-lg p-5 hover:border-slate-700 transition-colors">
      <div className="flex gap-4">
        {position !== undefined && (
          <div className="text-3xl font-bold text-slate-600 w-10 text-right shrink-0 pt-0.5">
            {position}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start gap-2 mb-2">
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${TYPE_COLORS[contentItem.type]}`}
            >
              {TYPE_LABELS[contentItem.type]}
            </span>
            {contentItem.genres.slice(0, 2).map((g) => (
              <span
                key={g.id}
                className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400"
              >
                {g.name}
              </span>
            ))}
            <span className="text-xs text-slate-500">{contentItem.releaseYear}</span>
          </div>

          <Link href={`/review/${review.id}`}>
            <h2 className="text-lg font-semibold text-white hover:text-indigo-400 transition-colors">
              {contentItem.title}
            </h2>
          </Link>

          {reviewer && (
            <p className="text-sm text-slate-500 mt-0.5">
              reviewed by{' '}
              <Link
                href={`/${reviewer.username}`}
                className="text-slate-400 hover:text-white transition-colors"
              >
                {reviewer.displayName}
              </Link>{' '}
              · {new Date(dateReviewed).getFullYear()}
            </p>
          )}

          <p className="text-slate-400 text-sm mt-3 line-clamp-3">{body}</p>

          <Link
            href={`/review/${review.id}`}
            className="inline-block mt-3 text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Read review →
          </Link>
        </div>
      </div>
    </article>
  );
}
