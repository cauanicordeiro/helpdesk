import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { NewTicket } from './pages/NewTicket';
import { NotFound } from './pages/NotFound';
import { Profile } from './pages/Profile';
import { Register } from './pages/Register';
import { Services } from './pages/Services';
import { Technicians } from './pages/Technicians';
import { TicketDetail } from './pages/TicketDetail';
import { Tickets } from './pages/Tickets';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="/chamados" element={<Tickets />} />
              <Route element={<ProtectedRoute roles={['customer']} />}>
                <Route path="/chamados/novo" element={<NewTicket />} />
              </Route>
              <Route path="/chamados/:id" element={<TicketDetail />} />
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/servicos" element={<Services />} />
              </Route>
              <Route path="/tecnicos" element={<Technicians />} />
              <Route path="/perfil" element={<Profile />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
