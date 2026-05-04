import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import {
    Users,
    Shield,
    GraduationCap,
    Target,
    BarChart3,
    Loader2,
    UserCheck,
    Clock,
    Tags
} from 'lucide-react';
import toast from 'react-hot-toast';
import mmuLogo from '../images/MMU Logo 3d.png';
import PreferenceStats from '../components/PreferenceStats/PreferenceStats';

// İxtisas cədvəli komponenti (Plan Yerilarla)
const SpecialtiesTable = () => {
    const [dependencies, setDependencies] = useState([]);
    const [troopTypes, setTroopTypes] = useState([]);
    const [civilSpecialties, setCivilSpecialties] = useState([]);
    const [militarySpecialties, setMilitarySpecialties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [groupedDependencies, setGroupedDependencies] = useState([]);

    // Ümumi Plan Yeri statistikaları
    const [totalStats, setTotalStats] = useState({
        totalTroopQuota: 0,
        totalCivilQuota: 0,
        totalMilitaryQuota: 0
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [depsResponse, troopResp, militaryResp, civilResp] = await Promise.all([
                adminAPI.getDependencies(),
                adminAPI.getTroopTypes(),
                adminAPI.getMilitarySpecialties(),
                adminAPI.getCivilSpecialties(),
            ]);

            if (depsResponse.data?.success) setDependencies(depsResponse.data.data);
            if (troopResp.data?.success) setTroopTypes(troopResp.data.data);
            if (militaryResp.data?.success) setMilitarySpecialties(militaryResp.data.data);
            if (civilResp.data?.success) setCivilSpecialties(civilResp.data.data);

        } catch (error) {
            toast.error('Məlumatlar yüklənərkən xəta baş verdi');
        } finally {
            setLoading(false);
        }
    };

    // Grouping logic və Plan Yeri hesablamaları
    useEffect(() => {
        if (!troopTypes?.length) {
            setGroupedDependencies([]);
            return;
        }

        const grouped = {};
        let totalTroopQuota = 0;
        let totalCivilQuota = 0;
        let totalMilitaryQuota = 0;

        // Bütün qoşun növlərini əlavə et
        troopTypes.forEach(tt => {
            grouped[tt.id] = {
                id: tt.id,
                name: tt.name,
                quota: tt.quota ?? 0,
                isActive: tt.isActive ?? true,
                groups: {},
                hasSpecialties: false
            };
            totalTroopQuota += tt.quota ?? 0;
        });

        // Dependencies-ləri qruplaşdır
        dependencies.forEach(dep => {
            const tId = dep.troopTypeId;

            if (grouped[tId]) {
                grouped[tId].hasSpecialties = true;

                const civilId = dep.civilSpecialtyId;
                if (!grouped[tId].groups[civilId]) {
                    const cs = civilSpecialties.find(c => c.id === civilId);
                    const civilQuota = dep.civilQuota || cs?.quota || 0;
                    
                    grouped[tId].groups[civilId] = {
                        id: civilId,
                        name: dep.civilSpecialty?.name || cs?.name || 'Mülki',
                        quota: civilQuota,
                        isActive: cs?.isActive ?? true,
                        military: []
                    };
                    totalCivilQuota += civilQuota;
                }

                const ms = militarySpecialties.find(m => m.id === dep.militarySpecialtyId);
                const militaryQuota = dep.militaryQuota || ms?.quota || 0;
                
                grouped[tId].groups[civilId].military.push({
                    id: dep.militarySpecialtyId,
                    name: dep.militarySpecialty?.name || ms?.name || 'Hərbi',
                    linkId: dep.id,
                    quota: militaryQuota,
                    isActive: ms?.isActive ?? true,
                });
                
                totalMilitaryQuota += militaryQuota;
            }
        });

        const out = Object.values(grouped)
            .map(t => ({
                ...t,
                civilSpecialties: Object.values(t.groups)
                    .map(c => ({
                        ...c,
                        military: c.military
                    }))
            }));

        setGroupedDependencies(out);
        setTotalStats({
            totalTroopQuota,
            totalCivilQuota,
            totalMilitaryQuota
        });
    }, [dependencies, troopTypes, civilSpecialties, militarySpecialties]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-yellow-600" />
                <span className="ml-2 text-gray-600">Yüklənir...</span>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                    <Shield className="h-5 w-5 mr-2 text-yellow-600" />
                    Plan Yeri Statistikası
                </h3>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm border border-gray-900">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="px-3 py-2  border-b border-gray-900 text-left text-xs font-medium text-gray-700">QOŞUN NÖVÜ</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-center text-xs font-medium text-gray-700">Plan Yeri</th>
                            <th className="px-3 py-2  border-b border-gray-900 text-left text-xs font-medium text-gray-700">Orta ixtisas təhsili üzrə ixtisaslar </th>
                            <th className="px-3 py-2  border-b border-gray-900 text-center text-xs font-medium text-gray-700">Plan Yeri</th>
                            <th className="px-3 py-2  border-b border-gray-900 text-left text-xs font-medium text-gray-700">Hərbi Uçot ixtisası</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-center text-xs font-medium text-gray-700">Plan Yeri</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {groupedDependencies.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center py-8 text-gray-500">
                                    <div className="flex flex-col items-center">
                                        <Target className="h-8 w-8 text-gray-400 mb-2" />
                                        <p>Məlumat tapılmadı</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            groupedDependencies.map((troop) => {
                                if (!troop.hasSpecialties) {
                                    return (
                                        <tr key={`troop-only-${troop.id}`} className="hover:bg-gray-50">
                                            <td className="px-3 py-2 border-b border-gray-900 font-medium text-blue-800">
                                                <div className="flex items-center">
                                                    <Shield className="h-4 w-4 mr-2 text-blue-600" />
                                                    {troop.name}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2 border-b border-gray-900 text-center font-bold text-blue-600">
                                                {troop.quota}
                                            </td>
                                            <td colSpan="4" className="px-3 py-2 border-b border-gray-900 text-center text-gray-500">
                                                İxtisaslar təyin olunmayıb
                                            </td>
                                        </tr>
                                    );
                                }

                                const troopRowSpan = troop.civilSpecialties.reduce((sum, civil) => sum + civil.military.length, 0);
                                let troopRowCounter = 0;

                                return troop.civilSpecialties.map((civil) => {
                                    const civilRowSpan = civil.military.length;
                                    let civilRowCounter = 0;

                                    return civil.military.map((military) => {
                                        const isFirstRowOfTroop = troopRowCounter === 0;
                                        const isFirstRowOfCivil = civilRowCounter === 0;

                                        troopRowCounter++;
                                        civilRowCounter++;

                                        return (
                                            <tr key={`${troop.id}-${civil.id}-${military.linkId}`} className="hover:bg-gray-50">
                                                {/* Qoşun Növü */}
                                                {isFirstRowOfTroop && (
                                                    <td rowSpan={troopRowSpan} className="px-3 py-2 border-b border-gray-900 align-top font-medium text-blue-800 border-r">
                                                        <div className="flex items-center">
                                                            <Shield className="h-4 w-4 mr-2 text-blue-600" />
                                                            {troop.name}
                                                        </div>
                                                    </td>
                                                )}
                                                {/* Qoşun Plan Yeri */}
                                                {isFirstRowOfTroop && (
                                                    <td rowSpan={troopRowSpan} className="px-3 py-2 border-b border-gray-900 text-center align-top font-bold text-blue-600 border-r">
                                                        {troop.quota}
                                                    </td>
                                                )}
                                                {isFirstRowOfCivil && (
                                                    <td rowSpan={civilRowSpan} className="px-3 py-2 border-b border-gray-900 align-top font-medium text-green-800 border-r">
                                                        <div className="flex items-center">
                                                            <GraduationCap className="h-4 w-4 mr-2 text-green-600" />
                                                            {civil.name}
                                                        </div>
                                                    </td>
                                                )}
                                                {isFirstRowOfCivil && (
                                                    <td rowSpan={civilRowSpan} className="px-3 py-2 border-b border-gray-900 text-center align-top font-bold text-green-600 border-r">
                                                        {civil.quota}
                                                    </td>
                                                )}
                                                {/* Hərbi İxtisas */}
                                                <td className="px-3 py-2 border-b border-gray-900 font-medium text-gray-800">
                                                    <div className="flex items-center">
                                                        <Target className="h-4 w-4 mr-2 text-yellow-600" />
                                                        {military.name}
                                                    </div>
                                                </td>
                                                {/* Hərbi Plan Yeri */}
                                                <td className="px-3 py-2 border-b border-gray-900 text-center font-bold text-yellow-600">
                                                    {military.quota}
                                                </td>
                                            </tr>
                                        );
                                    });
                                });
                            })
                        )}
                    </tbody>
                    
                    {/* Ümumi Plan Yeri Cəmi Sətiri */}
                    <tfoot className="bg-gray-100 text-dark">
                        <tr>
                            <td className="px-3 py-3 text-left font-bold">
                                ÜMUMİ Plan Yeri CƏMİ:
                            </td>
                            <td className="px-3 py-3 text-center font-bold text-lg border-r border-gray-600">
                                {totalStats.totalTroopQuota}
                            </td>
                            <td className="px-3 py-3 text-left font-bold">
                                
                            </td>
                            <td className="px-3 py-3 text-center font-bold text-lg border-r border-gray-600">
                                {totalStats.totalCivilQuota}
                            </td>
                            <td className="px-3 py-3 text-left font-bold">
                                
                            </td>
                            <td className="px-3 py-3 text-center font-bold text-lg">
                                {totalStats.totalMilitaryQuota}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
};

const OptimizedAdminDashboard = () => {
    const [statistics, setStatistics] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            const statsResponse = await adminAPI.getStatistics();

            if (statsResponse.data.success) {
                setStatistics(statsResponse.data.data);
            }

        } catch (error) {
            toast.error('Dashboard məlumatları yüklənərkən xəta baş verdi');
        } finally {
            setLoading(false);
        }
    };

    // Animated counter hook
    const useAnimatedCounter = (end, duration = 1500) => {
        const [count, setCount] = useState(0);

        useEffect(() => {
            let startTimestamp = null;
            const step = (timestamp) => {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                setCount(Math.floor(progress * end));
                if (progress < 1) {
                    window.requestAnimationFrame(step);
                }
            };
            window.requestAnimationFrame(step);
        }, [end, duration]);

        return count;
    };

    // Stat kart komponenti - sarı rənglə
    const StatCard = ({ title, value, icon: Icon, color, description, delay = 0 }) => {
        const animatedValue = useAnimatedCounter(value, 1000 + delay * 100);

        return (
            <div className="group relative overflow-hidden rounded-2xl bg-white shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer border border-gray-100">
                <div className="p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <div className="flex items-center mb-2">
                                <div className={`${color} rounded-xl p-2 mr-3`}>
                                    <Icon className="h-4 w-4 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-medium text-gray-600 uppercase tracking-wide">{title}</h3>
                                </div>
                            </div>
                            <div className="flex items-baseline mb-1">
                                <p className="text-2xl font-bold font-mono" style={{ color: '#252F3E' }}>
                                    {typeof value === 'number' ? animatedValue.toLocaleString() : value}
                                </p>
                            </div>
                            <p className="text-xs text-gray-500">{description}</p>
                        </div>
                    </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
                    <div className={`h-full ${color} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500`}></div>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-yellow-600 mx-auto mb-4" />
                    <p className="text-gray-600">Məlumatlar yüklənir...</p>
                </div>
            </div>
        );
    }

    const statCards = [
        {
            title: 'Ümumi Kursant Sayı',
            value: statistics?.totalUsers || 0,
            icon: Users,
            color: 'bg-yellow-500',
            description: 'Sistemdə qeydiyyatdan keçən kursantlar'
        },
        {
            title: 'Seçimi Tamamlayan Kursant Sayı',
            value: (statistics?.totalUsers - (statistics?.unsubmittedUsers || 0)) || 0,
            icon: UserCheck,
            color: 'bg-yellow-500',
            description: 'Seçimlərini tamamlayan kursantlar'
        },
        {
            title: 'Seçim Gözləyən Kursant Sayı',
            value: statistics?.unsubmittedUsers || 0,
            icon: Clock,
            color: 'bg-yellow-500',
            description: 'Seçim etməyən kursantlar'
        },
        {
            title: 'Seçim oluna bilən Qoşun Növü Sayı',
            value: statistics?.totalTroopTypes || "təyin olunmayıb",
            icon: Tags,
            color: 'bg-yellow-500',
            description: 'Aktiv qoşun növləri'
        },
        {
            title: 'Seçim oluna bilən Orta ixtisas təhsili üzrə ixtisaslarının Sayı',
            value: statistics?.totalCivilSpecialties || 0,
            icon: GraduationCap,
            color: 'bg-yellow-500',
            description: 'Aktiv Orta ixtisas təhsili üzrə ixtisaslar'
        },
        {
            title: 'Seçim oluna bilən Hərbi Uçot İxtisas Sayı',
            value: statistics?.totalMilitarySpecialties || 0,
            icon: Shield,
            color: 'bg-yellow-500',
            description: 'Aktiv hərbi uçot ixtisaslar'
        },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-6 py-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-bold" style={{ color: '#252F3E' }}>Statistik Məlumatlar</h1>
                        </div>
                        
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 py-8">
                {/* Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {statCards.map((stat, index) => (
                        <StatCard key={index} {...stat} delay={index} />
                    ))}
                </div>

                {/* Plan Yeri Statistikası */}
                <div className="mb-8">
                    <SpecialtiesTable />
                </div>

                {/* Seçim Prioritet Statistikaları */}
                <div className="mb-8">
                    <PreferenceStats />
                </div>
            </div>
        </div>
    );
};

export default OptimizedAdminDashboard;