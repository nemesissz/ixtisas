import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import mmuLogo from '../../images/MMU Logo 3d.png';

import { useAuth } from '../../contexts/AuthContext';
import {
  Shield,
  Users,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Link as LinkIcon,
  BarChart3,
  CheckCheck,
  Settings,
  Server
} from 'lucide-react';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  const baseNav = [
    { name: 'Statistik Məlumatlar', href: '/admin', icon: BarChart3, current: isActive('/admin') },
    { name: 'İxtisas İdarəetməsi', href: '/admin/dependencies', icon: LinkIcon, current: isActive('/admin/dependencies') },
    { name: 'İstifadəçilər', href: '/admin/users', icon: Users, current: isActive('/admin/users') },
    { name: 'Nəticələr', href: '/admin/allocation-results', icon: CheckCheck, current: isActive('/admin/allocation-results') }
  ];

  const navigation = React.useMemo(() => {
    if (user?.role === 'super_admin') {
      return [
        ...baseNav,
        { name: 'Adminlər', href: '/admin/management', icon: Settings, current: isActive('/admin/management') },
        // { name: 'Server Konfiqurasiyası', href: '/server-config', icon: Server, current: isActive('/server-config') }
      ];
    }
    return baseNav;
  }, [user, location.pathname]);

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="min-h-screen bg-mmu-light">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 flex z-40 md:hidden ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="relative flex-1 flex flex-col max-w-xs w-full bg-mmu-dark">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              type="button"
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
          <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
            <div className="flex-shrink-0 flex items-center px-4 mb-4">
              <img src={mmuLogo} alt="MMU 3D Logo" className="h-12 mr-3" />
              <span className="text-lg font-bold text-white">Orta ixtisas təhsili üzrə<br />ixtisas seçimi</span>
            </div>
            <nav className="mt-5 px-2 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`${item.current
                        ? 'bg-mmu-yellow text-mmu-dark'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      } group flex items-center px-2 py-2 text-base font-medium rounded-md`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="mr-4 h-6 w-6" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0">
        <div className="flex-1 flex flex-col min-h-0 bg-mmu-dark">
          <div className="flex items-center h-20 flex-shrink-0 px-4 bg-mmu-dark border-b border-gray-700">
            <img src={mmuLogo} alt="MMU 3D Logo" className="h-12 mr-3" />
            <span className="text-lg font-bold text-white">Orta ixtisas təhsili<br />
               üzrə ixtisas seçimi</span>
          </div>
          <div className="flex-1 flex flex-col overflow-y-auto">
            <nav className="flex-1 px-2 py-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`${item.current
                        ? 'bg-mmu-yellow text-mmu-dark'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      } group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors duration-200`}
                  >
                    <Icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            {isAuthenticated && (
              <div className="flex-shrink-0 flex border-t border-gray-700 p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-8 w-8 bg-mmu-yellow rounded-full flex items-center justify-center">
                      <span className="text-mmu-dark font-semibold text-sm">
                        {user?.username?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-white">{user?.username}</p>
                    <button
                      onClick={handleLogout}
                      className="text-xs text-gray-300 hover:text-white flex items-center"
                    >
                      <LogOut className="h-3 w-3 mr-1" />
                      Çıxış
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={`md:pl-64 flex flex-col flex-1 ${isAuthenticated ? '' : ''}`}>
        {/* Mobile header */}
        {isAuthenticated && (
          <div className="sticky top-0 z-10 md:hidden pl-1 pt-1 sm:pl-3 sm:pt-3 bg-mmu-dark">
            <button
              type="button"
              className="-ml-0.5 -mt-0.5 h-12 w-12 inline-flex items-center justify-center rounded-md text-gray-500 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-mmu-yellow"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-6 w-6 text-white" />
            </button>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
