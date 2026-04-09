'use client';

import { useState, useEffect, useRef } from 'react';
import { ContentItem, ContentType } from '@/types';
import { contentApi } from '@/lib/api/content';

interface Props {
  onSelect: (item: ContentItem) => void;
  onCreateNew: (data: {
    title: string;
    type: ContentType;
    releaseYear: number;
    genres: string[];
  }) => void;
}

export default function ContentSearch({ onSelect, onCreateNew }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ContentItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newType, setNewType] = useState<ContentType>(ContentType.MOVIE);
  const [newYear, setNewYear] = useState(new Date().getFullYear());
  const [newGenres, setNewGenres] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const items = await contentApi.search({ search: query });
        setResults(items);
      } catch {
        setResults([]);
      }
    }, 300);
  }, [query]);

  if (showCreate) {
    return (
      <div className="space-y-3 p-4 bg-slate-900 rounded-lg border border-slate-700">
        <h3 className="text-sm font-semibold text-slate-300">Add new content</h3>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title"
          className="input-field w-full"
        />
        <div className="flex gap-3">
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as ContentType)}
            className="input-field flex-1"
          >
            <option value={ContentType.MOVIE}>Film</option>
            <option value={ContentType.TV}>TV</option>
            <option value={ContentType.VIDEO_GAME}>Game</option>
          </select>
          <input
            type="number"
            value={newYear}
            onChange={(e) => setNewYear(parseInt(e.target.value))}
            className="input-field w-28"
            placeholder="Year"
          />
        </div>
        <input
          value={newGenres}
          onChange={(e) => setNewGenres(e.target.value)}
          placeholder="Genres (comma-separated, e.g. Action, Sci-Fi)"
          className="input-field w-full"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              onCreateNew({
                title: query,
                type: newType,
                releaseYear: newYear,
                genres: newGenres
                  .split(',')
                  .map((g) => g.trim())
                  .filter(Boolean),
              })
            }
            className="btn-primary text-sm"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(false)}
            className="btn-secondary text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a film, TV show, or game..."
        className="input-field w-full"
      />

      {query && (
        <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-700 rounded-lg overflow-hidden shadow-xl">
          {results.length > 0 ? (
            <ul>
              {results.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      setQuery('');
                      setResults([]);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-800 transition-colors"
                  >
                    <span className="text-white">{item.title}</span>
                    <span className="text-slate-500 text-sm ml-2">
                      {item.type} · {item.releaseYear}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="w-full text-left px-4 py-2.5 text-indigo-400 hover:bg-slate-800 transition-colors text-sm border-t border-slate-800"
          >
            + Add "{query}" as new content
          </button>
        </div>
      )}
    </div>
  );
}
