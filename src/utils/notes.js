import DOMPurify from 'dompurify';

export const NOTE_CATEGORIES = [
  'PROGRAMMING',
  'STUDY',
  'PERSONAL',
  'PROJECT',
  'MEETING',
  'IDEAS',
  'OTHER',
];

export const CATEGORY_BADGE_TONES = {
  PROGRAMMING: 'indigo',
  STUDY: 'success',
  PERSONAL: 'neutral',
  PROJECT: 'warning',
  MEETING: 'indigo',
  IDEAS: 'warning',
  OTHER: 'neutral',
};

export const NOTE_SORT_OPTIONS = ['updatedAt', 'createdAt', 'title'];
export const MAX_TAGS_PER_NOTE = 10;
export const MAX_TAG_LENGTH = 30;

export function isHtmlContent(content) {
  if (typeof content !== 'string') return false;
  return /<\/?[a-z][\s\S]*>/i.test(content);
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function normalizeNoteContentForEditor(content) {
  if (typeof content !== 'string' || content.trim().length === 0) {
    return '';
  }

  if (isHtmlContent(content)) {
    return content;
  }

  return content
    .split(/\r?\n\r?\n/)
    .map((block) => `<p>${escapeHtml(block).replaceAll(/\r?\n/g, '<br>')}</p>`)
    .join('');
}

export function sanitizeNoteHtml(content) {
  const html = normalizeNoteContentForEditor(content);
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h1',
      'h2',
      'h3',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'code',
      'pre',
      'blockquote',
      'ul',
      'ol',
      'li',
      'hr',
      'a',
      'input',
      'label',
      'div',
      'span',
    ],
    ALLOWED_ATTR: [
      'href',
      'target',
      'rel',
      'class',
      'data-type',
      'data-checked',
      'type',
      'checked',
      'disabled',
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i,
  });
}

export function getNotePreviewText(content, maxLength = 160) {
  if (typeof content !== 'string' || content.trim().length === 0) {
    return '';
  }

  const sanitized = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });

  const normalized = sanitized
    .replaceAll(/&nbsp;/gi, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();

  if (normalized.length <= maxLength) {
    return normalized;
  }

  return `${normalized.slice(0, maxLength).trimEnd()}...`;
}

export function hasMeaningfulHtml(html) {
  if (typeof html !== 'string' || html.trim().length === 0) {
    return false;
  }

  if (/<hr\b/i.test(html)) {
    return true;
  }

  return getNotePreviewText(html, 1000).length > 0;
}

export function normalizeTagInput(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().slice(0, MAX_TAG_LENGTH);
}

export function buildTemplateContent(templateKey, t) {
  if (templateKey === 'learning') {
    return [
      `<h2>${escapeHtml(t('notes.templates.learning.sections.topic'))}</h2><p></p>`,
      `<h2>${escapeHtml(t('notes.templates.learning.sections.summary'))}</h2><p></p>`,
      `<h2>${escapeHtml(t('notes.templates.learning.sections.keyPoints'))}</h2><ul><li><p></p></li></ul>`,
      `<h2>${escapeHtml(t('notes.templates.learning.sections.codeExamples'))}</h2><pre><code class="language-javascript">// Example code\n</code></pre>`,
      `<h2>${escapeHtml(t('notes.templates.learning.sections.remember'))}</h2><blockquote><p></p></blockquote>`,
      `<h2>${escapeHtml(t('notes.templates.learning.sections.questions'))}</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p></p></div></li></ul>`,
    ].join('');
  }

  if (templateKey === 'meeting') {
    const today = new Date().toISOString().slice(0, 10);
    return [
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.meetingTitle'))}</h2><p></p>`,
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.date'))}</h2><p>${today}</p>`,
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.participants'))}</h2><ul><li><p></p></li></ul>`,
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.discussion'))}</h2><ul><li><p></p></li></ul>`,
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.decisions'))}</h2><ul><li><p></p></li></ul>`,
      `<h2>${escapeHtml(t('notes.templates.meeting.sections.actionItems'))}</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p></p></div></li></ul>`,
    ].join('');
  }

  return '';
}

export function getTemplateDefaultCategory(templateKey) {
  if (templateKey === 'learning') return 'STUDY';
  if (templateKey === 'meeting') return 'MEETING';
  return 'OTHER';
}
