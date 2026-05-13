import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Venues from './pages/Venues';
import Bookings from './pages/Bookings';
import Users from './pages/Users';

function App() {
  const { accessToken, user } = useAuthStore();

  const isAuthenticated = !!accessToken;
  const isAdmin = user?.role === 'admin';

  return (
    <Router basename="/admin">
      <Routes>
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
        
        <Route element={isAuthenticated && isAdmin ? <Layout /> : <Navigate to="/login" />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/venues" element={<Venues />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/users" element={<Users />} />
        </Route>

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
