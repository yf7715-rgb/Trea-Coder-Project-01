import { createBrowserRouter } from 'react-router-dom';
import App from './App';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import Waves from './pages/Waves';
import Tasks from './pages/Tasks';
import Shortages from './pages/Shortages';
import ReviewPack from './pages/ReviewPack';

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <Dashboard />,
      },
      {
        path: 'orders',
        element: <Orders />,
      },
      {
        path: 'waves',
        element: <Waves />,
      },
      {
        path: 'tasks',
        element: <Tasks />,
      },
      {
        path: 'shortages',
        element: <Shortages />,
      },
      {
        path: 'review',
        element: <ReviewPack />,
      },
    ],
  },
]);

export default router;
