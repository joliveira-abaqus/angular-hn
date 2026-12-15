import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Story } from '../shared/models/story';
import { fetchItemContent } from '../shared/services/hackernews-api';
import { useSettings } from '../shared/context/SettingsContext';
import { formatCommentCount } from '../shared/utils/comment';
import { sanitizeHtml } from '../shared/utils/sanitize';
import { Loader } from '../shared/components/Loader/Loader';
import { ErrorMessage } from '../shared/components/ErrorMessage/ErrorMessage';
import { Comment } from './Comment/Comment';
import './ItemDetails.scss';

export function ItemDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { settings } = useSettings();

  const [item, setItem] = useState<Story | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const itemId = Number(id);
    if (!id || Number.isNaN(itemId)) {
      setErrorMessage('Could not load item comments.');
      return;
    }

    let cancelled = false;
    setItem(undefined);
    setErrorMessage('');
    window.scrollTo(0, 0);

    fetchItemContent(itemId)
      .then((data) => {
        if (!cancelled) {
          setItem(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage('Could not load item comments.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const hasUrl = Boolean(item?.url && item.url.startsWith('http'));

  return (
    <div className="main-content item-details-page">
      {!item && !errorMessage && <Loader />}
      {!item && errorMessage !== '' && <ErrorMessage message={errorMessage} />}

      {item && (
        <div className="item">
          <div className="mobile item-header">
            <p className="title-block">
              <span
                className="back-button"
                role="button"
                aria-label="Go back"
                onClick={() => navigate(-1)}
              />
              {hasUrl ? (
                <a
                  className="title"
                  href={item.url}
                  target={settings.openLinkInNewTab ? '_blank' : undefined}
                  rel={settings.openLinkInNewTab ? 'noopener noreferrer' : undefined}
                >
                  {item.title}
                </a>
              ) : (
                <Link className="title" to={`/item/${item.id}`}>
                  {item.title}
                </Link>
              )}
            </p>
          </div>

          <div
            className={[
              'laptop',
              item.comments_count > 0 || item.type === 'job' ? 'item-header' : '',
              item.text ? 'head-margin' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {hasUrl ? (
              <p>
                <a
                  className="title"
                  href={item.url}
                  target={settings.openLinkInNewTab ? '_blank' : undefined}
                  rel={settings.openLinkInNewTab ? 'noopener noreferrer' : undefined}
                >
                  {item.title}
                </a>
                {item.domain && <span className="domain"> ({item.domain})</span>}
              </p>
            ) : (
              <p>
                <Link className="title" to={`/item/${item.id}`}>
                  {item.title}
                </Link>
              </p>
            )}

            <div className="subtext">
              {item.type !== 'job' && (
                <span>
                  {item.points} points by <Link to={`/user/${item.user}`}>{item.user}</Link>
                </span>
              )}
              <span className={item.type !== 'job' ? 'item-details' : undefined}>
                {item.time_ago}
                {item.type !== 'job' && (
                  <span>
                    {' | '}
                    <Link to={`/item/${item.id}`}>{formatCommentCount(item.comments_count)}</Link>
                  </span>
                )}
              </span>
            </div>
          </div>

          {item.type === 'poll' && item.poll && (
            <div className="pollResults">
              {item.poll.map((pollResult, index) => {
                const widthPercent =
                  item.poll_votes_count && item.poll_votes_count > 0
                    ? (pollResult.points / item.poll_votes_count) * 100
                    : 0;
                return (
                  <div key={index} className="pollContent">
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(pollResult.content) }} />
                    <div className="subtext">{pollResult.points} points</div>
                    <div className="pollBar" style={{ width: `${widthPercent}%` }} />
                  </div>
                );
              })}
            </div>
          )}

          {item.content && (
            <p
              className="subject"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content) }}
            />
          )}

          <ul className="comment-list">
            {(item.comments ?? []).map((comment) => (
              <li key={comment.id}>
                <Comment comment={comment} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
