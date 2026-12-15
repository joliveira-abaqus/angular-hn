import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { isValidFeedRouteType } from '../../shared/models/feed-type';
import type { Story } from '../../shared/models/story';
import { fetchFeed } from '../../shared/services/hackernews-api';
import { Loader } from '../../shared/components/Loader/Loader';
import { ErrorMessage } from '../../shared/components/ErrorMessage/ErrorMessage';
import { Item } from '../Item/Item';
import './Feed.scss';

export function Feed() {
  const { feedType, page } = useParams<{ feedType: string; page: string }>();
  const validFeedType = feedType && isValidFeedRouteType(feedType) ? feedType : null;
  const pageNum = Math.max(1, Number(page) || 1);

  const [items, setItems] = useState<Story[] | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!validFeedType) return;

    let cancelled = false;
    setItems(undefined);
    setErrorMessage('');

    fetchFeed(validFeedType, pageNum)
      .then((data) => {
        if (!cancelled) {
          setItems(data);
          window.scrollTo(0, 0);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(`Could not load ${validFeedType} stories.`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [validFeedType, pageNum]);

  if (!validFeedType) {
    return <Navigate to="/news/1" replace />;
  }

  const listStart = (pageNum - 1) * 30 + 1;

  return (
    <div className="main-content feed-page">
      {!items && !errorMessage && <Loader />}
      {!items && errorMessage !== '' && <ErrorMessage message={errorMessage} />}

      {items && (
        <div>
          {validFeedType === 'jobs' && (
            <p className="job-header">
              These are jobs at startups that were funded by Y Combinator. You can also get a job at
              a YC startup through{' '}
              <a href="https://triplebyte.com/?ref=yc_jobs" target="_blank" rel="noopener noreferrer">
                Triplebyte
              </a>
              .
            </p>
          )}
          <ol className={validFeedType !== 'jobs' ? 'list-margin' : undefined} start={listStart}>
            {items.map((item) => (
              <li key={item.id} className="post">
                <Item item={item} />
              </li>
            ))}
          </ol>
          <div className="nav">
            {listStart !== 1 && (
              <Link to={`/${validFeedType}/${pageNum - 1}`} className="prev">
                ‹ Prev
              </Link>
            )}
            {items.length === 30 && (
              <Link to={`/${validFeedType}/${pageNum + 1}`} className="more">
                More ›
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
