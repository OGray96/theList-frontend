'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { reviewsApi } from '@/lib/api/reviews';
import { contentApi } from '@/lib/api/content';
import { getGenresForType } from '@/lib/genres';
import { Review } from '@/types';

const inputClass =
  'w-full bg-surface border border-outline-variant px-4 py-3 text-on-surface placeholder-outline focus:outline-none focus:border-primary font-body text-sm';
const labelClass =
  'block font-label uppercase tracking-widest text-xs text-outline mb-2';

export default function EditReviewPage({
  params,
}: {
  params: { reviewId: string };
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [review, setReview] = useState<Review | null>(null);
  const [body, setBody] = useState('');
  const [dateReviewed, setDateReviewed] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [user, loading, router]);

  useEffect(() => {
    reviewsApi.getOne(params.reviewId).then((r) => {
      setReview(r);
      setBody(r.body);
      setDateReviewed(r.dateReviewed?.slice(0, 10) ?? '');
      setGenres(r.contentItem.genres.map((g) => g.name));
    });
  }, [params.reviewId]);

  if (loading || !review) return null;
  if (review.reviewerId !== user?.id) {
    router.replace(`/review/${params.reviewId}`);
    return null;
  }

  const availableGenres = getGenresForType(review.contentItem.type);

  const toggleGenre = (genre: string) =>
    setGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre],
    );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await Promise.all([
        reviewsApi.update(params.reviewId, { body, dateReviewed }),
        contentApi.updateGenres(review.contentItem.id, genres),
      ]);
      router.push(`/review/${params.reviewId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this review? This will also remove it from your list.')) return;
    setDeleting(true);
    try {
      await reviewsApi.delete(params.reviewId);
      router.push(`/${user!.username}`);
    } catch (err: any) {
      setError(err.message || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16">
      {/* Breadcrumb */}
      <div className="mb-12">
        <Link
          href={`/review/${params.reviewId}`}
          className="font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors"
        >
          ← Back to review
        </Link>
      </div>

      {/* Header */}
      <div className="mb-10 border-b border-outline-variant/20 pb-8">
        <span className="font-label uppercase tracking-[0.3em] text-xs text-primary mb-2 block">
          Edit
        </span>
        <h1 className="text-4xl font-headline italic text-on-surface">
          {review.contentItem.title}
        </h1>
        <p className="text-outline font-label uppercase tracking-widest text-xs mt-2">
          {review.contentItem.releaseYear}
        </p>
      </div>

      {error && (
        <div className="bg-error/10 border border-error/30 text-error px-4 py-3 mb-8 text-sm font-label">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Review body */}
        <div>
          <label className={labelClass}>Review</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={8}
            className={`${inputClass} resize-y`}
          />
        </div>

        {/* Date */}
        <div className="max-w-xs">
          <label className={labelClass}>Date reviewed</label>
          <input
            type="date"
            value={dateReviewed}
            onChange={(e) => setDateReviewed(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        {/* Genres */}
        <div>
          <label className={labelClass}>Genres</label>
          <div className="flex flex-wrap gap-2">
            {availableGenres.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`px-3 py-1.5 text-xs font-label uppercase tracking-widest border transition-colors ${
                  genres.includes(genre)
                    ? 'bg-primary border-primary text-on-primary'
                    : 'border-outline-variant text-outline hover:border-primary hover:text-primary'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-8 py-3 hover:scale-105 transition-transform duration-300 disabled:opacity-50 disabled:hover:scale-100"
            >
              {submitting ? 'Saving...' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors"
            >
              Cancel
            </button>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-error transition-colors disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Delete review'}
          </button>
        </div>
      </form>
    </div>
  );
}
