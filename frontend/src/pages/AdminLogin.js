import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Eye, EyeOff, Loader2, GraduationCap, Settings, Wifi } from 'lucide-react';
import { updateApiBaseUrl } from '../services/api';
import toast from 'react-hot-toast';
import backgroundImage from '../images/fon.png';
import mmuLogo from '../images/MMU Logo 3d.png';

const AdminLogin = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverUrl, setServerUrl] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Server konfiqurasiyası yoxla
  useEffect(() => {
    const hasServerConfig = () => {
      const savedUrl = localStorage.getItem('API_BASE_URL');
      const savedConfigs = localStorage.getItem('serverConfigs');

      if (savedUrl) return true;
      if (savedConfigs) {
        try {
          const configs = JSON.parse(savedConfigs);
          return configs.length > 0;
        } catch {
          return false;
        }
      }
      return false;
    };

    setShowServerConfig(!hasServerConfig());
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const testServerConnection = async () => {
    if (!serverUrl.trim()) {
      toast.error('Server URL daxil edin!');
      return;
    }

    setTestingConnection(true);
    try {
      const response = await fetch(`${serverUrl}/api/health`, {
        method: 'GET',
        timeout: 5000
      });

      if (response.ok) {
        // Server konfiqurasiyasını saxla
        localStorage.setItem('API_BASE_URL', serverUrl);
        const savedConfigs = localStorage.getItem('serverConfigs');
        let configs = [];

        if (savedConfigs) {
          try {
            configs = JSON.parse(savedConfigs);
          } catch { }
        }

        if (!configs.includes(serverUrl)) {
          configs.push(serverUrl);
          localStorage.setItem('serverConfigs', JSON.stringify(configs));
        }

        // API URL-ni yenilə
        updateApiBaseUrl();

        toast.success('✅ Server bağlantısı uğurlu! İndi login ola bilərsiniz.');
        setShowServerConfig(false);
      } else {
        toast.error('❌ Server cavab vermir. URL-ni yoxlayın.');
      }
    } catch (error) {
      toast.error('❌ Server bağlantısı alınmadı. URL-ni yoxlayın.');
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(formData.username, formData.password);

      if (result.success) {
        toast.success('Uğurla daxil oldunuz!');
        navigate('/admin');
      } else {
        toast.error(result.message || 'Giriş zamanı xəta baş verdi');
      }
    } catch (error) {
      console.error('Login error:', error);

      // Network error olarsa server konfiqurasiyası açıq et
      if (error.message?.includes('Network Error') || error.message?.includes('fetch')) {
        toast.error('Server bağlantısı yoxdur. Konfiqurasiyasını yoxlayın.');
        setShowServerConfig(true);
      } else {
        toast.error('Giriş zamanı xəta baş verdi');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center py-9 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-4">
            <img style={{ height: '10rem' }} src={mmuLogo} alt="MMU 3D Logo" className="h-20" />

          </div>
          <h2 className="text-3xl font-bold text-gradient mb-2">
            Admin Girişi
          </h2>
          <p className="text-mmu-gray">
            Admin paneline daxil olmaq üçün məlumatlarınızı daxil edin
          </p>
        </div>

        {/* Server Configuration (if needed) */}
        {showServerConfig && (
          <div className="card p-6 mb-6 border-orange-200 bg-orange-50">
            <div className="flex items-center mb-4">
              <Settings className="h-6 w-6 text-orange-600 mr-2" />
              <h3 className="text-lg font-semibold text-orange-800">
                Server Konfiqurasiyası Tələb Olunur
              </h3>
            </div>
            <p className="text-orange-700 mb-4">
              Login olmaq üçün əvvəlcə backend server ünvanını konfiqurasiya etməlisiniz. <br />Məsələn: <br /><br />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <span id="server-url">http://ip_ünvanı:5000</span>
                <button
                  type="button"
                  aria-label="Kopyala"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  onClick={() => {
                    navigator.clipboard.writeText('http://ip_ünvanı:5000');
                    toast.success('Server ünvanı kopyalandı!');
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="orange" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" stroke="orange" strokeWidth="2" fill="none" />
                    <rect x="3" y="3" width="13" height="13" rx="2" stroke="orange" strokeWidth="2" fill="none" />
                  </svg>
                </button>
              </span>
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="Misal: http://192.168.1.100:5000"
                className="flex-1 px-3 py-2 border border-orange-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                disabled={testingConnection}
              />
              <button
                type="button"
                onClick={testServerConnection}
                disabled={testingConnection}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50 font-medium flex items-center"
              >
                {testingConnection ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Wifi className="h-4 w-4 mr-2" />
                )}
                Test Et
              </button>
            </div>
          </div>
        )}

        {/* Login Form */}
        <div className="card p-8">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-mmu-dark mb-2">
                İstifadəçi Adı
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleChange}
                className="input-field"
                placeholder="İstifadəçi adınızı daxil edin"
                disabled={loading || showServerConfig}
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-mmu-dark mb-2">
                Şifrə
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="input-field pr-12"
                  placeholder="Şifrənizi daxil edin"
                  disabled={loading || showServerConfig}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading || showServerConfig}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading || showServerConfig}
                className={`w-full btn-primary flex items-center justify-center ${showServerConfig ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4 mr-2" />
                    Daxil Olunur...
                  </>
                ) : showServerConfig ? (
                  <>
                    <Settings className="h-4 w-4 mr-2" />
                    Əvvəlcə Server Konfiqurasiyası Edin
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4 mr-2" />
                    Daxil Ol
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Manual Server Config Toggle */}
          {!showServerConfig && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setShowServerConfig(true)}
                className="text-sm text-mmu-gray hover:text-mmu-dark underline flex items-center mx-auto"
              >
                <Settings className="h-4 w-4 mr-1" />
                Server konfiqurasiyasını dəyişdir
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-mmu-gray text-sm">
          <p>
            @ {new Date().getFullYear()} Milli Müdafiə Universiteti. Bütün hüquqlar qorunur.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
