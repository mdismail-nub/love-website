import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { SoloPage } from './pages/SoloPage';
import { AppPage } from './pages/AppPage';
import { CreatePage } from './pages/CreatePage';
import { JoinPage } from './pages/JoinPage';
import { RoomPage } from './pages/RoomPage';

export function App() {
  return (
    <BrowserRouter>
      <header className="brand-bar">
        <Link to="/" className="brand-link">
          other half
        </Link>
      </header>

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<AppPage />} />
        <Route path="/solo" element={<SoloPage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/join" element={<JoinPage />} />
        <Route path="/room/:roomId" element={<RoomPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
