/**
 * Formata a quantidade de comentários no padrão exibido pelo Hacker News.
 */
export function formatCommentCount(commentCount: number): string {
  if (commentCount > 0) {
    const suffix = commentCount === 1 ? 'comment' : 'comments';
    return `${commentCount} ${suffix}`;
  }
  return 'discuss';
}
