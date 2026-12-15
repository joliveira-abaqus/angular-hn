import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SettingsProvider, useSettings } from './shared/context/SettingsContext';
import { Header } from './core/Header/Header';
import { Footer } from './core/Footer/Footer';
import { Feed } from './feeds/Feed/Feed';
import { ItemDetails } from './item-details/ItemDetails';
import { User } from './user/User';
import './App.scss';

export function AppContent() {
  const { settings } = useSettings();

  return (
    <div className={settings.theme} data-testid="theme-wrapper">
      <div className="body-cover" />
      <div className="wrapper">
        <Header />
        <main>
          <Routes>
            <Route path="/" element={<Navigate to="/news/1" replace />} />
            <Route path="/item/:id" element={<ItemDetails />} />
            <Route path="/user/:id" element={<User />} />
            <Route path="/:feedType/:page" element={<Feed />} />
            <Route path="*" element={<Navigate to="/news/1" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </div>
  );
}

export function App() {
  return (
    <SettingsProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </SettingsProvider>
  );
}

export default App;
