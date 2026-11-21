import { lazy, Suspense } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Home } from './features/home/Home';
import { useHashRoute } from './hooks/useHashRoute';

// Each tool (and its heavy PDF libraries) is loaded only when opened.
const MergePdf = lazy(() => import('./features/merge/MergePdf').then((m) => ({ default: m.MergePdf })));
const SplitPdf = lazy(() => import('./features/split/SplitPdf').then((m) => ({ default: m.SplitPdf })));
const CompressPdf = lazy(() => import('./features/compress/CompressPdf').then((m) => ({ default: m.CompressPdf })));
const ImagesToPdf = lazy(() => import('./features/images/ImagesToPdf').then((m) => ({ default: m.ImagesToPdf })));

const Loading = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-500/20 border-t-brand-400" />
  </div>
);

export default function App() {
  const [route, navigate] = useHashRoute();
  const goHome = () => navigate('home');

  return (
    <div className="grid-bg relative flex min-h-screen flex-col overflow-x-hidden">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[36rem] w-[36rem] rounded-full bg-brand-700/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-40 top-1/3 h-[32rem] w-[32rem] rounded-full bg-fuchsia-700/10 blur-[140px]" />

      <Header onHome={goHome} />
      <main key={route} className="animate-fade-in relative mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <Suspense fallback={<Loading />}>
          {route === 'home' && <Home onSelect={navigate} />}
          {route === 'unir' && <MergePdf onBack={goHome} />}
          {route === 'dividir' && <SplitPdf onBack={goHome} />}
          {route === 'comprimir' && <CompressPdf onBack={goHome} />}
          {route === 'imagenes' && <ImagesToPdf onBack={goHome} />}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
