import React, { useState, useEffect, useMemo } from 'react';
import { confirmDialog } from '../components/confirmDialog';
import { adminAPI } from '../services/api';
import { 
  Link, 
  Plus, 
  Trash2, 
  Shield, 
  GraduationCap,
  Search,
  GripVertical
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDependencies = () => {
  const [dependencies, setDependencies] = useState([]);
  const [troopTypes, setTroopTypes] = useState([]);
  const [civilSpecialties, setCivilSpecialties] = useState([]);
  const [militarySpecialties, setMilitarySpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ troopTypeId: '', civilSpecialtyId: '', militarySpecialtyId: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [groupedDependencies, setGroupedDependencies] = useState([]);
  
  const [dragState, setDragState] = useState({
    isDragging: false,
    draggedItem: null,
    dragOverItem: null
  });

  useEffect(() => { loadData(); }, []);

useEffect(() => {
    if (!dependencies?.length) { setGroupedDependencies([]); return; }
    const grouped = {};
    dependencies.forEach(dep => {
      const tId = dep.troopType?.id || dep.troopTypeId;
      if (!grouped[tId]) {
        grouped[tId] = {
          id: tId,
          name: dep.troopType?.name || 'Qoşun Növü',
          rating: dep.troopRating,
          groups: {}
        };
      }
      const civilId = dep.civilSpecialty?.id || dep.civilSpecialtyId;
      if (!grouped[tId].groups[civilId]) {
        grouped[tId].groups[civilId] = {
          id: civilId,
          name: dep.civilSpecialty?.name || 'Mülki',
          rating: dep.civilRating,
          military: []
        };
      }
      grouped[tId].groups[civilId].military.push({
        id: dep.militarySpecialty?.id || dep.militarySpecialtyId,
        name: dep.militarySpecialty?.name || 'Hərbi',
        linkId: dep.id,
        rating: dep.militaryRating
      });
    });

    const out = Object.values(grouped)
      .sort((a, b) => a.rating - b.rating)
      .map(t => ({
        ...t,
        civilSpecialties: Object.values(t.groups)
          .sort((a, b) => a.rating - b.rating)
          .map(c => ({
            ...c,
            military: c.military.sort((a, b) => a.rating - b.rating)
          }))
      }));

    setGroupedDependencies(out);
}, [dependencies]);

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

const saveOrder = async () => {
    try {
        const ratingsPayload = groupedDependencies.map((troop) => {
            return {
                troopId: troop.id,
                rating: groupedDependencies.indexOf(troop) + 1,
                civilSpecialties: troop.civilSpecialties.map((civil) => {
                    return {
                        civilId: civil.id,
                        rating: troop.civilSpecialties.indexOf(civil) + 1,
                        militarySpecialties: civil.military.map((military) => ({
                            depId: military.linkId,
                            rating: civil.military.indexOf(military) + 1,
                        })),
                    };
                }),
            };
        });

        const res = await adminAPI.updateRatings({ ratings: ratingsPayload });

        if (res.data?.success) {
            toast.success('Sıralama uğurla yadda saxlanıldı');
            await loadData();
        } else {
            toast.error(res.data?.message || 'Sıralama yadda saxlanılarkən xəta baş verdi');
        }
    } catch (e) {
        toast.error(e.response?.data?.message || 'Sıralama yadda saxlanılarkən xəta baş verdi');
    }
};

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
  
const availableCivilSpecialties = useMemo(() => {
  // Seçilmiş qoşun növü üçün əlavə edilmiş mülki ixtisaslar
  const civilIdsForSelectedTroop = new Set(
    dependencies
      .filter(dep => String(dep.troopTypeId) === String(formData.troopTypeId))
      .map(dep => String(dep.civilSpecialtyId))
  );
const civilIdsInOtherTroops = new Set(
    dependencies
      .filter(dep => String(dep.troopTypeId) !== String(formData.troopTypeId))
      .map(dep => String(dep.civilSpecialtyId))
  );
    // 2. Bütün mülki ixtisasları filterlə, ancaq yuxarıdakı listdə olmayanları göstər.
   return civilSpecialties.filter(spec => 
    // Əgər mülki ixtisas başqa qoşun növündədirsə göstərməsin
    !civilIdsInOtherTroops.has(String(spec.id))
  );
}, [formData.troopTypeId, dependencies, civilSpecialties]);

const availableMilitarySpecialties = useMemo(() => {
  if (!formData.troopTypeId || !formData.civilSpecialtyId) return [];

  // Artıq həmin qoşun + mülki üçün əlavə edilmiş hərbi ixtisaslar
  const militaryIdsForCivilAndTroop = new Set(
    dependencies
      .filter(dep => 
        String(dep.troopTypeId) === String(formData.troopTypeId) &&
        String(dep.civilSpecialtyId) === String(formData.civilSpecialtyId)
      )
      .map(dep => String(dep.militarySpecialtyId))
  );

  // Ümumilikdə hər hansı bir mülki ixtisasa aid olan hərbi ixtisaslar (yəni artıq istifadə edilmişlər)
  const militaryIdsInAnyCivil = new Set(
    dependencies.map(dep => String(dep.militarySpecialtyId))
  );

  return militarySpecialties.filter(spec =>
    // 1) həmin qoşun+mülki üçün artıq əlavə edilməmiş olmalıdır
    !militaryIdsForCivilAndTroop.has(String(spec.id)) &&
    // 2) ümumiyyətlə başqa mülki ixtisasa bağlı olmamalıdır
    !militaryIdsInAnyCivil.has(String(spec.id))
  );
}, [formData.troopTypeId, formData.civilSpecialtyId, dependencies, militarySpecialties]);






  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { troopTypeId, civilSpecialtyId, militarySpecialtyId } = formData;
      if (!troopTypeId || !civilSpecialtyId || !militarySpecialtyId) {
        toast.error('Bütün sahələri seçin');
        return;
      }
      const payload = {
        troopTypeId: parseInt(troopTypeId, 10),
        civilSpecialtyId: parseInt(civilSpecialtyId, 10),
        militarySpecialtyId: parseInt(militarySpecialtyId, 10),
      };
      const res = await adminAPI.createDependency(payload);
      if (res.data?.success) {
        toast.success('Asılılıq uğurla əlavə edildi');
        setDependencies(prev => [...prev, res.data.data]);
        setShowModal(false);
        setFormData({ troopTypeId: '', civilSpecialtyId: '', militarySpecialtyId: '' });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Xəta baş verdi');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDialog('Bu asılılığı silmək istədiyinizə əminsinizmi?');
    if (!confirmed) return;

     try {
            console.log('Deleting:', { id, type }); 

            let apiCall;
            if (type === 'troop') {
                apiCall = adminAPI.deleteTroopType(id);
            } else if (type === 'troopType') { // troopType özünü silir
                apiCall = adminAPI.deleteTroopType(id);
            } else if (type === 'civil') {
                apiCall = adminAPI.deleteCivilSpecialty(id);
            } else if (type === 'civilSpecialty') { // civilSpecialty özünü silir
                apiCall = adminAPI.deleteCivilSpecialty(id);
            } else if (type === 'military') { // militarySpecialty özünü silir
                apiCall = adminAPI.deleteMilitarySpecialty(id);
            } else if (type === 'dependency') {
                apiCall = adminAPI.deleteDependency(id); // BURADA YALNIZ DEPENDENCY SİLİNMƏLİDİR
            } else {
                throw new Error('Invalid delete type: ' + type);
            }

            const response = await apiCall;
            if (response.data.success) {
                toast.success('Asılılıq uğurla silindi');
                setDependencies(prev => prev.filter(dep => dep.id !== id));
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xəta baş verdi');
        }
    };

  const filteredDependencies = groupedDependencies.filter(group => {
    const search = searchTerm.toLowerCase();
    const troopName = group.name.toLowerCase();
    const matches = group.civilSpecialties.some(cs => 
      cs.name.toLowerCase().includes(search) || 
      cs.military.some(ms => ms.name.toLowerCase().includes(search))
    );
    return troopName.includes(search) || matches;
  });

  const getDragStyling = (type, indices) => {
    const { isDragging, draggedItem, dragOverItem } = dragState;
    
    let classes = 'transition-all duration-200 ';
    
    if (isDragging && draggedItem?.type === type) {
      const draggedIndices = draggedItem.indices;
      const isThisItemDragged = JSON.stringify(draggedIndices) === JSON.stringify(indices);
      if (isThisItemDragged) {
        classes += 'opacity-50 transform scale-95 ';
      }
    }
    
    if (isDragging && dragOverItem?.type === type) {
      const overIndices = dragOverItem.indices;
      const isThisItemHovered = JSON.stringify(overIndices) === JSON.stringify(indices);
      if (isThisItemHovered && draggedItem?.type === type) {
        classes += 'ring-2 ring-mmu-yellow bg-mmu-light ';
      }
    }
    
    return classes;
  };

  if (loading) {
    return (
      <div className="admin-container">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-mmu-yellow"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-mmu-dark mb-2">
            İxtisas Asılılıqları
          </h1>
          <p className="text-gray-600">Qoşun növləri,Orta ixtisas təhsili üzrə ixtisaslar və hərbi uçot ixtisasları arasındakı əlaqələri idarə edin</p>
        </div>
        <div className="flex items-center gap-2 mt-4 sm:mt-0">
          <button
            onClick={saveOrder}
            className="btn-outline"
            title="Sıralamanı yadda saxla"
          >
            Sıralamanı Saxla
          </button>
          <button
            onClick={() => {
              setFormData({ troopTypeId: '', civilSpecialtyId: '', militarySpecialtyId: '' });
              setShowModal(true);
            }}
            className="btn-primary flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Yeni Asılılıq
          </button>
        </div>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Qoşun növü və ya ixtisas axtar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="space-y-6">
        {filteredDependencies.length > 0 ? (
          filteredDependencies.map((troop, tIdx) => (
            <div
              key={troop.id}
              className={`card p-6 border-2 border-transparent cursor-move ${getDragStyling('troop', { tIdx })}`}
              draggable
              onDragStart={(e) => handleDragStart(e, 'troop', { tIdx })}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => handleDragOver(e, 'troop', { tIdx })}
              onDrop={(e) => handleDrop(e, 'troop', { tIdx })}
            >
              <div className="flex items-center mb-4">
                <GripVertical className="h-5 w-5 text-gray-400 mr-2" />
                <Shield className="h-6 w-6 text-mmu-dark mr-3" />
                <h3 className="text-lg font-semibold text-mmu-dark">{troop.name}</h3>
                <span className="ml-2 text-sm text-gray-500">({troop.civilSpecialties.length} Orta ixtisas təhsili üzrə ixtisaslar )</span>
              </div>
              
              <div className="space-y-4">
                {troop.civilSpecialties.map((civil, cIdx) => (
                  <div
                    key={civil.id}
                    className={`pl-4 border-l-4 border-gray-200 cursor-move ${getDragStyling('civil', { tIdx, cIdx })}`}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      handleDragStart(e, 'civil', { tIdx, cIdx });
                    }}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => {
                      e.stopPropagation();
                      handleDragOver(e, 'civil', { tIdx, cIdx });
                    }}
                    onDrop={(e) => {
                      e.stopPropagation();
                      handleDrop(e, 'civil', { tIdx, cIdx });
                    }}
                  >
                    <div className="flex items-center mb-3 p-2 rounded">
                      <GripVertical className="h-4 w-4 text-gray-400 mr-2" />
                      <GraduationCap className="h-5 w-5 text-mmu-dark mr-2" />
                      <span className="font-medium text-mmu-dark">{civil.name}</span>
                      <span className="ml-2 text-sm text-gray-500">({civil.military.length} hərbi ixtisas)</span>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 pl-6"
                         onDragOver={(e) => e.preventDefault()}>
                      {civil.military.map((m, mIdx) => (
                        <div
                          key={m.linkId}
                          className={`badge badge-success flex items-center pr-1 group cursor-move ${getDragStyling('military', { tIdx, cIdx, mIdx })}`}
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            handleDragStart(e, 'military', { tIdx, cIdx, mIdx });
                          }}
                          onDragEnd={handleDragEnd}
                          onDragOver={(e) => {
                            e.stopPropagation();
                            handleDragOver(e, 'military', { tIdx, cIdx, mIdx });
                          }}
                          onDrop={(e) => {
                            e.stopPropagation();
                            handleDrop(e, 'military', { tIdx, cIdx, mIdx });
                          }}
                        >
                          <GripVertical className="h-3 w-3 text-green-600 mr-1" />
                          {m.name}
                          <button
                            onClick={() => handleDelete(m.linkId)}
                            className="ml-2 opacity-50 group-hover:opacity-100 transition-opacity"
                            title="Asılılığı sil"
                          >
                            <Trash2 className="h-3 w-3 text-red-700" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <Link className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Asılılıq tapılmadı
            </h3>
            <p className="text-gray-500">Yuxarıdakı düyməni istifadə edərək yeni asılılıq əlavə edin</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-mmu-dark mb-4">Yeni Asılılıq Əlavə Et</h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-mmu-dark mb-2">Qoşun Növü</label>
                  <select
                    value={formData.troopTypeId}
                    onChange={(e) => setFormData({ troopTypeId: e.target.value, civilSpecialtyId: '', militarySpecialtyId: '' })}
                    className="input-field" required
                  >
                    <option value="">Seçin...</option>
                    {troopTypes.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-mmu-dark mb-2">Mülki İxtisas</label>
                  <select
                    value={formData.civilSpecialtyId}
                    onChange={(e) => setFormData({ ...formData, civilSpecialtyId: e.target.value, militarySpecialtyId: '' })}
                    className="input-field" required disabled={!formData.troopTypeId}
                  >
                    <option value="">Seçin...</option>
                    {availableCivilSpecialties.map(cs => (
                      <option key={cs.id} value={cs.id}>{cs.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-mmu-dark mb-2">Hərbi İxtisas</label>
                  <select
                    value={formData.militarySpecialtyId}
                    onChange={(e) => setFormData({ ...formData, militarySpecialtyId: e.target.value })}
                    className="input-field" required disabled={!formData.civilSpecialtyId}
                  >
                    <option value="">Seçin...</option>
                    {availableMilitarySpecialties.map(ms => (
                      <option key={ms.id} value={ms.id}>{ms.name}</option>
                    ))}
                  </select>
                  {availableMilitarySpecialties.length === 0 && formData.civilSpecialtyId && (
                      <p className="text-xs text-gray-500 mt-1">Bu cütlük üçün bütün mümkün hərbi ixtisaslar artıq əlavə edilib.</p>
                  )}
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button type="button" onClick={() => setShowModal(false)} className="btn-outline">
                    Ləğv Et
                  </button>
                  <button type="submit" className="btn-primary" disabled={!formData.militarySpecialtyId}>
                    Əlavə Et
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDependencies;