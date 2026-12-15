import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './sanitize';

describe('sanitizeHtml', () => {
  it('remove scripts e handlers inline potencialmente maliciosos', () => {
    const dirty = '<p>Olá</p><script>alert(1)</script><img src="x" onerror="alert(2)" />';
    const clean = sanitizeHtml(dirty);

    expect(clean).toContain('<p>Olá</p>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
  });

  it('remove URLs javascript: mas preserva links seguros', () => {
    const dirty =
      '<a href="javascript:alert(1)">bad</a> <a href="https://news.ycombinator.com">good</a>';
    const clean = sanitizeHtml(dirty);

    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('https://news.ycombinator.com');
  });
});
