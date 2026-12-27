import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Link2,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../api/client.js';
import { formatNumber } from '../utils/formatters.js';
import {
  CATEGORY_BADGE_TONES,
  RATING_SHORTCUTS,
  RATING_STYLES,
  REVIEW_RATINGS,
  STATE_BADGE_TONES,
  isTypingTarget,
  previewIntervalLabel,
} from '../utils/flashcards.js';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
} from '../components/ui/index.js';

export function FlashcardReviewPage() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.resolvedLanguage || i18n.language;
  const queryClient = useQueryClient();

  const [isRevealed, setIsRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [reviewError, setReviewError] = useState('');

  const dueQuery = useQuery({
    queryKey: ['flashcards', 'due', 'session'],
    queryFn: async () => {
      const response = await apiClient.get('/flashcards/due', {
        params: { page: 1, limit: 50 },
      });
      return response.data;
    },
    refetchOnWindowFocus: false,
  });

  const dueCards = dueQuery.data?.data ?? [];
  const totalRemaining = dueQuery.data?.pagination?.total ?? dueCards.length;
  const currentCard = dueCards[0] ?? null;

  const reviewMutation = useMutation({
    mutationFn: async ({ id, rating }) => {
      const response = await apiClient.post(`/flashcards/${id}/review`, {
        rating,
      });
      return response.data?.data;
    },
    onMutate: () => {
      setReviewError('');
    },
    onSuccess: (result) => {
      setReviewedCount((count) => count + 1);
      setIsRevealed(false);

      if (result?.flashcard?.id) {
        queryClient.setQueryData(
          ['flashcards', 'detail', result.flashcard.id],
          result.flashcard,
        );
        queryClient.invalidateQueries({
          queryKey: ['flashcards', 'history', result.flashcard.id],
        });
      }

      // Refresh the due queue and stats from the backend after every review
      queryClient.invalidateQueries({ queryKey: ['flashcards', 'due'] });
      queryClient.invalidateQueries({ queryKey: ['flashcards', 'stats'] });
      queryClient.invalidateQueries({ queryKey: ['flashcards', 'list'] });
    },
    onError: (err) => {
      if (err?.response?.status === 409) {
        setReviewError(t('flashcards.review.conflictError'));
        setIsRevealed(false);
        queryClient.invalidateQueries({ queryKey: ['flashcards', 'due'] });
        return;
      }
      setReviewError(t('flashcards.review.reviewError'));
    },
  });

  const handleReveal = useCallback(() => {
    if (!currentCard || isRevealed || reviewMutation.isPending) return;
    setIsRevealed(true);
  }, [currentCard, isRevealed, reviewMutation.isPending]);

  const handleRate = useCallback(
    (rating) => {
      if (!currentCard || !isRevealed || reviewMutation.isPending) return;
      reviewMutation.mutate({ id: currentCard.id, rating });
    },
    [currentCard, isRevealed, reviewMutation],
  );

  // Keyboard shortcuts: Space to reveal, 1-4 to rate (disabled while typing)
  useEffect(() => {
    const onKeyDown = (event) => {
      if (isTypingTarget(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!currentCard || reviewMutation.isPending) return;

      if (event.code === 'Space' && !isRevealed) {
        event.preventDefault();
        handleReveal();
        return;
      }

      if (isRevealed) {
        const keyMap = {
          1: 'AGAIN',
          2: 'HARD',
          3: 'GOOD',
          4: 'EASY',
        };
        const rating = keyMap[event.key];
        if (rating) {
          event.preventDefault();
          handleRate(rating);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard, isRevealed, reviewMutation.isPending, handleReveal, handleRate]);

  const totalForBar = reviewedCount + totalRemaining;
  const progressPct =
    totalForBar > 0 ? Math.round((reviewedCount / totalForBar) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/flashcards"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('flashcards.review.backToFlashcards')}
        </Link>

        <span className="text-xs font-medium text-slate-500">
          {t('flashcards.review.progress', {
            reviewed: formatNumber(reviewedCount, currentLang),
            remaining: formatNumber(totalRemaining, currentLang),
          })}
        </span>
      </div>

      {/* Session progress bar */}
      <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
        <div
          className="h-full rounded-full bg-[#6366F1] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {dueQuery.isLoading ? (
        <Card>
          <CardContent className="p-8 space-y-4">
            <div className="h-5 w-24 rounded-full bg-slate-200/70 animate-pulse" />
            <div className="h-10 w-3/4 rounded-lg bg-slate-200/70 animate-pulse" />
            <div className="h-10 w-full rounded-xl bg-slate-100 animate-pulse mt-6" />
          </CardContent>
        </Card>
      ) : dueQuery.isError ? (
        <Card className="border-rose-200 bg-rose-50/40">
          <CardContent className="py-10 flex flex-col items-center text-center gap-3">
            <AlertCircle className="h-8 w-8 text-rose-500" />
            <p className="text-sm text-rose-700">
              {t('flashcards.review.loadError')}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => dueQuery.refetch()}
            >
              {t('flashcards.review.retry')}
            </Button>
          </CardContent>
        </Card>
      ) : !currentCard ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={reviewedCount > 0 ? CheckCircle2 : Sparkles}
              title={
                reviewedCount > 0
                  ? t('flashcards.review.completeTitle')
                  : t('flashcards.review.emptyTitle')
              }
              description={
                reviewedCount > 0
                  ? t('flashcards.review.completeDescription', {
                      count: formatNumber(reviewedCount, currentLang),
                    })
                  : t('flashcards.review.emptyDescription')
              }
            />
            <div className="mt-4 flex justify-center">
              <Link to="/flashcards">
                <Button variant="secondary" size="sm">
                  {t('flashcards.review.backToFlashcards')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviewError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          <Card className="overflow-hidden">
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={STATE_BADGE_TONES[currentCard.state] || 'neutral'}
                  >
                    {t(`flashcards.states.${currentCard.state}`)}
                  </Badge>
                  <Badge
                    tone={CATEGORY_BADGE_TONES[currentCard.category] || 'neutral'}
                  >
                    {t(`notes.categories.${currentCard.category}`)}
                  </Badge>
                </div>

                {currentCard.note && (
                  <Link
                    to={`/notes/${currentCard.note.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6366F1] hover:underline"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {currentCard.note.title}
                  </Link>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {t('flashcards.review.questionLabel')}
                </p>
                <p className="mt-2 text-lg sm:text-xl font-semibold text-[#0F172A] whitespace-pre-wrap break-words leading-relaxed">
                  {currentCard.question}
                </p>
              </div>

              {isRevealed && (
                <div className="border-t border-slate-100 pt-5 flashcard-answer-reveal">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t('flashcards.review.answerLabel')}
                  </p>
                  <p className="mt-2 text-base text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
                    {currentCard.answer}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {!isRevealed ? (
            <div className="space-y-2 text-center">
              <Button
                type="button"
                onClick={handleReveal}
                disabled={reviewMutation.isPending}
                className="w-full h-12 text-base"
              >
                <Eye className="h-4 w-4" />
                {t('flashcards.review.showAnswer')}
              </Button>
              <p className="text-xs text-slate-400">
                {t('flashcards.review.flipHint')}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {REVIEW_RATINGS.map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() => handleRate(rating)}
                    className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6366F1]/25 ${RATING_STYLES[rating]}`}
                  >
                    <span>{t(`flashcards.ratings.${rating}`)}</span>
                    <span className="mt-0.5 text-xs font-normal opacity-80">
                      {previewIntervalLabel(currentCard, rating, t)} · [
                      {RATING_SHORTCUTS[rating]}]
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 text-center">
                {reviewMutation.isPending
                  ? t('flashcards.review.submitting')
                  : t('flashcards.review.rateHint')}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
