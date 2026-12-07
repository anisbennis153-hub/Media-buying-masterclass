import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import { useApp } from './lib/app-context';
import { EditorialProvider } from './lib/editorial-context';
import { AudioPlayerProvider } from './lib/player-context';
import PlayerBar from './components/PlayerBar';
import EditorialSettings from './components/EditorialSettings';
import LanguageGate from './pages/LanguageGate';
import Home from './pages/Home';
import './styles/app.css';

const Curriculum = lazy(() => import('./pages/Curriculum'));
const Lesson = lazy(() => import('./pages/Lesson'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Glossary = lazy(() => import('./pages/Glossary'));
const Quizzes = lazy(() => import('./pages/Quizzes'));
const Parcours = lazy(() => import('./pages/Parcours'));
const Guide = lazy(() => import('./pages/Guide'));
const Exam = lazy(() => import('./pages/Exam'));
const Practice = lazy(() => import('./pages/Practice'));
const Toolbox = lazy(() => import('./pages/Toolbox'));
const Flashcards = lazy(() => import('./pages/Flashcards'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Metrics = lazy(() => import('./pages/Metrics'));
const Projects = lazy(() => import('./pages/Projects'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminGate = lazy(() => import('./pages/AdminGate'));
const Videos = lazy(() => import('./pages/Videos'));
const Listen = lazy(() => import('./pages/Listen'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);
  return null;
}

function Loading() {
  const { d } = useApp();
  return (
    <div className="pageLoading" role="status" aria-live="polite">
      <div className="skeleton" style={{ width: 180, height: 14 }} />
      <div className="skeleton" style={{ width: 'min(560px,80vw)', height: 34, marginTop: 18 }} />
      <div className="skeleton" style={{ width: 'min(420px,70vw)', height: 14, marginTop: 12 }} />
      <span className="sr-only">{d.common.loading}</span>
    </div>
  );
}

/** Legacy / redirects into the chosen language tree. */
function LangRedirect({ to }: { to: string }) {
  const { lang } = useApp();
  return <Navigate to={`/${lang}${to}`} replace />;
}

function LangShell() {
  const { lang } = useParams<{ lang: string }>();
  const { setLang, hasChosenLang, d } = useApp();
  const location = useLocation();

  useEffect(() => {
    if ((lang === 'ar' || lang === 'fr')) setLang(lang);
  }, [lang, setLang]);

  if (lang !== 'ar' && lang !== 'fr') return <Navigate to="/" replace />;
  if (!hasChosenLang) {
    // the visitor arrived on a language URL: treat it as their choice
    return <LanguageGate next={location.pathname} />;
  }

  return (
    <>
      <ScrollToTop />
      <EditorialSettings />
      <a className="skip-link" href="#main">{d.skip}</a>
      <Header />
      <Sidebar onSearch={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))} />
      <main id="main" tabIndex={-1} className="with-sbar">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route index element={<Home />} />
            <Route path="curriculum" element={<Curriculum />} />
            <Route path="lesson/:lessonId" element={<Lesson />} />
            <Route path="listen/:chapterId" element={<Listen />} />
            <Route path="listen" element={<Listen />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="glossary" element={<Glossary />} />
            <Route path="quiz" element={<Quizzes />} />
            <Route path="parcours" element={<Parcours />} />
            <Route path="guide" element={<Guide />} />
            <Route path="tools" element={<Toolbox />} />
            <Route path="exam" element={<Exam />} />
            <Route path="practice" element={<Practice />} />
            <Route path="flashcards" element={<Flashcards />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="metrics" element={<Metrics />} />
            <Route path="projects" element={<Projects />} />
            <Route path="videos" element={<Videos />} />
            <Route path="admin" element={<AdminGate><Admin /></AdminGate>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {/* the footer belongs to the content column, not to the whole viewport */}
      <div className="with-sbar footerSlot">
        <Footer />
      </div>
      <PlayerBar />
    </>
  );
}

export default function App() {
  return (
    <EditorialProvider>
    <AudioPlayerProvider>
    <Routes>
      <Route path="/" element={<LanguageGate />} />
      <Route path="/:lang/*" element={<LangShell />} />
      <Route path="/curriculum" element={<LangRedirect to="/curriculum" />} />
      <Route path="/lesson/:id" element={<LangRedirect to="/curriculum" />} />
      <Route path="*" element={<LangRedirect to="" />} />
    </Routes>
    </AudioPlayerProvider>
    </EditorialProvider>
  );
}
