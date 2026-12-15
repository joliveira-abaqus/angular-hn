import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { SettingsProvider, useSettings } from './SettingsContext';

function SettingsConsumer() {
  const { settings, toggleSettings, toggleOpenLinksInNewTab, setTheme, setFont, setSpacing } =
    useSettings();

  return (
    <div>
      <span data-testid="show">{String(settings.showSettings)}</span>
      <span data-testid="newTab">{String(settings.openLinkInNewTab)}</span>
      <span data-testid="theme">{settings.theme}</span>
      <span data-testid="font">{settings.titleFontSize}</span>
      <span data-testid="spacing">{settings.listSpacing}</span>
      <button onClick={toggleSettings}>toggle</button>
      <button onClick={toggleOpenLinksInNewTab}>new-tab</button>
      <button onClick={() => setTheme('amoledblack')}>amoled</button>
      <button onClick={() => setFont('20')}>font-20</button>
      <button onClick={() => setSpacing('12')}>spacing-12</button>
    </div>
  );
}

describe('SettingsContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('inicializa com valores padrão e persiste alterações no localStorage', async () => {
    const user = userEvent.setup();
    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>
    );

    expect(screen.getByTestId('show')).toHaveTextContent('false');
    expect(screen.getByTestId('newTab')).toHaveTextContent('false');
    expect(screen.getByTestId('theme')).toHaveTextContent('default');
    expect(screen.getByTestId('font')).toHaveTextContent('16');
    expect(screen.getByTestId('spacing')).toHaveTextContent('0');

    await user.click(screen.getByText('toggle'));
    await user.click(screen.getByText('new-tab'));
    await user.click(screen.getByText('amoled'));
    await user.click(screen.getByText('font-20'));
    await user.click(screen.getByText('spacing-12'));

    expect(screen.getByTestId('show')).toHaveTextContent('true');
    expect(screen.getByTestId('newTab')).toHaveTextContent('true');
    expect(screen.getByTestId('theme')).toHaveTextContent('amoledblack');
    expect(screen.getByTestId('font')).toHaveTextContent('20');
    expect(screen.getByTestId('spacing')).toHaveTextContent('12');

    expect(localStorage.getItem('openLinkInNewTab')).toBe('true');
    expect(localStorage.getItem('theme')).toBe('amoledblack');
    expect(localStorage.getItem('titleFontSize')).toBe('20');
    expect(localStorage.getItem('listSpacing')).toBe('12');
  });

  it('carrega preferências salvas previamente no localStorage', () => {
    localStorage.setItem('theme', 'night');
    localStorage.setItem('openLinkInNewTab', 'true');
    localStorage.setItem('titleFontSize', '18');
    localStorage.setItem('listSpacing', '8');

    render(
      <SettingsProvider>
        <SettingsConsumer />
      </SettingsProvider>
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('night');
    expect(screen.getByTestId('newTab')).toHaveTextContent('true');
    expect(screen.getByTestId('font')).toHaveTextContent('18');
    expect(screen.getByTestId('spacing')).toHaveTextContent('8');
  });
});
