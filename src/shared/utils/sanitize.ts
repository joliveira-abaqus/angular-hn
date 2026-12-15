import DOMPurify from 'dompurify';

/**
 * Sanitiza HTML retornado pela API do Hacker News antes de injetar no DOM,
 * preservando a proteção equivalente ao DomSanitizer do Angular.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html);
}
