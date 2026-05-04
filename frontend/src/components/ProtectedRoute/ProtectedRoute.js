import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // console log removed for production safety

  // Əgər yüklənmə hələ bitməyibsə, loading spinner-i göstər
  if (loading) {
    return (
      <div className="min-h-screen bg-mmu-light flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-mmu-yellow mx-auto mb-4" />
          <p className="text-mmu-dark">Yüklənir...</p>
        </div>
      </div>
    );
  }

  // Yüklənmə bitdikdən sonra isə isAuthenticated dəyərinə əsasən yönləndir
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return children;
};

export default ProtectedRoute;