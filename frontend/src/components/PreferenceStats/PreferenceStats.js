// src/components/PreferenceStats/PreferenceStats.js
import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { BarChart3, Users, TrendingUp, Award, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const PreferenceStats = () => {
    const [loading, setLoading] = useState(true);
    const [preferenceStats, setPreferenceStats] = useState([]);
    const [totalUsers, setTotalUsers] = useState(0);

    useEffect(() => {
        loadPreferenceStatistics();
    }, []);

    const loadPreferenceStatistics = async () => {
        try {
            setLoading(true);
            
            // Yeni API endpoint-dən statistikaları əldə edirik
            const response = await adminAPI.getPreferenceStatistics();
            
            if (!response.data?.success) {
                toast.error('Statistik məlumatlar yüklənə bilmədi');
                return;
            }

            const { rankDistribution, summary } = response.data.data;
            
            setPreferenceStats(rankDistribution || []);
            setTotalUsers(summary?.totalPlaced || 0);
            
        } catch (error) {
            console.error('Seçim statistikaları yüklənərkən xəta:', error);
            toast.error('Seçim statistikaları yüklənə bilmədi');
        } finally {
            setLoading(false);
        }
    };

    const getBarWidth = (count) => {
        if (totalUsers === 0) return 0;
        return Math.max((count / totalUsers) * 100, 2); // Minimum 2% göstər
    };

    // Seçimləri qruplara böl (daha sadə və anlaşıqlı)
    const getGroupedStats = () => {
        const groups = [
            { range: '1-3', label: 'İlk 3 Seçim', color: 'success', min: 1, max: 3 },
            { range: '4-10', label: '4-10cu Seçim', color: 'primary', min: 4, max: 10 },
            { range: '11-20', label: '11-20ci Seçim', color: 'warning', min: 11, max: 20 },
            { range: '21+', label: '21 və Yuxarı', color: 'danger', min: 21, max: 999 }
        ];

        return groups.map(group => {
            const stats = preferenceStats.filter(s => s.rank >= group.min && s.rank <= group.max);
            const count = stats.reduce((sum, s) => sum + s.count, 0);
            const percentage = totalUsers > 0 ? ((count / totalUsers) * 100).toFixed(1) : 0;
            
            return {
                ...group,
                count,
                percentage,
                details: stats
            };
        });
    };

    const getColorClasses = (color) => {
        const colors = {
            success: { 
                bg: 'bg-green-50', 
                text: 'text-green-800', 
                border: 'border-green-200', 
                icon: 'text-green-600',
                bar: 'bg-green-500',
                cardBg: 'bg-gradient-to-br from-green-50 to-green-100'
            },
            primary: { 
                bg: 'bg-mmu-light', 
                text: 'text-mmu-dark', 
                border: 'border-mmu-yellow', 
                icon: 'text-mmu-yellow',
                bar: 'bg-mmu-yellow',
                cardBg: 'bg-gradient-to-br from-mmu-light to-yellow-50'
            },
            warning: { 
                bg: 'bg-orange-50', 
                text: 'text-orange-800', 
                border: 'border-orange-200', 
                icon: 'text-orange-600',
                bar: 'bg-orange-500',
                cardBg: 'bg-gradient-to-br from-orange-50 to-orange-100'
            },
            danger: { 
                bg: 'bg-red-50', 
                text: 'text-red-800', 
                border: 'border-red-200', 
                icon: 'text-red-600',
                bar: 'bg-red-500',
                cardBg: 'bg-gradient-to-br from-red-50 to-red-100'
            }
        };
        return colors[color] || colors.primary;
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                    <span className="ml-2 text-gray-600">Seçim statistikaları yüklənir...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center mb-6">
                <BarChart3 className="h-6 w-6 text-yellow-600 mr-2" />
                <h2 className="text-xl font-bold text-gray-800">Kursantların Seçim Nəticələri</h2>
            </div>

            {/* Ümumi məlumat - sadələşdirilmiş */}
            <div className="bg-gradient-to-r from-mmu-light to-mmu-yellow rounded-lg p-6 mb-6 border-2 border-mmu-yellow shadow-mmu">
                <div className="text-center">
                    <Users className="h-12 w-12 text-mmu-dark mx-auto mb-3" />
                    <p className="text-3xl font-bold text-mmu-dark mb-1">{totalUsers}</p>
                    <p className="text-mmu-dark font-semibold">Ümumi Yerləşdirilən Kursant</p>
                </div>
            </div>

            {/* Sadə qruplar - yaşlılar üçün anlaşıqlı */}
            {preferenceStats.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>Hələ yerləşdirmə statistikaları mövcud deyil</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">
                        Kursantlar neçənci seçimlərinə yerləşdiriliblər?
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {getGroupedStats().map((group) => {
                            const colors = getColorClasses(group.color);
                            
                            return (
                                <div key={group.range} className={`${colors.cardBg} ${colors.border} border-2 rounded-xl p-6 transition-all hover:shadow-mmu-lg hover:scale-105 duration-300`}>
                                    <div className="text-center">
                                        <div className={`inline-flex items-center justify-center w-20 h-20 ${colors.bg} rounded-full mb-4 border-3 ${colors.border} shadow-mmu`}>
                                            <span className={`text-xl font-bold ${colors.text}`}>
                                                {group.range}
                                            </span>
                                        </div>
                                        
                                        <h4 className={`text-lg font-bold ${colors.text} mb-3`}>
                                            {group.label}
                                        </h4>
                                        
                                        <div className="space-y-2">
                                            <p className={`text-3xl font-bold ${colors.text}`}>
                                                {group.count}
                                            </p>
                                            <p className={`text-sm ${colors.text} opacity-80 font-medium`}>
                                                nəfər ({group.percentage}%)
                                            </p>
                                        </div>
                                        
                                        {/* Səliqəli progress göstəricisi */}
                                        <div className="mt-4 w-full bg-white bg-opacity-70 rounded-full h-4 shadow-inner">
                                            <div 
                                                className={`h-4 rounded-full transition-all duration-700 ${colors.bar} shadow-sm`}
                                                style={{ width: `${totalUsers > 0 ? (group.count / totalUsers) * 100 : 0}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            

        </div>
    );
};

export default PreferenceStats;