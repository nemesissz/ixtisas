import React, { useState, useEffect, useMemo } from 'react';
import { confirmDialog } from '../components/confirmDialog';
import { adminAPI } from '../services/api';
import { 
    Download, Filter, Trash2, Users, UserCheck, UserX, PlayCircle, Eye, Loader2, 
    Shield, GraduationCap, Link as LinkIcon, Target, Award, ArrowRight, BarChart3, AlertTriangle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

// Score formatlama köməkçi funksiyası
const formatScore = (score) => {
    if (score === null || score === undefined || score === '') return '';
    const num = typeof score === 'number' ? score : parseFloat(score);
    if (isNaN(num)) return '';
    return num.toFixed(2);
};

// Stage adlarını Azərbaycan dilinə çevirən funksiya
const getStageDisplayName = (stage) => {
    switch (stage) {
        case 'troop':
            return 'Qoşun Növü';
        case 'civil':
            return 'Orta ixtisas təhsili üzrə ixtisaslar';
        case 'military':
            return 'Hərbi Uçot İxtisası';
        default:
            return stage.toUpperCase();
    }
};

const PlacementQuotaTable = ({ results, dependencies, troopTypes, civilSpecialties, militarySpecialties, currentStage }) => {
    
    // Nəticələrə görə Kvota və Bal məlumatlarını hesablayırıq
    const calculatedStats = useMemo(() => {
        const stats = new Map();
        const groupedDeps = {};

        dependencies.forEach(dep => {
            const troop = troopTypes.find(t => t.id === dep.troopTypeId);
            const civil = civilSpecialties.find(c => c.id === dep.civilSpecialtyId);
            const military = militarySpecialties.find(m => m.id === dep.militarySpecialtyId);
            
            if (!troop || !civil || !military) return;

            if (!groupedDeps[dep.troopTypeId]) groupedDeps[dep.troopTypeId] = { 
                name: troop.name, 
                quota: troop.quota, 
                assignedCount: 0,
                civil: {} 
            };
            if (!groupedDeps[dep.troopTypeId].civil[dep.civilSpecialtyId]) groupedDeps[dep.troopTypeId].civil[dep.civilSpecialtyId] = {
                name: civil.name, 
                quota: civil.quota, 
                assignedCount: 0,
                military: {}
            };
            
            const key = `${dep.troopTypeId}-${dep.civilSpecialtyId}-${dep.militarySpecialtyId}`;
            groupedDeps[dep.troopTypeId].civil[dep.civilSpecialtyId].military[dep.militarySpecialtyId] = {
                key,
                name: military.name,
                quota: military.quota,
                assignedCount: 0,
                scores: [],
                linkId: dep.id
            };
            stats.set(key, groupedDeps[dep.troopTypeId].civil[dep.civilSpecialtyId].military[dep.militarySpecialtyId]);
        });
        
        // YENİ: Mərhələyə görə sayma məntiqi
        const uniqueUsers = new Map();
        results.filter(r => r.status.startsWith('PLACED')).forEach(r => {
            if (!uniqueUsers.has(r.userId)) {
                uniqueUsers.set(r.userId, r);
            }
        });
        
        Array.from(uniqueUsers.values()).forEach(r => {
            // Qoşun növü səviyyəsində say
            if (groupedDeps[r.placedTroopTypeId]) {
                groupedDeps[r.placedTroopTypeId].assignedCount++;
            }
            
            // Mülki ixtisas səviyyəsində say (əgər varsa)
            if (r.placedCivilSpecialtyId && groupedDeps[r.placedTroopTypeId]?.civil[r.placedCivilSpecialtyId]) {
                groupedDeps[r.placedTroopTypeId].civil[r.placedCivilSpecialtyId].assignedCount++;
            }
            // Hərbi ixtisas səviyyəsində say (əgər varsa)
            const key = `${r.placedTroopTypeId}-${r.placedCivilSpecialtyId}-${r.placedMilitarySpecialtyId}`;
            const stat = stats.get(key);
            if (stat && r.placedMilitarySpecialtyId) {
                stat.assignedCount++;
                if (r.score !== null) {
                    stat.scores.push(r.score);
                }
            }
        });

        // YENİ: Cari mərhələyə görə filtrlə
        const finalData = Object.values(groupedDeps)
            .map(troop => ({
                ...troop,
                civil: Object.values(troop.civil).map(civil => ({
                    ...civil,
                    military: Object.values(civil.military).map(military => ({
                        ...military,
                        minScore: military.scores.length > 0 ? Math.min(...military.scores) : 0,
                        maxScore: military.scores.length > 0 ? Math.max(...military.scores) : 0,
                        scoreCount: military.scores.length,
                    }))
                }))
            }))
            .filter(troop => {
                // Yalnız yerleşdirilmiş qoşun növlərini göstər
                if (currentStage === 'troop') {
                    return troop.assignedCount > 0;
                }
                return true;
            })
            .map(troop => ({
                ...troop,
                civil: troop.civil
                    .filter(civil => {
                        // Yalnız yerleşdirilmiş mülki ixtisasları göstər
                        if (currentStage === 'civil') {
                            return civil.assignedCount > 0;
                        }
                        return true;
                    })
                    .map(civil => ({
                        ...civil,
                        military: civil.military
                            .filter(military => {
                                // Yalnız yerleşdirilmiş hərbi ixtisasları göstər
                                if (currentStage === 'military') {
                                    return military.assignedCount > 0;
                                }
                                return true;
                            })
                    }))
            }))
            .filter(troop => troop.civil.length > 0) // Boş qoşun növlərini gizlət
            .sort((a,b) => a.name.localeCompare(b.name));

        return finalData;
    }, [results, dependencies, troopTypes, civilSpecialties, militarySpecialties, currentStage]);

    if (!dependencies || dependencies.length === 0) {
        return <div className="bg-white rounded-lg shadow p-4 text-center text-gray-500">
            <AlertTriangle className="h-5 w-5 inline mr-2 text-yellow-500" /> 
            Yerləşdirmə statlarını görmək üçün İxtisas Asılılıqları təyin edilməlidir.
        </div>;
    }

    const getUtilizationColor = (assigned, quota) => {
        if (quota === 0) return 'text-gray-500';
        const ratio = assigned / quota;
        if (ratio >= 1) return 'text-red-600 font-bold';
        if (ratio > 0.7) return 'text-yellow-600 font-bold';
        if (ratio > 0) return 'text-green-600 font-bold';
        return 'text-gray-500';
    };

    const getUtilizationBackground = (assigned, quota) => {
        if (quota === 0) return 'bg-gray-100';
        const ratio = assigned / quota;
        if (ratio >= 1) return 'bg-red-50';
        if (ratio > 0.7) return 'bg-yellow-50';
        if (ratio > 0) return 'bg-green-50';
        return 'bg-gray-50';
    };

    // YENİ: Mərhələyə görə başlıq
    const getStageTitle = () => {
        switch(currentStage) {
            case 'troop': return 'Qoşun növü yerləşdirməsi';
            case 'civil': return 'Orta ixtisas təhsili üzrə ixtisasların yerləşdirməsi';
            case 'military': return 'Hərbi uçot ixtisası yerləşdirməsi (Yekun)';
            default: return 'Yerləşdirmə Kvotası Təhlili';
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200">
            <div className="p-4 bg-mmu-dark text-white flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2" />
                    {getStageTitle()} ({results.length} kursant əsasında)
                </h3>
               
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm border border-gray-900">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-3 py-2 border-b border-gray-900  text-left text-xs font-semibold text-gray-700 w-2/12">QOŞUN NÖVÜ</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-left text-xs font-semibold text-gray-700 w-3/12">Orta ixtisas təhsili üzrə ixtisaslar </th>
                            <th className="px-3 py-2  border-b border-gray-900 text-left text-xs font-semibold text-gray-700 w-3/12">Hərbi Uçot ixtisası</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-center text-xs font-semibold text-gray-700 w-1/12">Plan Yeri</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-center text-xs font-semibold text-gray-700 w-1/12">YERLƏŞİB</th>
                            <th className="px-3 py-2 border-b border-gray-900  text-center text-xs font-semibold text-gray-700 w-2/12">BAL (Min-Max)</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {calculatedStats.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="text-center py-8 text-gray-500">
                                    <div className="flex flex-col items-center">
                                        <AlertTriangle className="h-8 w-8 text-yellow-500 mb-2" />
                                        <p>Heç bir yerleşdirmə tapılmadı</p>
                                        <p className="text-xs mt-1">
                                            {currentStage === 'troop' && 'Qoşun növü yerləşdirməsi hələ baş tutmayıb'}
                                            {currentStage === 'civil' && 'Orta ixtisas təhsili üzrə ixtisasın yerləşdirməsi hələ baş tutmayıb'}
                                            {currentStage === 'military' && 'Hərbi uçot ixtisası yerləşdirməsi hələ baş tutmayıb'}
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        ) : calculatedStats.map((troop, tIdx) => {
                            const troopRowSpan = troop.civil.reduce((sum, civil) => sum + civil.military.length, 0);
                            let troopRowCounter = 0;

                            return troop.civil.map((civil, cIdx) => {
                                const civilRowSpan = civil.military.length;
                                let civilRowCounter = 0;

                                return civil.military.map((military, mIdx) => {
                                    const isFirstRowOfTroop = troopRowCounter === 0;
                                    const isFirstRowOfCivil = civilRowCounter === 0;
                                    
                                    troopRowCounter++;
                                    civilRowCounter++;

                                    return (
                                        <tr key={military.key} className="hover:bg-gray-50">
                                            {/* Qoşun Növü */}
                                            {isFirstRowOfTroop && (
                                                <td rowSpan={troopRowSpan} className={`px-3 py-2 align-top font-bold text-blue-800 border-r border-b border-gray-900 ${getUtilizationBackground(troop.assignedCount, troop.quota)}`}>
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <Shield className="h-4 w-4 inline mr-1 text-blue-600" />
                                                            {troop.name}
                                                        </div>
                                                        <div className="text-xs font-normal">
                                                            <span className={getUtilizationColor(troop.assignedCount, troop.quota)}>
                                                                {troop.assignedCount}/{troop.quota}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                            )}
                                            {/* Mülki İxtisas */}
                                            {isFirstRowOfCivil && (
                                                <td rowSpan={civilRowSpan} className={`px-3 py-2 align-top font-medium text-green-800 border-r border-b border-gray-900 ${getUtilizationBackground(civil.assignedCount, civil.quota)}`}>
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <GraduationCap className="h-4 w-4 inline mr-1 text-green-600" />
                                                            {civil.name}
                                                        </div>
                                                        <div className="text-xs font-normal">
                                                            <span className={getUtilizationColor(civil.assignedCount, civil.quota)}>
                                                                {civil.assignedCount}/{civil.quota}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                            )}
                                            {/* Hərbi İxtisas */}
                                            <td className={`px-3 py-2 border-b border-gray-900 font-medium text-gray-800 ${getUtilizationBackground(military.assignedCount, military.quota)}`}>
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <Target className="h-4 w-4 inline mr-1 text-yellow-600" />
                                                        {military.name}
                                                    </div>
                                                </div>
                                            </td>
                                            {/* Kvota */}
                                            <td className={`px-3 py-2 border-b border-gray-900 border-r  text-center font-bold text-gray-700 ${getUtilizationBackground(military.assignedCount, military.quota)}`}>
                                                {military.quota}
                                            </td>
                                            {/* Yerləşib */}
                                            <td className={`px-3 py-2 border-b border-gray-900 border-r  text-center font-bold ${getUtilizationBackground(military.assignedCount, military.quota)}`}>
                                                <span className={getUtilizationColor(military.assignedCount, military.quota)}>
                                                    {military.assignedCount}
                                                </span>
                                            </td>
                                            {/* Bal (Min-Max) */}
                                            <td className={`px-3 py-2 border-b border-gray-900 text-center ${getUtilizationBackground(military.assignedCount, military.quota)}`}>
                                                {military.assignedCount > 0 ? (
                                                    <span className="font-semibold text-xs">
                                                        {military.minScore?.toFixed(2)} - {military.maxScore?.toFixed(2)}
                                                    </span>
                                                ) : (
                                                    <span className="text-gray-400">Təyin edilməyib</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                });
                            });
                        })}
                    </tbody>
                </table>
            </div>
            
            {/* Açıqlama */}
         
        </div>
    );
};

// YENİ KOMPONENT: 3 Mərhələli Yerləşdirmə İdarəetmə Paneli
const ThreeStepAllocation = ({ onConfirm, loading, onResetResults, currentStage, onStageChange }) => {
    const stages = [
        { id: 'troop', name: 'Qoşun növü üzrə', icon: Shield },
        { id: 'civil', name: 'Orta ixtisas təhsili üzrə', icon: GraduationCap },
        { id: 'military', name: 'Hərbi uçot ixtisası üzrə (Yekun)', icon: Target },
    ];
    
    const handleRun = (mode) => {
        onConfirm(mode, currentStage);
    };

    // YENİ: setCurrentStage silinib, onStageChange istifadə olunur
    const handleStageChange = (stageId) => {
        onStageChange(stageId); // Əsas komponentdən gələn funksiya
    };

    return (
        <div className="card p-4 mb-6 border-l-4 border-mmu-yellow">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-mmu-dark flex items-center">
                    <LinkIcon className="h-6 w-6 mr-2" /> 3 Mərhələli yerləşdirmə
                </h2>
                <button className="btn-outline flex items-center px-3 py-2 text-sm" onClick={onResetResults}>
                     <Trash2 className="h-4 w-4 mr-2" /> Bütün Nəticələri Sıfırla
                </button>
            </div>
            
            <div className="flex space-x-2 mb-4">
                {stages.map((s) => {
                    const Icon = s.icon;
                    return (
                        <button
                            key={s.id}
                            onClick={() => handleStageChange(s.id)}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors border ${currentStage === s.id ? 'bg-mmu-yellow text-mmu-dark border-mmu-yellow shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border-gray-300'}`}
                        >
                           <Icon className="h-4 w-4 inline mr-1" /> {s.name}
                        </button>
                    );
                })}
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg flex justify-between items-center">
                <p className="text-sm font-medium text-gray-700">
                   Hazırki mərhələ: 
                   <span className="font-bold ml-1 text-mmu-dark">{stages.find(s => s.id === currentStage)?.name}</span>
                </p>
                
                <div className="flex space-x-3">
                    <button
                        onClick={() => handleRun('simulation')}
                        disabled={loading.simulation || loading.final}
                        className="btn-secondary flex items-center justify-center px-4 py-2 text-sm"
                    >
                        {loading.simulation && <Loader2 className="animate-spin h-4 w-4 mr-2" />}
                        Simulyasiya Et
                    </button>
                    <button
                        onClick={() => handleRun('final')}
                        disabled={loading.simulation || loading.final}
                        className="btn-primary flex items-center justify-center px-4 py-2 text-sm"
                    >
                        {loading.final && <Loader2 className="animate-spin h-4 w-4 mr-2" />}
                        Mərhələni Tamamla
                    </button>
                </div>
            </div>
            {currentStage === 'military' && (
                 <p className="text-xs text-red-500 mt-2">
                 </p>
            )}
        </div>
    );
};
const AdminAllocationResults = () => {
    const [results, setResults] = useState([]);
    const [currentStage, setCurrentStage] = useState('troop'); // YENİ: Cari mərhələ state-i
    const [loading, setLoading] = useState(true);
    const [allocLoading, setAllocLoading] = useState({ simulation: false, final: false });
    const [simulationResults, setSimulationResults] = useState(null);
    const [totalSubmittedUsers, setTotalSubmittedUsers] = useState(0); 
    const [filters, setFilters] = useState({
        status: '', troopTypeId: '', civilSpecialtyId: '',
        militarySpecialtyId: '', minScore: '', maxScore: ''
    });

    const [troopTypes, setTroopTypes] = useState([]);
    const [civilSpecialties, setCivilSpecialties] = useState([]);
    const [militarySpecialties, setMilitarySpecialties] = useState([]);
    const [dependencies, setDependencies] = useState([]);

    useEffect(() => {
        loadInitialData();
    }, []);

    useEffect(() => {
        if (!simulationResults) {
            loadResults();
        }
    }, [JSON.stringify(filters)]);

    // YENİ: Mərhələ dəyişikliyi funksiyası - əlavə edin
    const handleStageChange = (stage) => {
        setCurrentStage(stage);
    };

    const handleResetResults = async () => {
        // BÜTÜN məlumatları sıfırlamaq
        const confirmed = await confirmDialog(
            'BÜTÜN nəticələri sıfırlamaq istədiyinizə əminsiniz?\n\n' +
            'Bu əməliyyat:\n' +
            '• Yerləşdirmə nəticələrini təmizləyəcək\n' +
            '• Bütün kursantların təyinatlarını sıfırlayacaq\n' +
            '• Bütün seçim loglarını siləcək\n\n' +
            'Bu əməliyyat geri qaytarıla bilməz!'
        );
        
        if (!confirmed) return;
        
        try {
            // BÜTÜN yerləşdirmə məlumatlarını sıfırla
            await adminAPI.resetAllocationResults();
            
            // Kursant təyinatlarını da sıfırla
            await adminAPI.resetUserAssignments();
            
            toast.success('Bütün yerləşdirmə nəticələri və kursant təyinatları uğurla sıfırlandı.');
            setSimulationResults(null);
            await loadResults();
            await loadInitialData(); // Statistikaları yenilə
        } catch (e) {
            toast.error(e.response?.data?.message || 'Nəticələri sıfırlayarkən xəta baş verdi.');
        }
    };

    const loadInitialData = async () => {
        try {
            setLoading(true);
            const [troopsRes, civilRes, militaryRes, depsRes, statsRes] = await Promise.all([
                adminAPI.getTroopTypes(),
                adminAPI.getCivilSpecialties(),
                adminAPI.getMilitarySpecialties(),
                adminAPI.getDependencies(),
                adminAPI.getStatistics()
            ]);

            if (troopsRes.data.success) setTroopTypes(troopsRes.data.data);
            if (civilRes.data.success) setCivilSpecialties(civilRes.data.data);
            if (militaryRes.data.success) setMilitarySpecialties(militaryRes.data.data);
            if (depsRes.data.success) setDependencies(depsRes.data.data);
            
            if (statsRes.data.success) {
                const totalUsers = statsRes.data.data.totalUsers || 0;
                const unsubmittedUsers = statsRes.data.data.unsubmittedUsers || 0;
                setTotalSubmittedUsers(totalUsers - unsubmittedUsers); 
            }

            await loadResults();
        } catch (error) {
            toast.error("İlkin məlumatlar yüklənərkən xəta baş verdi.");
        } finally {
            setLoading(false);
        }
    };

    const loadResults = async () => {
        try {
            setLoading(true);
            const resultsRes = await adminAPI.getAllocationResults(filters);
            if (resultsRes.data.success) setResults(resultsRes.data.data);
        } catch (e) {
            toast.error("Nəticələr yüklənərkən xəta baş verdi.");
        } finally {
            setLoading(false);
        }
    }

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => {
            const newFilters = { ...prev, [name]: value };
            if (name === 'troopTypeId') {
                newFilters.civilSpecialtyId = '';
                newFilters.militarySpecialtyId = '';
            }
            if (name === 'civilSpecialtyId') {
                newFilters.militarySpecialtyId = '';
            }
            return newFilters;
        });
    };

    const filteredCivilSpecialties = useMemo(() => {
        if (!filters.troopTypeId) {
            return civilSpecialties;
        }
        const relevantCivilIds = new Set(
            dependencies
                .filter(d => String(d.troopTypeId) === String(filters.troopTypeId))
                .map(d => d.civilSpecialtyId)
        );
        return civilSpecialties.filter(cs => relevantCivilIds.has(cs.id));
    }, [filters.troopTypeId, dependencies, civilSpecialties]);

    const filteredMilitarySpecialties = useMemo(() => {
        if (!filters.troopTypeId) {
            return militarySpecialties;
        }
        let relevantDeps = dependencies.filter(d => String(d.troopTypeId) === String(filters.troopTypeId));
        if (filters.civilSpecialtyId) {
            relevantDeps = relevantDeps.filter(d => String(d.civilSpecialtyId) === String(filters.civilSpecialtyId));
        }
        const relevantMilitaryIds = new Set(relevantDeps.map(d => d.militarySpecialtyId));
        return militarySpecialties.filter(ms => relevantMilitaryIds.has(ms.id));
    }, [filters.troopTypeId, filters.civilSpecialtyId, dependencies, militarySpecialties]);

       const handleRunAllocation = async (mode, stage) => {
        if (mode === 'final') {
            if (stage === 'military') {
                 const confirmed = await confirmDialog('YEKUN yerləşdirməni başlatmaq istədiyinizə əminsiniz? Bu əməliyyat allocation_results cədvəlini yeniləyəcək.');
                 if (!confirmed) return;
            } else {
                 const confirmed = await confirmDialog(`${getStageDisplayName(stage)} mərhələsini yekunlaşdırmaq istədiyinizə əminsiniz? Bu, kursantların təyinat sahələrini yeniləyəcək.`);
                 if (!confirmed) return;
            }
        }
        setAllocLoading(prev => ({ ...prev, [mode]: true }));
        setSimulationResults(null); 
        
        const toastId = toast.loading(`'${mode === 'simulation' ? 'Simulyasiya' : 'Mərhələni Tamamla'}' (${getStageDisplayName(stage)}) prosesi başladı...`);
        try {
            const resp = await adminAPI.runAllocation({ mode, stage }); 
            
            toast.success(resp.data?.message || 'Əməliyyat uğurla tamamlandı.', { id: toastId });
            
            if (mode === 'simulation') {
                const simData = resp.data.data;
                const resultsWithNames = simData.results.map(res => ({
                    ...res,
                    troopTypeName: troopTypes.find(t => t.id === res.placedTroopTypeId)?.name || '-',
                    civilSpecialtyName: civilSpecialties.find(c => c.id === res.placedCivilSpecialtyId)?.name || '-',
                    militarySpecialtyName: militarySpecialties.find(m => m.id === res.placedMilitarySpecialtyId)?.name || '-',
                }));
                
                // Final simulyasiya nəticələrini təyin edirik
                setSimulationResults({ ...simData, results: resultsWithNames });
            } else if (mode === 'final') {
                // Final mərhələlərində UI-ı yenilə
                await loadResults(); 
                const stageText = stage === 'troop' ? 'Qoşun növü təyinatları' : stage === 'civil' ? 'İxtisas təyinatları' : 'Hərbi uçot təyinatları';
                toast.success(`${stageText} uğurla tamamlandı.`);
            }
        } catch (e) {
            const errorMessage = e.response?.data?.message || 'Yerləşdirmə prosesində kritik xəta baş verdi.';
            const suggestion = '';
            toast.error(<div><b>{errorMessage}</b><p className="text-xs mt-1">{suggestion}</p></div>, { id: toastId, duration: 10000 });
        } finally {
            setAllocLoading(prev => ({ ...prev, [mode]: false }));
        }
    };

    // YENİ: Unikal nəticələri hesablamaq üçün memoized funksiya
    const uniqueDisplayResults = useMemo(() => {
        const dataSet = simulationResults ? simulationResults.results : results;
        if (!dataSet || dataSet.length === 0) return [];
        
        const uniqueMap = new Map();
        
        dataSet.forEach(r => {
            // Hər bir kursant üçün ən son gələn nəticəni saxlayın
            // Bu, Qoşun/Mülki/Military mərhələlərindəki ən son qeydi göstərəcək
            uniqueMap.set(r.userId, r);
        });
        
        return Array.from(uniqueMap.values());
    }, [simulationResults, results]);

    // YENİ: Düzgün statistikaları hesablamaq
    const placedCount = useMemo(() => {
        return uniqueDisplayResults.filter(r => r.status.startsWith('PLACED')).length;
    }, [uniqueDisplayResults]);

    const notPlacedCount = useMemo(() => {
        return uniqueDisplayResults.filter(r => r.status === 'NOT_PLACED').length;
    }, [uniqueDisplayResults]);

    const readyForAllocation = totalSubmittedUsers; 
    const remainingToPlace = Math.max(0, readyForAllocation - placedCount);

    const handleExport = () => {
        const dataSet = uniqueDisplayResults; // YENİ: Unikal nəticələri istifadə edirik
        if (dataSet.length === 0) {
            toast.error("İxrac etmək üçün məlumat yoxdur.");
            return;
        }

        const workbook = XLSX.utils.book_new();

        const dataToExport = dataSet.map((r, index) => ({
            'Sıra №': index + 1, // 1-dən başlayan sıra nömrəsi
            'Fin Kod': r.finCode,
            'İş Nömrəsi': r.pagonNo,
             'Soyadı': r.lastName, 
             'Adı': r.firstName,
                'Ata Adı': r.fatherName,
              'Balı': formatScore(r.score) || '0.00',
            'Qoşun Növü': r.troopTypeName || '-', 'Orta ixtisas təhsili üzrə ixtisaslar ': r.civilSpecialtyName || '-',
            'Hərbi Uçot İxtisası': r.militarySpecialtyName || '-', 'Neçənci Seçimi': r.placedRank || '-',
            'Qeyd': ' '
        }));
        const worksheetResults = XLSX.utils.json_to_sheet(dataToExport);
        XLSX.utils.book_append_sheet(workbook, worksheetResults, "Kursant Neticeleri");

        // YENİ: Unikal kursantlarla kvota statistikasını hesablayırıq
        const placementStats = {};
        dataSet.filter(r => r.status.startsWith('PLACED')).forEach(r => {
            const key = `${r.placedTroopTypeId}-${r.placedCivilSpecialtyId}-${r.placedMilitarySpecialtyId}`;
            if (!placementStats[key]) {
                placementStats[key] = {
                    'Qoşun Növü': r.troopTypeName,
                    'Orta ixtisas təhsili üzrə ixtisaslar  ': r.civilSpecialtyName,
                    'Hərbi Uçot İxtisası': r.militarySpecialtyName,
                    Yerləşib: 0,
                    Bal: []
                };
            }
            placementStats[key].Yerləşib++;
            if (r.score !== null) placementStats[key].Bal.push(r.score);
        });
        
        const quotaExportData = Object.values(placementStats).map(stat => {
            const minScore = stat.Bal.length > 0 ? Math.min(...stat.Bal) : 0;
            const maxScore = stat.Bal.length > 0 ? Math.max(...stat.Bal) : 0;
            const militaryQuota = militarySpecialties.find(m => m.name === stat['Hərbi İxtisas'])?.quota || 0;
            
            return {
                'Qoşun Növü': stat['Qoşun Növü'],
                'Orta İxtisas Təhsili Üzrə İxtisası': stat['Orta İxtisas Təhsili Üzrə İxtisası'],
                'Hərbi Uçot İxtisası': stat['Hərbi Uçot İxtisası'],
                'Kvota Yeri': militaryQuota,
                'Yerləşdirilib': stat.Yerləşib,
                'Doluluq (%)': militaryQuota > 0 ? ((stat.Yerləşib / militaryQuota) * 100).toFixed(2) : 'N/A',
                'Min Bal': minScore.toFixed(2),
                'Max Bal': maxScore.toFixed(2),
            };
        }).sort((a, b) => {
            if (a['Qoşun Növü'] < b['Qoşun Növü']) return -1;
            if (a['Qoşun Növü'] > b['Qoşun Növü']) return 1;
            if (a['Orta ixtisas təhsili üzrə ixtisaslar '] < b['Orta ixtisas təhsili üzrə ixtisaslar']) return -1;
            if (a['Orta ixtisas təhsili üzrə ixtisaslar'] > b['Orta ixtisas təhsili üzrə ixtisaslar']) return 1;
            if (a['Hərbi Uçot İxtisası'] < b['Hərbi Uçot İxtisası']) return -1;
            if (a['Hərbi Uçot İxtisası'] > b['Hərbi Uçot İxtisası']) return 1;
            return 0;
        });

        const worksheetQuota = XLSX.utils.json_to_sheet(quotaExportData);
        XLSX.utils.book_append_sheet(workbook, worksheetQuota, "Kvota Təhlili");

        XLSX.writeFile(workbook, `yerlesdirme_neticeleri_${simulationResults ? 'simulyasiya' : 'yekun'}_${new Date().toISOString().split('T')[0]}.xlsx`);
        toast.success("Nəticələr uğurla ixrac edildi.");
    };

   return (
       <div className="admin-container">
            
            <div className="flex flex-col mb-6">
                <h1 className="text-3xl font-bold text-mmu-dark mb-4">Yerləşdirmə nəticələri</h1>
            </div>

            {/* YENİ: 3 Mərhələli İdarəetmə Paneli */}
           <ThreeStepAllocation 
                onConfirm={handleRunAllocation} 
                loading={allocLoading} 
                onResetResults={handleResetResults}
                currentStage={currentStage}
                onStageChange={handleStageChange} // YENİ: Funksiyanı ötürürük
            />

            {simulationResults && (
                <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6" role="alert">
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="font-bold flex items-center"><Eye className="h-5 w-5 mr-2" /> Simulyasiya Nəticələri</p>
                            <p className="text-sm">Bu nəticələr databazada saxlanılmayıb. Yekun nəticələri görmək üçün simulyasiyanı təmizləyin.</p>
                        </div>
                        <button onClick={() => setSimulationResults(null)} className="font-bold p-2 hover:bg-yellow-200 rounded-md">Təmizlə</button>
                    </div>
                </div>
            )}
            
            {/* Ümumi Statistik Kartlar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="card p-4 flex items-center">
                    <Users className="h-8 w-8 text-blue-500 mr-4" />
                    <div>
                        <p className="text-gray-500">Seçim etmiş kursantlar</p>
                        <p className="text-2xl font-bold">{readyForAllocation}</p>
                    </div>
                </div>
                <div className="card p-4 flex items-center"><UserCheck className="h-8 w-8 text-green-500 mr-4" /><div><p className="text-gray-500">Yerləşdirilib</p><p className="text-2xl font-bold">{placedCount}</p></div></div>
                <div className="card p-4 flex items-center"><UserX className="h-8 w-8 text-red-500 mr-4" /><div><p className="text-gray-500">Yerləşdirilməyib</p><p className="text-2xl font-bold">{notPlacedCount}</p></div></div>
                {/* <div className="card p-4 flex items-center"><Award className="h-8 w-8 text-yellow-600 mr-4" /><div><p className="text-gray-500">Gözləyir/Yerləşdirilməyib</p><p className="text-2xl font-bold">{remainingToPlace}</p></div></div> */}
            </div>

            {/* FİLTRLƏR */}
            <div className="card p-4 mb-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center"><Filter className="h-5 w-5 mr-2" /> Filtrlər</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    <select name="status" value={filters.status} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults}>
                        <option value="">Bütün Statuslar</option>
                        <option value="PLACED">Yerləşdirilib</option>
                        <option value="NOT_PLACED">Yerləşdirilməyib</option>
                    </select>
                    <select name="troopTypeId" value={filters.troopTypeId} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults}>
                        <option value="">Bütün Qoşun Növləri</option>
                        {troopTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <select name="civilSpecialtyId" value={filters.civilSpecialtyId} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults || !filters.troopTypeId}>
                        <option value="">Bütün Orta ixtisas təhsili üzrə ixtisaslar</option>
                        {filteredCivilSpecialties.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <select name="militarySpecialtyId" value={filters.militarySpecialtyId} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults || !filters.troopTypeId}>
                        <option value="">Bütün Hərbi Uçot İxtisasları</option>
                        {filteredMilitarySpecialties.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <input type="number" name="minScore" placeholder="Min. Bal" value={filters.minScore} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults} />
                    <input type="number" name="maxScore" placeholder="Maks. Bal" value={filters.maxScore} onChange={handleFilterChange} className="input-field" disabled={!!simulationResults} />
                    <button onClick={() => loadResults()} className="btn-primary" disabled={!!simulationResults}>Filtrlə</button>
                    <button onClick={handleExport} className="btn-secondary flex items-center justify-center"><Download className="h-4 w-4 mr-2" /> Excelə İxrac</button>
                </div>
                {simulationResults && <p className="text-xs text-gray-500 mt-2">Filtrləmə yalnız yekun nəticələr üçün aktivdir. Simulyasiyanı təmizləyin.</p>}
            </div>

            {/* Plan Yeri TƏHLİLİ CƏDVƏLİ */}
            <div className="mb-6">
                <PlacementQuotaTable 
                    results={uniqueDisplayResults}
                    dependencies={dependencies}
                    troopTypes={troopTypes}
                    civilSpecialties={civilSpecialties}
                    militarySpecialties={militarySpecialties}
                    currentStage={currentStage} // YENİ: Cari mərhələni ötürürük
                />
            </div>

            {/* Kursant Nəticələri Cədvəli */}
            <div className="card overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="table-header">
                        <tr>
                            <th className="px-6 py-3 text-left">Kursant</th>
                            <th className="px-6 py-3 text-left">Bal</th>
                            <th className="px-6 py-3 text-left">Status</th>
                            <th className="px-6 py-3 text-left">Yerləşdiyi İxtisas</th>
                            <th className="px-6 py-3 text-left">Seçim №</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan="5" className="text-center py-8"><Loader2 className="animate-spin h-6 w-6 mx-auto text-mmu-yellow" /></td></tr>
                        ) : uniqueDisplayResults.length === 0 ? (
                            <tr><td colSpan="5" className="text-center py-8 text-gray-500">Nəticə tapılmadı.</td></tr>
                        ) : uniqueDisplayResults.map((r) => (
                            <tr key={r.userId} className="table-row">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className='font-medium text-mmu-dark'>{r.lastName} {r.firstName}</div>
                                    <div className='text-xs text-gray-500'>{r.finCode}</div>
                                </td>
                                <td className="px-6 py-4 font-semibold">{r.score}</td>
                                <td className="px-6 py-4">
                                    <span className={`badge ${r.status.startsWith('PLACED') ? 'badge-success' : 'badge-error'}`}>
                                        {r.status.startsWith('PLACED') || r.status.startsWith('PLACED_PARTIAL') ? 'Yerləşdirilib' : 'Yerləşdirilməyib'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm">
                                    {r.status.startsWith('PLACED') || r.status.startsWith('PLACED_PARTIAL') ? (
                                        <>
                                            <span className="font-bold text-mmu-dark">{r.troopTypeName || 'Seçilməyib'}</span>
                                            <span className="text-gray-500"> → </span>
                                            <span className="font-medium text-green-700">{r.civilSpecialtyName || 'Seçilməyib'}</span>
                                            <span className="text-gray-500"> → </span>
                                            <span className="font-medium text-blue-700">{r.militarySpecialtyName || 'Seçilməyib'}</span>
                                        </>
                                    ) : (r.reason || '-')}
                                </td>
                                <td className="px-6 py-4 text-center font-bold">{r.placedRank || '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminAllocationResults;