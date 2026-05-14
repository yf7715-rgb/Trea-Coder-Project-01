import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  BookOpen, 
  Tag, 
  ShoppingCart,
  LogOut,
  BookMarked,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../lib/constants';

export default function Sidebar() {
  const { user, logout, canManageEvents, canManageMembers } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      to: '/dashboard',
      icon: LayoutDashboard,
      label: '工作台',
      show: true,
    },
    {
      to: '/events',
      icon: Calendar,
      label: '活动管理',
      show: true,
    },
    {
      to: '/members',
      icon: Users,
      label: '会员管理',
      show: canManageMembers,
    },
    {
      to: '/tags',
      icon: Tag,
      label: '会员标签',
      show: canManageMembers,
    },
    {
      to: '/books',
      icon: BookOpen,
      label: '书籍管理',
      show: canManageEvents || canManageMembers,
    },
    {
      to: '/purchases',
      icon: ShoppingCart,
      label: '购书记录',
      show: canManageMembers,
    },
    {
      to: '/my-events',
      icon: BookMarked,
      label: '我的活动',
      show: user?.role === 'member',
    },
  ];

  return (
    <aside className="w-64 bg-stone-800 min-h-screen flex flex-col">
      <div className="p-6 border-b border-stone-700">
        <h1 className="text-xl font-bold text-white">📚 书店活动系统</h1>
        <p className="text-stone-400 text-sm mt-1">Bookstore Event System</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems
          .filter((item) => item.show)
          .map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-stone-700 text-white'
                    : 'text-stone-300 hover:bg-stone-700/50 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
      </nav>

      <div className="p-4 border-t border-stone-700">
        <div className="mb-4 px-4">
          <div className="text-white text-sm font-medium">{user?.name}</div>
          <span className={`inline-block mt-1 text-xs ${ROLES[user?.role]?.color}`}>
            {ROLES[user?.role]?.label}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-stone-300 hover:bg-stone-700/50 hover:text-white transition-colors"
        >
          <LogOut className="w-5 h-5" />
          退出登录
        </button>
      </div>
    </aside>
  );
}
