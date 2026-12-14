import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DatabaseProvider } from './context/DatabaseContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';
import { LandingLayout } from './layouts/LandingLayout';
import { CatalogPage } from './pages/app/CatalogPage';
import { DashboardPage } from './pages/app/DashboardPage';
import { OrganismsPage } from './pages/app/OrganismsPage';
import { QcPage } from './pages/app/QcPage';
import { SequencesPage } from './pages/app/SequencesPage';
import { SitesPage } from './pages/app/SitesPage';
import { AboutPage } from './pages/landing/AboutPage';
import { HomePage } from './pages/landing/HomePage';

export default function App() {
  return (
    <ThemeProvider>
      <DatabaseProvider>
        <BrowserRouter>
          <Routes>
            {/* Landing Pages */}
            <Route element={<LandingLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
            </Route>

            {/* Database Explorer Workspace */}
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="sequences" element={<SequencesPage />} />
              <Route path="sequences/:id" element={<SequencesPage />} />
              <Route path="organisms" element={<OrganismsPage />} />
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="sites" element={<SitesPage />} />
              <Route path="qc" element={<QcPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DatabaseProvider>
    </ThemeProvider>
  );
}
