import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppContent } from './App';
import { SettingsProvider } from './shared/context/SettingsContext';
import { clearApiCache } from './shared/services/hackernews-api';
import type { Story } from './shared/models/story';
import type { User } from './shared/models/user';

const MOCK_STORIES: Story[] = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  title: `Story Title ${index + 1}`,
  points: 100 + index,
  user: 'joliveira',
  time: 1700000000,
  time_ago: '2 hours ago',
  type: 'story',
  url: `https://example.com/story-${index + 1}`,
  domain: 'example.com',
  comments: [],
  comments_count: index === 0 ? 1 : index,
}));

const MOCK_ITEM: Story = {
  id: 1,
  title: 'Story Title 1',
  content: '<p>Main story content</p>',
  points: 100,
  user: 'joliveira',
  time: 1700000000,
  time_ago: '2 hours ago',
  type: 'story',
  url: 'https://example.com/story-1',
  domain: 'example.com',
  comments_count: 2,
  comments: [
    {
      id: 201,
      level: 0,
      user: 'alice',
      time: 1700000100,
      time_ago: '1 hour ago',
      content: '<p>Top level comment</p>',
      comments: [
        {
          id: 202,
          level: 1,
          user: 'bob',
          time: 1700000200,
          time_ago: '30 minutes ago',
          content: '<p>Nested reply</p>',
          comments: [],
        },
      ],
    },
    {
      id: 203,
      level: 0,
      user: '',
      time: 1700000300,
      time_ago: '10 minutes ago',
      content: '',
      deleted: true,
      comments: [],
    },
  ],
};

const MOCK_USER: User = {
  id: 'joliveira',
  created: '3 years ago',
  karma: 4200,
  about: 'Software engineer building web apps.',
};

function renderApp(initialPath = '/') {
  return render(
    <SettingsProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppContent />
      </MemoryRouter>
    </SettingsProvider>
  );
}

describe('App', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    clearApiCache();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redireciona / para /news/1 e exibe stories paginados', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => MOCK_STORIES,
    });

    renderApp('/');

    expect(await screen.findByText('Story Title 1')).toBeInTheDocument();
    expect(screen.getByText('More ›')).toBeInTheDocument();
    expect(screen.queryByText('‹ Prev')).not.toBeInTheDocument();
  });

  it('renderiza detalhes do item com comentários recursivos e suporte a colapsar', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => MOCK_ITEM,
    });

    renderApp('/item/1');

    expect(await screen.findByText('Top level comment')).toBeInTheDocument();
    expect(screen.getByText('Nested reply')).toBeInTheDocument();
    expect(screen.getByText(/Comment Deleted/)).toBeInTheDocument();

    const collapseButtons = screen.getAllByRole('button', { expanded: true });
    await user.click(collapseButtons[0]);

    expect(screen.getByText('[+]')).toBeInTheDocument();
    expect(screen.getByText('Top level comment')).not.toBeVisible();
  });

  it('renderiza perfil do usuário em /user/:id', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => MOCK_USER,
    });

    renderApp('/user/joliveira');

    expect(await screen.findByText('4200 ★')).toBeInTheDocument();
    expect(screen.getByText('Created 3 years ago')).toBeInTheDocument();
    expect(screen.getByText('Software engineer building web apps.')).toBeInTheDocument();
  });

  it('abre o modal de configurações e alterna o tema no wrapper raiz', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => MOCK_STORIES,
    });

    renderApp('/news/1');
    await screen.findByText('Story Title 1');

    expect(screen.getByTestId('theme-wrapper')).toHaveClass('default');

    await user.click(screen.getByAltText('Settings'));
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();

    await user.click(screen.getByLabelText('Night'));
    expect(screen.getByTestId('theme-wrapper')).toHaveClass('night');

    await user.click(screen.getByRole('button', { name: 'Close settings' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();
    });
  });

  it('exibe mensagem de erro quando o feed falha ao carregar', async () => {
    fetchMock.mockRejectedValue(new Error('Network error'));

    renderApp('/news/1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load news stories.');
  });
});
