import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Admin } from './routes/Admin';
import { Home } from './routes/Home';
import { SoloGame } from './routes/SoloGame';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/play/solo" element={<SoloGame />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
