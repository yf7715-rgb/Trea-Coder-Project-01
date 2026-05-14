import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import PageLoading from './components/Layout/PageLoading';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import EventForm from './pages/EventForm';
import Members from './pages/Members';
import MemberDetail from './pages/MemberDetail';
import Tags from './pages/Tags';
import Books from './pages/Books';
import Purchases from './pages/Purchases';
import MyEvents from './pages/MyEvents';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <PageLoading />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/events"
        element={
          <PrivateRoute>
            <Events />
          </PrivateRoute>
        }
      />

      <Route
        path="/events/new"
        element={
          <PrivateRoute allowedRoles={['manager', 'planner']}>
            <EventForm />
          </PrivateRoute>
        }
      />

      <Route
        path="/events/:id"
        element={
          <PrivateRoute>
            <EventDetail />
          </PrivateRoute>
        }
      />

      <Route
        path="/events/:id/edit"
        element={
          <PrivateRoute allowedRoles={['manager', 'planner']}>
            <EventForm />
          </PrivateRoute>
        }
      />

      <Route
        path="/members"
        element={
          <PrivateRoute allowedRoles={['manager', 'staff']}>
            <Members />
          </PrivateRoute>
        }
      />

      <Route
        path="/members/:id"
        element={
          <PrivateRoute allowedRoles={['manager', 'staff']}>
            <MemberDetail />
          </PrivateRoute>
        }
      />

      <Route
        path="/tags"
        element={
          <PrivateRoute allowedRoles={['manager', 'staff']}>
            <Tags />
          </PrivateRoute>
        }
      />

      <Route
        path="/books"
        element={
          <PrivateRoute allowedRoles={['manager', 'planner', 'staff']}>
            <Books />
          </PrivateRoute>
        }
      />

      <Route
        path="/purchases"
        element={
          <PrivateRoute allowedRoles={['manager', 'staff']}>
            <Purchases />
          </PrivateRoute>
        }
      />

      <Route
        path="/my-events"
        element={
          <PrivateRoute allowedRoles={['member']}>
            <MyEvents />
          </PrivateRoute>
        }
      />

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
