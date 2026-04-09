import Link from 'next/link';
import { ListEntry, ContentType } from '@/types';

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Film',
  [ContentType.TV]: 'TV',
  [ContentType.VIDEO_GAME]: 'Game',
};

interface Props {
  entries: ListEntry[];
}

export default function RankedList({ entries }: Props) {
  if (entries.length === 0) {
    return (
      <div className="py-24 text-center text-outline font-label uppercase tracking-widest text-xs">
        Nothing here yet.
      </div>
    );
  }

  return (
    <ol>
      {entries.map((entry) => {
        const { contentItem, review, position } = entry;
        return (
          <li
            key={entry.id}
            className="flex items-center gap-4 py-4 px-2 border-b border-outline-variant/10 hover:bg-surface-container transition-colors group"
          >
            <span className="font-mono text-sm text-outline w-8 text-right shrink-0">
              {position}
            </span>

            <div className="flex-1 min-w-0">
              {review ? (
                <Link
                  href={`/review/${review.id}`}
                  className="font-medium text-on-surface-variant group-hover:text-on-surface truncate block hover:text-primary transition-colors"
                >
                  {contentItem.title}
                </Link>
              ) : (
                <span className="font-medium text-on-surface-variant truncate block">
                  {contentItem.title}
                </span>
              )}
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-label uppercase tracking-widest text-outline">
                  {TYPE_LABELS[contentItem.type]}
                </span>
                <span className="text-outline text-xs">·</span>
                <span className="text-xs text-outline">{contentItem.releaseYear}</span>
                {contentItem.genres.slice(0, 2).map((g) => (
                  <span key={g.id} className="text-xs text-outline">
                    · {g.name}
                  </span>
                ))}
              </div>
            </div>

            {review && (
              <Link
                href={`/review/${review.id}`}
                className="text-xs font-label uppercase tracking-widest text-outline group-hover:text-primary transition-colors shrink-0"
              >
                Read →
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}
