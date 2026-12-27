import { NOTE_CATEGORIES, CATEGORY_BADGE_TONES, MAX_TAGS_PER_NOTE, MAX_TAG_LENGTH, normalizeTagInput } from './notes.js';

export const FLASHCARD_STATES = ['NEW', 'LEARNING', 'REVIEW'];
export const REVIEW_RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export const STATE_BADGE_TONES = {
  NEW: 'indigo',
  LEARNING: 'warning',
  REVIEW: 'success',
};

export const RATING_BADGE_TONES = {
  AGAIN: 'danger',
  HARD: 'warning',
  GOOD: 'indigo',
  EASY: 'success',
};

export const RATING_STYLES = {
  AGAIN: 'border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 hover:border-rose-300',
  HARD: 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100 hover:border-amber-300',
  GOOD: 'border-indigo-200 bg-[#EEF2FF] text-[#4F46E5] hover:bg-indigo-100 hover:border-indigo-300',
  EASY: 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300',
};

export const RATING_SHORTCUTS = {
  AGAIN: '1',
  HARD: '2',
  GOOD: '3',
  EASY: '4',
};

export { NOTE_CATEGORIES, CATEGORY_BADGE_TONES, MAX_TAGS_PER_NOTE, MAX_TAG_LENGTH, normalizeTagInput };

const MIN_EASE_FACTOR = 1.3;
const SM2_QUALITY = {
  AGAIN: 0,
  HARD: 3,
  GOOD: 4,
  EASY: 5,
};

function calculateNextEase(currentEase, quality) {
  const deficit = 5 - quality;
  const delta = 0.1 - deficit * (0.08 + deficit * 0.02);
  return Math.max(MIN_EASE_FACTOR, currentEase + delta);
}

/**
 * Mirrors the backend Phase 2 SM-2 scheduler for display-only interval previews
 * on the Again / Hard / Good / Easy review buttons before submission.
 */
export function previewIntervalLabel(card, rating, t) {
  if (!card) return '';

  const state = card.state || 'NEW';
  const step = Number.isInteger(card.learningStep) ? card.learningStep : 0;
  const ease = typeof card.easeFactor === 'number' && Number.isFinite(card.easeFactor)
    ? Math.max(MIN_EASE_FACTOR, card.easeFactor)
    : 2.5;
  const intervalDays = Number.isInteger(card.intervalDays) ? card.intervalDays : 0;
  const repetitions = Number.isInteger(card.repetitions) ? card.repetitions : 0;

  if (state === 'NEW' || (state === 'LEARNING' && step === 0)) {
    if (rating === 'AGAIN') return t('flashcards.intervals.minutes', { count: 1 });
    if (rating === 'HARD' || rating === 'GOOD') return t('flashcards.intervals.minutes', { count: 10 });
    return t('flashcards.intervals.days', { count: 4 });
  }

  if (state === 'LEARNING' && step === 1) {
    if (rating === 'AGAIN') return t('flashcards.intervals.minutes', { count: 1 });
    if (rating === 'HARD') return t('flashcards.intervals.minutes', { count: 10 });
    if (rating === 'GOOD') return t('flashcards.intervals.days', { count: 1 });
    return t('flashcards.intervals.days', { count: 4 });
  }

  // REVIEW state
  if (rating === 'AGAIN') return t('flashcards.intervals.minutes', { count: 1 });

  const nextEase = calculateNextEase(ease, SM2_QUALITY[rating]);
  const nextReps = repetitions + 1;
  let nextDays;
  if (nextReps === 1) {
    nextDays = 1;
  } else if (nextReps === 2) {
    nextDays = 6;
  } else {
    nextDays = Math.max(1, Math.round(intervalDays * nextEase));
  }

  return t('flashcards.intervals.days', { count: nextDays });
}

export function normalizeTagList(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of tags) {
    const tag = normalizeTagInput(raw);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= MAX_TAGS_PER_NOTE) break;
  }
  return out;
}

export function isTypingTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tagName = target.tagName?.toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return Boolean(target.isContentEditable);
}
