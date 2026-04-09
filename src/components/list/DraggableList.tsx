'use client';

import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Link from 'next/link';
import { ListEntry, ContentType } from '@/types';
import { listApi } from '@/lib/api/list';

const TYPE_LABELS: Record<ContentType, string> = {
  [ContentType.MOVIE]: 'Film',
  [ContentType.TV]: 'TV',
  [ContentType.VIDEO_GAME]: 'Game',
};

function SortableItem({ entry }: { entry: ListEntry }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: entry.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-4 py-4 px-2 border-b border-outline-variant/10 bg-background group"
    >
      <button
        {...attributes}
        {...listeners}
        className="text-outline hover:text-primary cursor-grab active:cursor-grabbing touch-none text-lg leading-none"
        aria-label="Drag to reorder"
      >
        ⠿
      </button>

      <span className="font-mono text-sm text-outline w-8 text-right shrink-0">
        {entry.position}
      </span>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-on-surface-variant group-hover:text-on-surface truncate transition-colors">
          {entry.contentItem.title}
        </p>
        <p className="text-xs font-label uppercase tracking-widest text-outline mt-0.5">
          {TYPE_LABELS[entry.contentItem.type]} · {entry.contentItem.releaseYear}
        </p>
      </div>

      {entry.review && (
        <Link
          href={`/review/${entry.review.id}/edit`}
          className="text-xs font-label uppercase tracking-widest text-outline hover:text-primary transition-colors shrink-0"
        >
          Edit
        </Link>
      )}
    </li>
  );
}

interface Props {
  initialEntries: ListEntry[];
}

export default function DraggableList({ initialEntries }: Props) {
  const [committed, setCommitted] = useState(initialEntries);
  const [pending, setPending] = useState<ListEntry[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const displayed = pending ?? committed;
  const hasChanges = pending !== null;

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const base = pending ?? committed;
    const oldIndex = base.findIndex((e) => e.id === active.id);
    const newIndex = base.findIndex((e) => e.id === over.id);
    const reordered = arrayMove(base, oldIndex, newIndex).map((e, i) => ({
      ...e,
      position: i + 1,
    }));

    setPending(reordered);
  };

  const handleConfirm = async () => {
    if (!pending) return;
    setSaving(true);
    setError('');
    try {
      await listApi.reorder(pending.map((e) => e.id));
      setCommitted(pending);
      setPending(null);
    } catch {
      setError('Failed to save — please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setPending(null);
    setError('');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-label uppercase tracking-widest text-outline">
          Drag to reorder
        </p>
        {hasChanges && (
          <p className="text-xs font-label uppercase tracking-widest text-primary animate-pulse">
            Unsaved changes
          </p>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={displayed.map((e) => e.id)}
          strategy={verticalListSortingStrategy}
        >
          <ol>
            {displayed.map((entry) => (
              <SortableItem key={entry.id} entry={entry} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {/* Confirm / discard bar */}
      {hasChanges && (
        <div className="mt-6 pt-6 border-t border-outline-variant/20 flex items-center gap-6">
          <button
            onClick={handleConfirm}
            disabled={saving}
            className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-8 py-3 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
          >
            {saving ? 'Saving...' : 'Confirm new order'}
          </button>
          <button
            onClick={handleDiscard}
            disabled={saving}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors disabled:opacity-50"
          >
            Discard changes
          </button>
          {error && (
            <p className="text-xs font-label text-error">{error}</p>
          )}
        </div>
      )}
    </div>
  );
}
