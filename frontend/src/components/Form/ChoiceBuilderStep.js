// src/components/Form/ChoiceBuilderStep.js

import React, { useEffect, useMemo, useState } from 'react';
import { User, ArrowRight, Shield, GraduationCap, GripVertical, AlertTriangle, ListOrdered, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { formAPI, getDependenciesForForm } from '../../services/api';

// Score formatlama köməkçi funksiyası
const formatScore = (score) => {
    if (score === null || score === undefined || score === '') return '';
    const num = typeof score === 'number' ? score : parseFloat(score);
    if (isNaN(num)) return '';
    return num.toFixed(2);
};

const SPECIALTY_COLORS = [
  { bg: 'bg-blue-500', text: 'text-blue-500', lightBg: 'bg-blue-50', name: 'blue' },
  { bg: 'bg-green-500', text: 'text-green-500', lightBg: 'bg-green-50', name: 'green' },
  { bg: 'bg-purple-500', text: 'text-purple-500', lightBg: 'bg-purple-50', name: 'purple' },
  { bg: 'bg-red-500', text: 'text-red-500', lightBg: 'bg-red-50', name: 'red' },
  { bg: 'bg-yellow-500', text: 'text-yellow-500', lightBg: 'bg-yellow-50', name: 'yellow' },
  { bg: 'bg-indigo-500', text: 'text-indigo-500', lightBg: 'bg-indigo-50', name: 'indigo' },
  { bg: 'bg-pink-500', text: 'text-pink-500', lightBg: 'bg-pink-50', name: 'pink' },
  { bg: 'bg-teal-500', text: 'text-teal-500', lightBg: 'bg-teal-50', name: 'teal' },
  { bg: 'bg-orange-500', text: 'text-orange-500', lightBg: 'bg-orange-50', name: 'orange' },
  { bg: 'bg-cyan-500', text: 'text-cyan-500', lightBg: 'bg-cyan-50', name: 'cyan' }
];

const getSpecialtyColor = (id) => {
  const existingColorIndex = Math.abs(id) % SPECIALTY_COLORS.length;
  return SPECIALTY_COLORS[existingColorIndex];
};

const ChoiceBuilderStep = ({ onSubmit, userData }) => {
  const [loading, setLoading] = useState(true);
  const [allDependencies, setAllDependencies] = useState([]);
  const [groupedDependencies, setGroupedDependencies] = useState([]);
  const [troopTypes, setTroopTypes] = useState([]);

  const [dragState, setDragState] = useState({
    isDragging: false,
    draggedItem: null,
    dragOverItem: null
  });

  const isTroopTypeLocked = !!userData.troopTypeId;

  // --- MƏLUMAT YÜKLƏNMƏSİ VƏ İLK QURUPLAŞDIRMA ---
  useEffect(() => {
    (async () => {
      try {
        const [depsRes, ttRes, userStatusRes] = await Promise.all([
          getDependenciesForForm(),
          formAPI.getTroopTypes(),
          formAPI.checkUserStatus({ userId: userData.id }),
        ]);

        const allDeps = depsRes?.data?.data || [];
        const allTroops = ttRes?.data?.data || [];
        const prefs = userStatusRes?.data?.data?.user?.preferences || [];

        setAllDependencies(allDeps);
        setTroopTypes(allTroops);

        // İstifadəçinin kilidli Qoşun Növü varsa, yalnız onu filter edirik
        const filteredDeps = isTroopTypeLocked
          ? allDeps.filter(d => String(d.troopTypeId) === String(userData.troopTypeId))
          : allDeps;

        let initialGroups = {};

        // 1. Əvvəlcə bütün aktiv qoşun növlərini əlavə et (hətta asılılıq olmasa belə)
        const relevantTroops = isTroopTypeLocked 
          ? allTroops.filter(t => String(t.id) === String(userData.troopTypeId))
          : allTroops;
        
        relevantTroops.forEach(troop => {
          initialGroups[troop.id] = {
            id: troop.id,
            name: troop.name,
            civilSpecialties: {}
          };
        });

        // 2. İndi asılılıqları əlavə et
        filteredDeps.forEach(dep => {
          const tId = dep.troopTypeId;
          // Əgər bu qoşun növü artıq yoxdursa (aktiv deyilsə), atla
          if (!initialGroups[tId]) return;
          
          const civilId = dep.civilSpecialtyId;
          if (!initialGroups[tId].civilSpecialties[civilId]) {
            initialGroups[tId].civilSpecialties[civilId] = {
              id: civilId,
              name: dep.civilSpecialtyName || 'Mülki',
              military: []
            };
          }
          initialGroups[tId].civilSpecialties[civilId].military.push({
            id: dep.militarySpecialtyId,
            name: dep.militarySpecialtyName || 'Hərbi',
            depId: dep.id
          });
        });

        // 3. İlk sıralamanı qururuq
        let grouped = Object.values(initialGroups);
        grouped.forEach(troop => {
          troop.civilSpecialties = Object.values(troop.civilSpecialties);
        });

        // 4. Əgər istifadəçinin əvvəlcədən seçimləri varsa, yeni sıralamada onları tətbiq et
        if (prefs.length > 0) {
          grouped = applyUserPreferencesToGroupedData(grouped, prefs, allTroops);
        }

        setGroupedDependencies(grouped);
      } catch (e) {
        console.error("Məlumat yüklənmə xətası:", e);
        toast.error('Məlumatlar yüklənərkən xəta baş verdi');
      } finally {
        setLoading(false);
      }
    })();
  }, [userData.id, userData.troopTypeId, isTroopTypeLocked]);

  const applyUserPreferencesToGroupedData = (initialData, preferences, allTroops) => {
    const preferencesByTroop = {};
    preferences.forEach(p => {
      const tId = p.troopTypeId;
      const cId = p.civilSpecialtyId;

      if (!preferencesByTroop[tId]) {
        preferencesByTroop[tId] = {
          id: tId,
          name: allTroops.find(t => t.id === tId)?.name || p.troopTypeName || 'Bilinmir',
          civilSpecialties: {}
        };
      }

      if (!preferencesByTroop[tId].civilSpecialties[cId]) {
        preferencesByTroop[tId].civilSpecialties[cId] = {
          id: cId,
          name: p.civilSpecialtyName || 'Mülki',
          military: [],
          minRank: p.preferenceRank
        };
      }

      preferencesByTroop[tId].civilSpecialties[cId].military.push({
        id: p.militarySpecialtyId,
        name: p.militarySpecialtyName || 'Hərbi',
        depId: p.id,
        rank: p.preferenceRank
      });

      preferencesByTroop[tId].civilSpecialties[cId].minRank =
        Math.min(preferencesByTroop[tId].civilSpecialties[cId].minRank, p.preferenceRank);
    });

    Object.values(preferencesByTroop).forEach(troop => {
      troop.civilSpecialties = Object.values(troop.civilSpecialties)
        .sort((a, b) => a.minRank - b.minRank);

      troop.civilSpecialties.forEach(civil => {
        civil.military.sort((a, b) => a.rank - b.rank);
      });
    });

    const sortedTroops = Object.values(preferencesByTroop).sort((a, b) =>
      a.civilSpecialties[0]?.minRank - b.civilSpecialties[0]?.minRank
    );

    const finalGroupedData = sortedTroops.map(troop => ({
      id: troop.id,
      name: troop.name,
      civilSpecialties: troop.civilSpecialties.map(civil => ({
        id: civil.id,
        name: civil.name,
        military: civil.military.map(mil => ({
          id: mil.id,
          name: mil.name,
          depId: mil.depId
        }))
      }))
    }));

    return finalGroupedData;
  };

  const lockedTroopName = useMemo(() => {
    return troopTypes.find(t => String(t.id) === String(userData.troopTypeId))?.name || 'Təyin Olunmuş Qoşun Növü';
  }, [troopTypes, userData.troopTypeId]);

  const troopColorMap = useMemo(() => {
    const colorMap = {};
    troopTypes.forEach(t => {
      colorMap[t.id] = getSpecialtyColor(t.id);
    });
    return colorMap;
  }, [troopTypes]);

  const isAllChoicesCompleted = useMemo(() => {
    if (groupedDependencies.length === 0) return false;

    const allDepsMap = {};
    allDependencies.forEach(dep => {
      const tId = dep.troopTypeId;
      const cId = dep.civilSpecialtyId;
      if (!allDepsMap[tId]) allDepsMap[tId] = new Set();
      allDepsMap[tId].add(cId);
    });

    if (isTroopTypeLocked) {
      if (groupedDependencies.length !== 1) return false;
    } else {
      const requiredTroopIds = new Set(allDependencies.map(d => d.troopTypeId));
      const chosenTroopIds = new Set(groupedDependencies.map(t => t.id));
      if (requiredTroopIds.size !== chosenTroopIds.size) return false;
    }

    for (const troop of groupedDependencies) {
      const requiredCivilCount = allDepsMap[troop.id]?.size || 0;
      const chosenCivilCount = troop.civilSpecialties.length;

      if (chosenCivilCount !== requiredCivilCount) return false;

      for (const civil of troop.civilSpecialties) {
        if (civil.military.length === 0) return false;
      }
    }

    return true;
  }, [groupedDependencies, isTroopTypeLocked, allDependencies]);

  const reorderArray = (arr, from, to) => {
    const next = arr.slice();
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
  };

  const handleDragStart = (e, type, indices) => {
    setDragState({
      isDragging: true,
      draggedItem: { type, indices },
      dragOverItem: null
    });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDragState({
      isDragging: false,
      draggedItem: null,
      dragOverItem: null
    });
  };

  const handleDragOver = (e, type, indices) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragState(prev => ({
      ...prev,
      dragOverItem: { type, indices }
    }));
  };

  const handleDrop = (e, type, indices) => {
    e.preventDefault();
    const { draggedItem } = dragState;

    if (!draggedItem || draggedItem.type !== type) return;

    if (type === 'troop') {
      const fromIdx = draggedItem.indices.tIdx;
      const toIdx = indices.tIdx;
      if (fromIdx !== toIdx) {
        setGroupedDependencies(prev => reorderArray(prev, fromIdx, toIdx));
      }
    } else if (type === 'civil') {
      const { tIdx: fromTIdx, cIdx: fromCIdx } = draggedItem.indices;
      const { tIdx: toTIdx, cIdx: toCIdx } = indices;
      if (fromTIdx === toTIdx && fromCIdx !== toCIdx) {
        setGroupedDependencies(prev => {
          const next = prev.slice();
          const civs = next[fromTIdx].civilSpecialties.slice();
          const newCivs = reorderArray(civs, fromCIdx, toCIdx);
          next[fromTIdx] = { ...next[fromTIdx], civilSpecialties: newCivs };
          return next;
        });
      }
    } else if (type === 'military') {
      const { tIdx: fromTIdx, cIdx: fromCIdx, mIdx: fromMIdx } = draggedItem.indices;
      const { tIdx: toTIdx, cIdx: toCIdx, mIdx: toMIdx } = indices;
      if (fromTIdx === toTIdx && fromCIdx === toCIdx && fromMIdx !== toMIdx) {
        setGroupedDependencies(prev => {
          const next = prev.slice();
          const civilGroup = next[fromTIdx].civilSpecialties[fromCIdx];
          const mil = civilGroup.military.slice();
          const newMil = reorderArray(mil, fromMIdx, toMIdx);
          const newCivil = { ...civilGroup, military: newMil };
          const civs = next[fromTIdx].civilSpecialties.slice();
          civs[fromCIdx] = newCivil;
          next[fromTIdx] = { ...next[fromTIdx], civilSpecialties: civs };
          return next;
        });
      }
    }

    setDragState({
      isDragging: false,
      draggedItem: null,
      dragOverItem: null
    });
  };

  const getDragStyling = (type, indices) => {
    const { isDragging, draggedItem, dragOverItem } = dragState;

    let classes = 'transition-all duration-200 ';

    if (isDragging && draggedItem?.type === type) {
      const draggedIndices = draggedItem.indices;
      const isThisItemDragged = JSON.stringify(draggedIndices) === JSON.stringify(indices);
      if (isThisItemDragged) {
        classes += 'opacity-50 transform scale-95 shadow-lg ';
      }
    }

    if (isDragging && dragOverItem?.type === type) {
      const overIndices = dragOverItem.indices;
      const isThisItemHovered = JSON.stringify(overIndices) === JSON.stringify(indices);
      if (isThisItemHovered && draggedItem?.type === type) {
        classes += 'ring-2 ring-mmu-yellow bg-yellow-100 ';
      }
    }

    return classes;
  };

  const handleSubmit = () => {
    if (groupedDependencies.length === 0) {
      toast.error('Sıralama üçün heç bir ixtisas tapılmadı.');
      return;
    }
    if (!isAllChoicesCompleted) {
      toast.error('Zəhmət olmasa, bütün mövcud Qoşun Növlərini və onların daxilindəki BÜTÜN Orta ixtisas təhsili üzrə ixtisasları sıraladığınızdan əmin olun. (Bütün ixtisaslar interfeysdə görünməlidir.)');
      return;
    }

    const preferences = [];
    let globalRank = 1;

    groupedDependencies.forEach((troopGroup) => {
      troopGroup.civilSpecialties.forEach((civilChoice) => {
        civilChoice.military.forEach((militarySpecialty) => {
          preferences.push({
            troopTypeId: troopGroup.id,
            civilSpecialtyId: civilChoice.id,
            militarySpecialtyId: militarySpecialty.id,
            rank: globalRank,
          });
          globalRank++;
        });
      });
    });

    const payload = {
      userId: userData.id,
      preferences: preferences,
    };

    onSubmit(payload);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-mmu-dark"></div>
        <p className="ml-3 text-mmu-dark">İxtisas asılılıqları yüklənir...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">

      {/* Kursant Məlumatı Bloku */}
      <div className="bg-mmu-dark text-white p-4 rounded-lg border-l-4 border-mmu-yellow">
        <div className="flex items-center">
          <User className="w-6 h-6 mr-3" />
          <div>
            <p className="font-bold text-lg">
            {userData.firstName}  {userData.lastName}  {userData.fatherName} <br />Fin: {userData.finCode}
              <br /> Abituriyentin iş nömrəsi: {userData.pagonNo}
              <br /> İmtahan Nəticəsi: {formatScore(userData.score) || '0.00'}
            </p>
          </div>
        </div>
      </div>

      {/* Təlimat və Kilid Məlumatı */}
      {isTroopTypeLocked ? (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-lg text-sm font-medium">
          <Shield className="h-4 w-4 inline mr-2" />
          Sizə {lockedTroopName} qoşun növləri təyin edilib. Zəhmət olmasa, mövcud BÜTÜN ixtisasları prioritet sıranıza görə sürüşdürməklə tənzimləyin.
        </div>
      ) : (
        <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg text-m font-medium">
          <AlertTriangle className="h-4 w-4 inline mr-2" />
          DİQQƏT: Qeydiyyatı tamamlamaq üçün ekranda görünən bütün Qoşun Növləri, Orta ixtisas təhsili üzrə ixtisasları və Hərbi uçot ixtisaslarını seçim istəyinizə uyğun sürüşdürərək sıralamalısınız.
        </div>
      )}

      {/* --- ƏSAS SEÇİM CƏDVƏLİ --- */}
      <div className="card p-4 overflow-x-auto">
        <h3 className="font-bold text-mmu-dark border-b pb-2 mb-4 flex items-center">
          <ListOrdered className="h-5 w-5 mr-2" />
         Qoşun növü və ixtisas seçimləri
        </h3>

        <table className="min-w-full divide-y divide-gray-200 text-sm border border-gray-900">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-3 py-3 border-b border-gray-900 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-[5%]">Qoşun növlərinin seçim sırası</th>
              <th className="px-3 py-3  border-b border-gray-900 text-center text-xl font-bold text-gray-700 uppercase tracking-wider w-[15%] border-l border-gray-200">QOŞUN NÖVLƏRİ</th>
              <th className="px-3 py-3  border-b border-r border-gray-900 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-[3%] border-l border-gray-200">Orta ixtisas təhsili üzrə ixtisasların seçim sırası</th>
              <th className="px-3 py-3   border-b border-gray-900text-center text-xl font-bold text-gray-700 uppercase tracking-wider w-[20%] border-l border-gray-200">Orta ixtisas təhsili üzrə ixtisaslar</th>
              <th className="px-3 py-3   border-b border-gray-900 text-center text-xs font-bold text-gray-700 uppercase tracking-wider w-[5%] border-l border-gray-200">Hərbi uçot ixtisasların seçim sırası</th>
              <th className="px-3 py-3  border-b border-gray-900 text-center text-xl font-bold text-gray-700 uppercase tracking-wider w-[30%] border-l border-gray-200">Hərbi uçot ixtisasları</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100 text-xs">
            {groupedDependencies.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-12 text-gray-500">Hazırda əlaqəli ixtisaslar mövcud deyil.</td></tr>
            ) : (
              groupedDependencies.map((troop, tIdx) => {
                const troopRowSpan = troop.civilSpecialties.reduce((sum, civil) => sum + civil.military.length, 0);
                let troopRowCounter = 0;
                
                // Qoşun Növü Sıralaması - sondakı nöqtə çıxarıldı
                const troopRank = tIdx + 1;
                const fullTroopRank = `${troopRank}`;

                return troop.civilSpecialties.map((civil, cIdx) => {
                  const civilRowSpan = civil.military.length;
                  let civilRowCounter = 0;
                  
                  const civilRank = cIdx + 1;
                  const fullCivilRank = `${troopRank}.${civilRank}`;

                  return civil.military.map((military, mIdx) => {
                    const isFirstRowOfTroop = troopRowCounter === 0;
                    const isFirstRowOfCivil = civilRowCounter === 0;
                    
                    troopRowCounter++;
                    civilRowCounter++;

                    // Hərbi İxtisas Sıralaması - sondakı nöqtə çıxarıldı
                    const militaryRank = mIdx + 1;
                    const fullMilitaryRank = `${troopRank}.${civilRank}.${militaryRank}`;
                    
                    const colorClasses = troopColorMap[troop.id] || { lightBg: 'bg-gray-50', text: 'text-gray-900' };

                    return (
                      <tr
                        key={`${troop.id}-${civil.id}-${military.depId}`}
                        className={`${isFirstRowOfTroop ? ' border-t-2 border-mmu-dark' : ''} ${colorClasses.lightBg} transition-colors duration-200`}
                      >
                        {/* QOŞUN SIRA - YALNIZ SÜRÜKLƏNMƏ ƏLAQƏLƏRİ BURADA */}
                        {isFirstRowOfTroop && (
                          <td
                            rowSpan={troopRowSpan}
                            className={`px-3 py-2 text-center align-top font-bold border-r border-b-2 border-gray-900 cursor-move 
                                      ${getDragStyling('troop', { tIdx })}`}
                            draggable
                            onDragStart={(e) => { handleDragStart(e, 'troop', { tIdx }); }} 
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); handleDragOver(e, 'troop', { tIdx }); }}
                            onDrop={(e) => { e.preventDefault(); handleDrop(e, 'troop', { tIdx }); }}
                          >
                            <div className="flex flex-col items-center justify-center h-full">
                              <span style={{ "border": "2px solid black", "padding": "1px 16px", "borderRadius": "10px" }}
                               className="text-lg text-mmu-dark">{fullTroopRank}</span> 
                            </div>
                          </td>
                        )}
                        
                        {/* QOŞUN NÖVÜ - SÜRÜKLƏNMƏ ƏLAQƏLƏRİ BURADA */}
                        {isFirstRowOfTroop && (
                          <td
                            rowSpan={troopRowSpan}
                            className={`px-3 py-2 text-left align-top font-semibold border-r border-b-2 border-gray-900 cursor-move 
                                      ${getDragStyling('troop', { tIdx })}`}
                            draggable
                            onDragStart={(e) => { handleDragStart(e, 'troop', { tIdx }); }} 
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); handleDragOver(e, 'troop', { tIdx }); }}
                            onDrop={(e) => { e.preventDefault(); handleDrop(e, 'troop', { tIdx }); }}
                          >
                            <div className="flex items-center text-xl">
                              <Shield className={`h-4 w-4 mr-2 ${colorClasses.text}`} /> 
                              {troop.name}
                            </div>
                          </td>
                        )}
                        
                        {isFirstRowOfCivil && (
                          <td
                            rowSpan={civilRowSpan}
                            className={`px-3 py-2  text-center align-top font-bold border-r border-b-2  border-gray-900 cursor-move 
                                      ${getDragStyling('civil', { tIdx, cIdx })}`}
                            draggable
                            onDragStart={(e) => { e.stopPropagation(); handleDragStart(e, 'civil', { tIdx, cIdx }); }}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); handleDragOver(e, 'civil', { tIdx, cIdx }); }}
                            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, 'civil', { tIdx, cIdx }); }}
                          >
                            <div className="flex flex-col items-center justify-center h-full">
                              <span style={{ "border": "2px solid black", "padding": "5px 8px", "borderRadius": "10px"  }}
                              className="text-md text-mmu-dark">{fullCivilRank}</span>
                            </div>
                          </td>
                        )}

                        {/* MÜLKİ İXTİSAS - SÜRÜKLƏNMƏ ƏLAQƏLƏRİ BURADA */}
                        {isFirstRowOfCivil && (
                          <td
                            rowSpan={civilRowSpan}
                            className={`px-3 py-2 text-left align-top font-medium border-r border-b-2 border-gray-900 cursor-move 
                                      ${getDragStyling('civil', { tIdx, cIdx })}`}
                            draggable
                            onDragStart={(e) => { e.stopPropagation(); handleDragStart(e, 'civil', { tIdx, cIdx }); }}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); handleDragOver(e, 'civil', { tIdx, cIdx }); }}
                            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, 'civil', { tIdx, cIdx }); }}
                          >
                            <div className="flex items-center    text-lg">
                              <GraduationCap className={`h-4 w-4 mr-2 ${colorClasses.text}`} /> 
                              {civil.name}
                            </div>
                          </td>
                        )}
                        
                        {/* HƏRBİ SIRA - SÜRÜKLƏNMƏ ƏLAQƏLƏRİ BURADA */}
                        <td className={`px-3 py-2 text-center font-bold border-r border-b-2 border-gray-900 cursor-move ${getDragStyling('military', { tIdx, cIdx, mIdx })}`}
                            draggable
                            onDragStart={(e) => { handleDragStart(e, 'military', { tIdx, cIdx, mIdx }); }}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); handleDragOver(e, 'military', { tIdx, cIdx, mIdx }); }}
                            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, 'military', { tIdx, cIdx, mIdx }); }}
                        >
                          <div className="flex flex-col items-center justify-center h-full">
                            <span style={{ "border": "2px solid black", "padding": "2px 4px", "borderRadius": "10px" }}
                             className="text-sm text-mmu-dark">{fullMilitaryRank}</span>
                          </div>
                        </td>

                        {/* HƏRBİ İXTİSAS - SÜRÜKLƏNMƏ ƏLAQƏLƏRİ BURADA */}
                        <td className={`px-3 py-2 text-left border-r border-b-2 border-gray-900 font-medium cursor-move ${getDragStyling('military', { tIdx, cIdx, mIdx })}`}
                            draggable
                            onDragStart={(e) => { handleDragStart(e, 'military', { tIdx, cIdx, mIdx }); }}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); handleDragOver(e, 'military', { tIdx, cIdx, mIdx }); }}
                            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, 'military', { tIdx, cIdx, mIdx }); }}
                        >
                          <div className="flex items-center  text-sm">
                            <Shield className="h-4 w-4 mr-2 text-mmu-yellow" />
                            {military.name}
                          </div>
                        </td>
                      </tr>
                    );
                  });
                });
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end pt-4 border-t">
        <button
          type="button"
          className="btn-primary flex items-center"
          onClick={handleSubmit}
          disabled={!isAllChoicesCompleted}
        >
          {isAllChoicesCompleted ? 'Təsdiqlə və Bitir' : 'Bütün ixtisasları sıralayın'}
          <ArrowRight className="h-4 w-4 ml-2" />
        </button>
      </div>
    </div>
  );
};

export default ChoiceBuilderStep;