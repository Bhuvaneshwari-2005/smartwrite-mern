import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import OcrStudioPage from './pages/OcrStudioPage';
import HandwritingStudioPage from './pages/HandwritingStudioPage';
import HistoryPage from './pages/HistoryPage';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="to-digital" element={<OcrStudioPage />} />
            <Route path="to-handwriting" element={<HandwritingStudioPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
