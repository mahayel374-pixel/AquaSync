import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import TechnicianDashboard from './pages/TechnicianDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/technician" element={<TechnicianDashboard />} />
        <Route path="*" element={<Navigate to="/technician" replace />} />
      </Routes>
    </BrowserRouter>
  );
}