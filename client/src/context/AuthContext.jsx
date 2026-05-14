import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedMember = localStorage.getItem('member');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    if (savedMember) {
      setMember(JSON.parse(savedMember));
    }
    setLoading(false);
  }, []);

  const login = (data) => {
    setUser(data.user);
    setMember(data.member);
    localStorage.setItem('user', JSON.stringify(data.user));
    if (data.member) {
      localStorage.setItem('member', JSON.stringify(data.member));
    }
  };

  const logout = () => {
    setUser(null);
    setMember(null);
    localStorage.removeItem('user');
    localStorage.removeItem('member');
  };

  const isAuthenticated = !!user;
  const isManager = user?.role === 'manager';
  const isPlanner = user?.role === 'planner';
  const isStaff = user?.role === 'staff';
  const isMember = user?.role === 'member';

  const canManageEvents = isManager || isPlanner;
  const canManageMembers = isManager || isStaff;
  const canCheckIn = isManager || isStaff || isPlanner;

  const value = {
    user,
    member,
    loading,
    login,
    logout,
    isAuthenticated,
    isManager,
    isPlanner,
    isStaff,
    isMember,
    canManageEvents,
    canManageMembers,
    canCheckIn,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
