// src/components/ServerConfig/ServerConfig.js
import React, { useState, useEffect } from 'react';
import { Settings, Wifi, Check, X, ArrowLeft, Shield } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { updateApiBaseUrl } from '../../services/api';
import toast from 'react-hot-toast';

const ServerConfig = () => {
    const { user, isAuthenticated } = useAuth();
    const [serverUrl, setServerUrl] = useState('');
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectionStatus, setConnectionStatus] = useState(null);
    const [savedConfigs, setSavedConfigs] = useState([]);

    useEffect(() => {
        // Saxlanılmış konfiqurasiyaları yüklə
        const saved = localStorage.getItem('serverConfigs');
        if (saved) {
            setSavedConfigs(JSON.parse(saved));
        }

        // Cari aktiv server URL-ni yüklə
        const currentApiUrl = localStorage.getItem('API_BASE_URL');
        if (currentApiUrl) {
            setServerUrl(currentApiUrl);
        } else {
            // Əgər API_BASE_URL yoxdursa, konfiqurasiyalardan birincini götür
            const savedConfigs = localStorage.getItem('serverConfigs');
            if (savedConfigs) {
                try {
                    const configs = JSON.parse(savedConfigs);
                    if (configs.length > 0) {
                        setServerUrl(configs[0]);
                    } else {
                        // Heç konfiqurasiya yoxdursa, input boş qalsın
                        setServerUrl('');
                    }
                } catch (error) {
                    console.warn('Konfiqurasiyaları oxumaq olmadı:', error);
                    setServerUrl('');
                }
            } else {
                // localStorage-da heç konfiqurasiya yoxdursa, input boş qalsın
                setServerUrl('');
            }
        }
    }, []);

    // Yalnız super_admin icazə verilir
    if (!isAuthenticated || user?.role !== 'super_admin') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
                    <Shield className="h-16 w-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-800 mb-2">Giriş Qadağandır</h1>
                    <p className="text-gray-600 mb-6">
                        Bu səhifəyə yalnız Super Admin səlahiyyəti olan istifadəçilər daxil ola bilər.
                    </p>
                    <Link 
                        to="/" 
                        className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors duration-200"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Ana Səhifə
                    </Link>
                </div>
            </div>
        );
    }

    const testConnection = async (url) => {
        setIsConnecting(true);
        setConnectionStatus(null);
        
        // İlk toast bildirim
        const loadingToast = toast.loading('Server bağlantısı yoxlanılır...');
        
        try {
            const response = await fetch(`${url}/api/health`, {
                method: 'GET',
                timeout: 5000
            });
            
            if (response.ok) {
                setConnectionStatus('success');
                toast.dismiss(loadingToast);
                toast.success('✅ Server bağlantısı uğurlu!');
                return true;
            } else {
                setConnectionStatus('error');
                toast.dismiss(loadingToast);
                toast.error(`❌ Server cavab verdi lakin xəta: ${response.status}`);
                return false;
            }
        } catch (error) {
            console.error('Connection test failed:', error);
            setConnectionStatus('error');
            toast.dismiss(loadingToast);
            toast.error('❌ Server bağlantısı alınmadı. URL-ni yoxlayın.');
            return false;
        } finally {
            setIsConnecting(false);
        }
    };

    const saveServerConfig = async () => {
        if (!serverUrl.trim()) {
            toast.error('❌ Server URL daxil edin!');
            return;
        }
        
        const isConnected = await testConnection(serverUrl);
        
        if (isConnected) {
            // API base URL-ni localStorage-ə saxla
            localStorage.setItem('API_BASE_URL', serverUrl);
            
            // API servisini dərhal yenilə
            updateApiBaseUrl();
            
            // Əgər bu URL əvvəl saxlanmayıbsa, siyahıya əlavə et
            if (!savedConfigs.includes(serverUrl)) {
                const newConfigs = [...savedConfigs, serverUrl];
                setSavedConfigs(newConfigs);
                localStorage.setItem('serverConfigs', JSON.stringify(newConfigs));
            }

            // Uğurlu saxlanma bildirişi
            toast.success('🎉 Konfiqurasiya uğurla saxlanıldı və aktiv edildi!');
        }
    };

    const selectSavedConfig = (url) => {
        setServerUrl(url);
        
        // Seçilən URL-ni dərhal aktiv API URL kimi təyin et
        localStorage.setItem('API_BASE_URL', url);
        
        // API servisi yenilə
        updateApiBaseUrl();
        
        toast.success(`🔄 Server dəyişdirildi: ${url}`);
    };

    const removeSavedConfig = (urlToRemove) => {
        const filtered = savedConfigs.filter(url => url !== urlToRemove);
        setSavedConfigs(filtered);
        localStorage.setItem('serverConfigs', JSON.stringify(filtered));
        toast.success('🗑️ Konfiqurasiya silindi');
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-6 py-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <Settings className="h-8 w-8 text-mmu-dark mr-3" />
                            <h1 className="text-3xl font-bold text-mmu-dark">Server Konfiqurasiyası</h1>
                        </div>
                      
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-4xl mx-auto px-6 py-8">
                <div className="bg-white rounded-lg shadow-lg p-6">{/* Manual Server URL Input */}
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Server URL
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={serverUrl}
                                onChange={(e) => setServerUrl(e.target.value)}
                                placeholder="Misal: http://192.168.1.100:5000"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-mmu-yellow"
                            />
                            <button
                                onClick={saveServerConfig}
                                disabled={isConnecting}
                                className="px-4 py-2 bg-mmu-dark text-white rounded-md hover:bg-gray-800 disabled:opacity-50 flex items-center"
                            >
                                {isConnecting ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                ) : (
                                    <Wifi className="h-4 w-4 mr-2" />
                                )}
                                Test & Saxla
                            </button>
                        </div>
                        
                        {connectionStatus && (
                            <div className={`mt-2 flex items-center text-sm ${
                                connectionStatus === 'success' ? 'text-green-600' : 'text-red-600'
                            }`}>
                                {connectionStatus === 'success' ? (
                                    <>
                                        <Check className="h-4 w-4 mr-1" />
                                        Uğurlu bağlantı! Konfigurasiya saxlanıldı.
                                    </>
                                ) : (
                                    <>
                                        <X className="h-4 w-4 mr-1" />
                                        Bağlantı xətası. URL-ni yoxlayın.
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Saved Configurations */}
                    {savedConfigs.length > 0 && (
                        <div>
                            <h3 className="text-lg font-medium text-mmu-dark mb-3">Saxlanılmış Serverlər</h3>
                            <div className="space-y-2">
                                {savedConfigs.map((url, index) => (
                                    <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-md">
                                        <span className="text-sm font-mono text-gray-700">{url}</span>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => selectSavedConfig(url)}
                                                className="px-3 py-1 bg-mmu-yellow text-mmu-dark rounded text-sm hover:bg-yellow-400 font-medium"
                                            >
                                                Seç
                                            </button>
                                            <button
                                                onClick={() => removeSavedConfig(url)}
                                                className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200"
                                            >
                                                Sil
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Current Configuration Info */}
                    <div className="mt-6 p-4 bg-mmu-light rounded-md">{/* kırmızı olan sil düyməsini eyni saxladım çünki təhlükəli əməliyyatdır */}
                        <h4 className="font-medium text-mmu-dark mb-2">Cari Konfiqurasiya</h4>
                        <p className="text-sm text-gray-600">
                            API Base URL: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{localStorage.getItem('API_BASE_URL') || 'Təyin edilməyib'}</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ServerConfig;