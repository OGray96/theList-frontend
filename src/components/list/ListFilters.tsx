'use client';

import { ContentType } from '@/types';

interface Filters {
  type: string;
  genre: string;
  year: string;
}

interface Props {
  filters: Filters;
  genres: string[];
  years: number[];
  onChange: (filters: Filters) => void;
}

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: ContentType.MOVIE, label: 'Films' },
  { value: ContentType.TV, label: 'TV' },
  { value: ContentType.VIDEO_GAME, label: 'Games' },
];

const selectClass =
  'bg-surface border border-outline-variant px-3 py-2 text-xs font-label uppercase tracking-widest text-on-surface-variant focus:outline-none focus:border-primary cursor-pointer';

export default function ListFilters({ filters, genres, years, onChange }: Props) {
  const set = (key: keyof Filters, value: string) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <select
        value={filters.type}
        onChange={(e) => set('type', e.target.value)}
        className={selectClass}
      >
        {TYPE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <select
        value={filters.genre}
        onChange={(e) => set('genre', e.target.value)}
        className={selectClass}
      >
        <option value="">All Genres</option>
        {genres.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>

      <select
        value={filters.year}
        onChange={(e) => set('year', e.target.value)}
        className={selectClass}
      >
        <option value="">All Years</option>
        {years.map((y) => (
          <option key={y} value={String(y)}>
            {y}
          </option>
        ))}
      </select>

      {(filters.type || filters.genre || filters.year) && (
        <button
          onClick={() => onChange({ type: '', genre: '', year: '' })}
          className="text-xs font-label uppercase tracking-widest text-outline hover:text-primary transition-colors"
        >
          Clear
        </button>
      )}
    </div>
  );
}
