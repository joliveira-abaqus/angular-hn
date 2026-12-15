import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { User as UserModel } from '../shared/models/user';
import { fetchUser } from '../shared/services/hackernews-api';
import { sanitizeHtml } from '../shared/utils/sanitize';
import { Loader } from '../shared/components/Loader/Loader';
import { ErrorMessage } from '../shared/components/ErrorMessage/ErrorMessage';
import './User.scss';

export function User() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [user, setUser] = useState<UserModel | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!id) {
      setErrorMessage('Could not load user.');
      return;
    }

    let cancelled = false;
    setUser(undefined);
    setErrorMessage('');

    fetchUser(id)
      .then((data) => {
        if (!cancelled) {
          setUser(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(`Could not load user ${id}.`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <div className="user-page">
      {!user && !errorMessage && <Loader />}
      {!user && errorMessage !== '' && <ErrorMessage message={errorMessage} />}

      {user && (
        <div className="profile">
          <div className="mobile item-header">
            <p className="title-block">
              <span
                className="back-button"
                role="button"
                aria-label="Go back"
                onClick={() => navigate(-1)}
              />
              Profile: {user.id}
            </p>
          </div>
          <div className="main-details">
            <span className="name">{user.id}</span>
            <span className="right">{user.karma} ★</span>
            <p className="age">Created {user.created}</p>
          </div>
          {user.about && (
            <div className="other-details">
              <p dangerouslySetInnerHTML={{ __html: sanitizeHtml(user.about) }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
