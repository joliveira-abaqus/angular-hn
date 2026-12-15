import { describe, expect, it } from 'vitest';
import { formatCommentCount } from './comment';

describe('formatCommentCount', () => {
  it('retorna "discuss" quando não há comentários', () => {
    expect(formatCommentCount(0)).toBe('discuss');
    expect(formatCommentCount(-1)).toBe('discuss');
  });

  it('retorna singular para 1 comentário', () => {
    expect(formatCommentCount(1)).toBe('1 comment');
  });

  it('retorna plural para múltiplos comentários', () => {
    expect(formatCommentCount(42)).toBe('42 comments');
  });
});
