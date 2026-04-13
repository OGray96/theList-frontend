'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { reviewsApi } from '@/lib/api/reviews';
import { Review } from '@/types';

export default function EditReviewPage({
  params,
}: {
  params: { reviewId: string };
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [review, setReview] = useState<Review | null>(null);
  const [body, setBody] = useState('');
  const [dateReviewed, setDateReviewed] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) router.replace('/auth/login');
  }, [user, loading, router]);

  useEffect(() => {
    reviewsApi.getOne(params.reviewId).then((r) => {
      setReview(r);
      setBody(r.body ?? '');
      setDateReviewed(r.dateReviewed?.slice(0, 10) ?? '');
    });
  }, [params.reviewId]);

  useEffect(() => {
    if (review && textareaRef.current) {
      textareaRef.current.focus();
      // Place cursor at end
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [review]);

  if (loading || !review) return null;
  if (review.reviewerId !== user?.id) {
    router.replace(`/review/${params.reviewId}`);
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await reviewsApi.update(params.reviewId, { body, dateReviewed });
      router.push(`/review/${params.reviewId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await reviewsApi.delete(params.reviewId);
      router.push(`/${user!.username}`);
    } catch (err: any) {
      setError(err.message || 'Failed to delete');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const cover = review.contentItem.coverImageUrl;

  return (
    <div className="min-h-screen">
      {/* Header — content identity */}
      <div className="border-b border-outline-variant/20 bg-surface-container-lowest">
        <div className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
          <Link
            href={`/review/${params.reviewId}`}
            className="inline-flex items-center gap-1 font-label uppercase tracking-widest text-xs text-outline hover:text-primary transition-colors mb-6"
          >
            <span className="material-symbols-outlined text-base leading-none">arrow_back</span>
            Back to review
          </Link>

          <div className="flex items-center gap-4">
            {cover ? (
              <img
                src={cover}
                alt=""
                className="w-12 shrink-0 object-cover"
                style={{ height: '68px' }}
              />
            ) : (
              <div
                className="w-12 shrink-0 bg-surface flex items-center justify-center"
                style={{ height: '68px' }}
              >
                <span className="material-symbols-outlined text-outline opacity-40 text-2xl">movie</span>
              </div>
            )}
            <div>
              <p className="font-label uppercase tracking-[0.3em] text-xs text-secondary mb-1">
                Editing Review
              </p>
              <h1 className="font-headline italic text-on-surface text-2xl sm:text-3xl leading-tight">
                {review.contentItem.title}
              </h1>
              <p className="font-label uppercase tracking-widest text-xs text-outline mt-1">
                {review.contentItem.releaseYear}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto px-4 sm:px-8 py-8 space-y-0">
        {error && (
          <div className="bg-error/10 border border-error/30 text-error px-4 py-3 mb-6 text-sm font-label">
            {error}
          </div>
        )}

        {/* Review body */}
        <div className="pb-8 border-b border-outline-variant/10">
          <label className="block font-label uppercase tracking-[0.3em] text-xs text-secondary mb-4">
            Your Review
          </label>
          <textarea
            ref={textareaRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={12}
            placeholder="Write your thoughts..."
            className="w-full bg-transparent border-0 text-on-surface placeholder-outline/40 focus:outline-none font-body text-base leading-relaxed resize-none"
          />
          {body.length > 0 && (
            <p className="text-outline text-xs font-label mt-1 text-right">
              {body.split(/\s+/).filter(Boolean).length} words
            </p>
          )}
        </div>

        {/* Date */}
        <div className="py-6 flex items-center gap-4 border-b border-outline-variant/10">
          <label className="font-label uppercase tracking-widest text-xs text-outline shrink-0">
            Date watched
          </label>
          <input
            type="date"
            value={dateReviewed}
            onChange={(e) => setDateReviewed(e.target.value)}
            className="bg-transparent border-0 border-b border-outline-variant text-on-surface-variant font-body text-sm focus:outline-none focus:border-primary pb-1 transition-colors"
          />
        </div>

        {/* Actions */}
        <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="submit"
            disabled={submitting || !body.trim()}
            className="flex-1 sm:flex-none bg-primary text-on-primary font-label font-bold uppercase tracking-[0.2em] px-10 py-4 hover:scale-105 transition-transform duration-200 disabled:opacity-50 disabled:hover:scale-100"
          >
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
          <Link
            href={`/review/${params.reviewId}`}
            className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors text-center py-4 sm:py-0"
          >
            Cancel
          </Link>

          {/* Delete — separated, requires confirmation */}
          <div className="sm:ml-auto flex items-center gap-3">
            {confirmDelete ? (
              <>
                <span className="font-label uppercase tracking-widest text-xs text-outline">
                  Are you sure?
                </span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="font-label uppercase tracking-widest text-xs text-error hover:text-on-surface transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Yes, delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="font-label uppercase tracking-widest text-xs text-outline hover:text-on-surface transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="font-label uppercase tracking-widest text-xs text-outline hover:text-error transition-colors"
              >
                Delete review
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
