// src/pages/AdminUnifiedSpecialties.js
import React, { useState, useEffect, useMemo } from 'react';
import { confirmDialog } from '../components/confirmDialog';
import { toast } from 'react-hot-toast';
import {
    Shield,
    GraduationCap,
    Tag,
    Plus,
    Save,
    Trash2,
    Edit,
    Link,
    Search,
    X,
    ArrowUpDown,
    GripVertical,
    BookOpen,
    AlertTriangle,
    Target,
    MoreVertical
} from 'lucide-react';
import { adminAPI } from '../services/api';

// 10 rəng sistemi
const SPECIALTY_COLORS = [
    { bg: 'bg-blue-500', text: 'text-blue-500', lightBg: 'bg-blue-50', border: 'border-blue-500', name: 'blue' },
    { bg: 'bg-green-500', text: 'text-green-500', lightBg: 'bg-green-50', border: 'border-green-500', name: 'green' },
    { bg: 'bg-purple-500', text: 'text-purple-500', lightBg: 'bg-purple-50', border: 'border-purple-500', name: 'purple' },
    { bg: 'bg-red-500', text: 'text-red-500', lightBg: 'bg-red-50', border: 'border-red-500', name: 'red' },
    { bg: 'bg-yellow-500', text: 'text-yellow-500', lightBg: 'bg-yellow-50', border: 'border-yellow-500', name: 'yellow' },
    { bg: 'bg-indigo-500', text: 'text-indigo-500', lightBg: 'bg-indigo-50', border: 'border-indigo-500', name: 'indigo' },
    { bg: 'bg-pink-500', text: 'text-pink-500', lightBg: 'bg-pink-50', border: 'border-pink-500', name: 'pink' },
    { bg: 'bg-teal-500', text: 'text-teal-500', lightBg: 'bg-teal-50', border: 'border-teal-500', name: 'teal' },
    { bg: 'bg-orange-500', text: 'text-orange-500', lightBg: 'bg-orange-50', border: 'border-orange-500', name: 'orange' },
    { bg: 'bg-cyan-500', text: 'text-cyan-500', lightBg: 'bg-cyan-50', border: 'border-cyan-500', name: 'cyan' }
];

// Rəng seçimi funksiyası - random lakin təkrarlanmayan
const getSpecialtyColor = (id, usedColors = new Set()) => {
    // Əvvəlcə rəng tələb olunubsa, onda mövcud rəng təyin et
    const existingColorIndex = Math.abs(id) % SPECIALTY_COLORS.length;
    const color = SPECIALTY_COLORS[existingColorIndex];

    // Əgər bu rəng artıq istifadə olunubsa, başqa rəng tap
    if (usedColors.has(color.name)) {
        // Həll: istifadə olunmamış rəng tap
        for (let i = 0; i < SPECIALTY_COLORS.length; i++) {
            const nextColor = SPECIALTY_COLORS[i];
            if (!usedColors.has(nextColor.name)) {
                return nextColor;
            }
        }
    }
    return color;
};

// Modal komponenti - Bütün ixtisasları göstərmək üçün - YENİLƏNİB
const AllSpecialtiesModal = ({ isOpen, onClose, title, data, type, icon: Icon, onEdit, onDelete }) => { // onEdit və onDelete əlavə edildi
    if (!isOpen) return null;

    // Type-ə görə rəng təyinatı - DÜZƏLDİLDİ
    const colorClass = type === 'troop' ? 'bg-blue-100 text-blue-600' :
                       type === 'civil' ? 'bg-green-100 text-green-600' :
                       'bg-yellow-100 text-mmu-yellow';
    
    // Yalnız text hissəsini götürmək üçün
    const textOnlyColor = colorClass.split(' ')[1];

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
                <div className="p-6 border-b border-gray-900 sticky top-0 bg-white z-10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center">
                            <div className={`p-2 rounded-lg mr-3 ${colorClass}`}>
                                <Icon className="h-6 w-6" />
                            </div>
                            <h3 className="text-xl font-semibold text-mmu-dark">{title}</h3>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                            <X className="h-5 w-5 text-gray-500" />
                        </button>
                    </div>
                </div>

                <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 160px)' }}> {/* Max height dinamik hesablanır */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {data?.map((item) => (
                            <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow flex flex-col justify-between">
                                <div className="flex-1">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex items-center">
                                            <Icon className={`h-4 w-4 mr-2 ${textOnlyColor}`} /> 
                                            <span className="font-medium text-sm text-mmu-dark">{item.name}</span>
                                        </div>
                                        <div className="text-right text-xs">
                                            <div className="font-bold text-blue-600">{item.quota || 0}</div>
                                            <div className="text-gray-500">Plan Yeri</div>
                                        </div>
                                    </div>
                                    <div className={`mt-2 inline-flex px-2 py-1 text-xs font-medium rounded-full ${item.isActive
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-red-100 text-red-800'
                                        }`}>
                                        {item.isActive ? 'Aktiv' : 'Deaktiv'}
                                    </div>
                                </div>
                                
                                {/* YENİ: Əməliyyat düymələri */}
                                <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end space-x-2">
                                    <button 
                                        onClick={() => onEdit(item, type === 'troop' ? 'troop' : type === 'civil' ? 'civil' : 'military')}
                                        className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                                        title="Redaktə et"
                                    >
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button 
                                        onClick={() => onDelete(item.id, type === 'troop' ? 'troopType' : type === 'civil' ? 'civilSpecialty' : 'military')}
                                        className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                                        title="Sil"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {(!data || data.length === 0) && (
                        <div className="text-center py-12">
                            <Icon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                            <p className="text-gray-500">Məlumat tapılmadı</p>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0 z-10">
                    <div className="flex justify-between items-center text-sm text-gray-600">
                        <span>Cəmi: {data?.length || 0} element</span>
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-mmu-dark text-white rounded-lg hover:bg-gray-700 transition-colors"
                        >
                            Bağla
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Təkmilləşdirilmiş Modal komponenti
const SpecialtyEditModal = ({ isOpen, onClose, item, type, onSubmit }) => {
    const [formData, setFormData] = useState({ name: '', isActive: true, quota: 0 });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (item) {
            setFormData({
                name: item.name,
                isActive: item.isActive ?? true,
                quota: item.quota ?? 0
            });
        }
    }, [item]);

    if (!isOpen) return null;

    const handleLocalSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSubmit(item?.id, {
                name: formData.name,
                isActive: formData.isActive,
                quota: Number(formData.quota) || 0
            }, type);
        } finally {
            setLoading(false);
        }
    };

    const typeName = type === 'troop' ? 'Qoşun Növü' : type === 'civil' ? 'Orta İxtisas Təhsili Üzrə İxtisas' : 'Hərbi Uçot İxtisası';
    const title = item ? `${item.name} (${typeName}) Yenilə` : `Yeni ${typeName} Əlavə Et`;
    const icon = type === 'troop' ? Shield : type === 'civil' ? GraduationCap : Tag;
    const IconComponent = icon;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md transform transition-all">
                <div className="p-6">
                    <div className="flex items-center mb-6">
                        <div className={`p-2 rounded-lg mr-3 ${type === 'troop' ? 'bg-blue-100 text-blue-600' :
                            type === 'civil' ? 'bg-green-100 text-green-600' :
                                'bg-yellow-100 text-mmu-yellow'
                            }`}>
                            <IconComponent className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-semibold text-mmu-dark">{title}</h3>
                    </div>

                    <form onSubmit={handleLocalSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-mmu-dark mb-2">
                                Ad <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                placeholder="Adı daxil edin"
                                required
                                disabled={loading}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-mmu-dark mb-2">
                                Plan Yeri <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={formData.quota}
                                onChange={(e) => setFormData({ ...formData, quota: Number(e.target.value) })}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                placeholder="Plan yerini daxil edin"
                                required
                                disabled={loading}
                            />
                        </div>

                        <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                            <input
                                type="checkbox"
                                id="isActive"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                className="h-5 w-5 text-mmu-yellow focus:ring-mmu-yellow border-gray-300 rounded"
                                disabled={loading}
                            />
                            <label htmlFor="isActive" className="ml-3 text-sm font-medium text-gray-900">
                                Aktiv Status
                            </label>
                        </div>

                        <div className="flex justify-end space-x-3 pt-6 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                                disabled={loading}
                            >
                                Ləğv Et
                            </button>
                            <button
                                type="submit"
                                className="px-6 py-2 bg-mmu-yellow text-white rounded-lg hover:bg-yellow-600 transition-colors flex items-center disabled:opacity-50"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Yüklənir...
                                    </>
                                ) : (
                                    item ? 'Yenilə' : 'Əlavə Et'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

// Yeni Asılılıq Modal komponenti
const CreateDependencyModal = ({
    isOpen,
    onClose,
    troopTypes,
    availableCivilSpecialties,
    availableMilitarySpecialties,
    formData,
    setFormData,
    onSubmit
}) => {
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSubmit(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-lg transform transition-all">
                <div className="p-6">
                    <div className="flex items-center mb-6">
                        <div className="p-2 rounded-lg mr-3 bg-mmu-yellow bg-opacity-20 text-mmu-yellow">
                            <Link className="h-6 w-6" />
                        </div>
                        <h3 className="text-xl font-semibold text-mmu-dark">Yeni Asılılıq Əlavə Et</h3>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-mmu-dark mb-2">
                                Qoşun Növü <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={formData.troopTypeId}
                                onChange={(e) => setFormData({
                                    troopTypeId: e.target.value,
                                    civilSpecialtyId: '',
                                    militarySpecialtyId: ''
                                })}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                required
                                disabled={loading}
                            >
                                <option value="">Seçin...</option>
                                {troopTypes.map(t => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-mmu-dark mb-2">
                            Orta ixtisas təhsili üzrə ixtisası <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={formData.civilSpecialtyId}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    civilSpecialtyId: e.target.value,
                                    militarySpecialtyId: ''
                                })}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                required
                                disabled={!formData.troopTypeId || loading}
                            >
                                <option value="">Seçin...</option>
                                {availableCivilSpecialties.map(cs => (
                                    <option key={cs.id} value={cs.id}>{cs.name}</option>
                                ))}
                            </select>
                            {availableCivilSpecialties.length === 0 && formData.troopTypeId && (
                                <p className="text-sm text-amber-600 mt-2 p-2 bg-amber-50 rounded">
                                    ⚠️ Bütün mümkün mülki ixtisaslar bu qoşun növünə əlavə edilib.
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-mmu-dark mb-2">
                                Hərbi Uçot İxtisası <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={formData.militarySpecialtyId}
                                onChange={(e) => setFormData({ ...formData, militarySpecialtyId: e.target.value })}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                required
                                disabled={!formData.civilSpecialtyId || availableMilitarySpecialties.length === 0 || loading}
                            >
                                <option value="">Seçin...</option>
                                {availableMilitarySpecialties.map(ms => (
                                    <option key={ms.id} value={ms.id}>{ms.name}</option>
                                ))}
                            </select>
                            {availableMilitarySpecialties.length === 0 && formData.civilSpecialtyId && (
                                <p className="text-sm text-amber-600 mt-2 p-2 bg-amber-50 rounded">
                                    ⚠️ Bu cütlük üçün bütün mümkün hərbi ixtisaslar artıq əlavə edilib.
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end space-x-3 pt-6 border-t">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                                disabled={loading}
                            >
                                Ləğv Et
                            </button>
                            <button
                                type="submit"
                                className="px-6 py-2 bg-mmu-yellow text-white rounded-lg hover:bg-yellow-600 transition-colors flex items-center disabled:opacity-50"
                                disabled={!formData.militarySpecialtyId || availableMilitarySpecialties.length === 0 || loading}
                            >
                                {loading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Yüklənir...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4 mr-2" />
                                        Əlavə Et
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

// Statistik kart komponenti
const StatCard = ({ icon: Icon, title, value, color, subtitle }) => (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
        <div className="flex items-center">
            <div className={`p-3 rounded-xl ${color} mr-4`}>
                <Icon className="h-6 w-6 text-white" />
            </div>
            <div>
                <p className="text-sm font-medium text-gray-600">{title}</p>
                <p className="text-2xl font-bold text-mmu-dark">{value}</p>
                {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
            </div>
        </div>
    </div>
);

export default function AdminUnifiedSpecialties() {
    const [dependencies, setDependencies] = useState([]);
    const [troopTypes, setTroopTypes] = useState([]);
    const [civilSpecialties, setCivilSpecialties] = useState([]);
    const [militarySpecialties, setMilitarySpecialties] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saveLoading, setSaveLoading] = useState(false);

    // Modal states
    const [showModal, setShowModal] = useState(false);
    const [showCreateDepModal, setShowCreateDepModal] = useState(false);
    const [showAllSpecialtiesModal, setShowAllSpecialtiesModal] = useState(false);
    const [modalData, setModalData] = useState({ title: '', data: [], type: '', icon: null });
    const [editingItem, setEditingItem] = useState(null);
    const [editingType, setEditingType] = useState(null);
    const [openDropdown, setOpenDropdown] = useState(null);

    // Form and UI states
    const [createDepFormData, setCreateDepFormData] = useState({
        troopTypeId: '',
        civilSpecialtyId: '',
        militarySpecialtyId: ''
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [showInactiveOnly, setShowInactiveOnly] = useState(false);
    const [groupedDependencies, setGroupedDependencies] = useState([]);

    // Drag state
    const [dragState, setDragState] = useState({
        isDragging: false,
        draggedItem: null,
        dragOverItem: null
    });

    // Qoşun növləri üçün rəng təyinatı - 10 rəngli sistem təkrarlanmadan
    const troopColorMap = useMemo(() => {
        const colorMap = {};
        const usedColors = new Set();

        // Qoşun növlərini ID-ə görə sıralamaq və hər birinə unikal rəng təyin etmək
        const sortedTroops = [...troopTypes].sort((a, b) => a.id - b.id);

        sortedTroops.forEach((troop, index) => {
            const color = getSpecialtyColor(troop.id, usedColors);
            colorMap[troop.id] = color;
            usedColors.add(color.name);
        });

        return colorMap;
    }, [troopTypes]);

    useEffect(() => { loadData(); }, []);

    // Thead click funksiyası - ARTIQ ELAN EDİLMƏSİ SƏBƏBİYLƏ KÖHNƏSİNİ SİLMİŞİK
    const handleHeaderClick = (type) => {
        let items = [];
        let title = '';
        let icon = null;

        switch (type) {
            case 'troop':
                items = troopTypes.map(t => ({
                    id: t.id,
                    name: t.name,
                    quota: t.quota || 0,
                    isActive: t.isActive,
                }));
                title = 'Bütün Qoşun Növləri';
                icon = Shield;
                break;
            case 'civil':
                items = civilSpecialties.map(c => ({
                    id: c.id,
                    name: c.name,
                    quota: c.quota || 0,
                    isActive: c.isActive,
                }));
                title = 'Bütün Orta ixtisas təhsili üzrə ixtisaslar';
                icon = GraduationCap;
                break;
            case 'military':
                items = militarySpecialties.map(m => ({
                    id: m.id,
                    name: m.name,
                    quota: m.quota || 0,
                    isActive: m.isActive,
                }));
                title = 'Hərbi Uçot İxtisasları';
                icon = Tag; 
                break;
        }

        setModalData({ title, data: items, type, icon }); 
        setShowAllSpecialtiesModal(true); 
    };

    // Dropdown-u kənardan kliklədikdə bağlamaq üçün
    useEffect(() => {
        const handleClickOutside = () => {
            setOpenDropdown(null);
        };

        if (openDropdown) {
            document.addEventListener('click', handleClickOutside);
        }

        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, [openDropdown]);

    // Load ALL data (Dependencies, TroopTypes, Specialties)
    const loadData = async () => {
        try {
            setLoading(true);
            const [depsResponse, troopResp, militaryResp, civilResp] = await Promise.all([
                adminAPI.getDependencies(),
                adminAPI.getTroopTypes(),
                adminAPI.getMilitarySpecialties(),
                adminAPI.getCivilSpecialties(),
            ]);

            console.log('Dependencies API response:', depsResponse.data);

            if (depsResponse.data?.success) {
                console.log('Dependencies data being set:', depsResponse.data.data);
                setDependencies(depsResponse.data.data);
            }
            if (troopResp.data?.success) setTroopTypes(troopResp.data.data);
            if (militaryResp.data?.success) setMilitarySpecialties(militaryResp.data.data);
            if (civilResp.data?.success) setCivilSpecialties(civilResp.data.data);
        } catch (error) {
            toast.error('Məlumatlar yüklənərkən xəta baş verdi');
        } finally {
            setLoading(false);
        }
    };

    // YENİ GROUPING LOGIC - İxtisas təyin olunmamış qoşun növlərini də daxil edir
    useEffect(() => {
        if (!troopTypes?.length) {
            setGroupedDependencies([]);
            return;
        }

        const grouped = {};

        // 1. Bütün qoşun növlərini əsas kimi əlavə et
        troopTypes.forEach(tt => {
            grouped[tt.id] = {
                id: tt.id,
                name: tt.name,
                rating: tt.rating || 999, // Əgər rating yoxdursa, ən aşağı qoy
                quota: tt.quota ?? 0,
                isActive: tt.isActive ?? true,
                groups: {},
                hasSpecialties: false // Yeni sahə - ixtisasların olub-olmamasını izləmək üçün
            };
        });

        // 2. Mövcud dependencies-ləri uyğun TroopType-a qruplaşdır
        dependencies.forEach(dep => {
            const tId = dep.troopTypeId;

            if (grouped[tId]) {
                // Bu qoşun növünün ixtisasları var
                grouped[tId].hasSpecialties = true;

                const civilId = dep.civilSpecialtyId;
                if (!grouped[tId].groups[civilId]) {
                    const cs = civilSpecialties.find(c => c.id === civilId);
                    grouped[tId].groups[civilId] = {
                        id: civilId,
                        name: dep.civilSpecialty?.name || 'Mülki',
                        rating: dep.civilRating || 999,
                        quota: dep.civilQuota || cs?.quota || 0, // Dependency-dəki kvotanı istifadə et
                        isActive: cs?.isActive ?? true,
                        military: []
                    };
                } else {
                    // Əgər bu civil ixtisas artıq varsa, kvotanı dependency-dən yenilə
                    grouped[tId].groups[civilId].quota = dep.civilQuota || grouped[tId].groups[civilId].quota;
                }

                const ms = militarySpecialties.find(m => m.id === dep.militarySpecialtyId);
                grouped[tId].groups[civilId].military.push({
                    id: dep.militarySpecialtyId,
                    name: dep.militarySpecialty?.name || 'Hərbi',
                    linkId: dep.id,
                    rating: dep.militaryRating || 999,
                    quota: dep.militaryQuota || ms?.quota || 0, // Dependency-dəki kvotanı istifadə et
                    isActive: ms?.isActive ?? true,
                });

                // Rating-i dependency-dən al
                if (dep.troopRating) {
                    grouped[tId].rating = dep.troopRating;
                }
            }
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
    }, [dependencies, troopTypes, civilSpecialties, militarySpecialties]);

    // Drag-and-drop funksiyalar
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

    const handleDropdownToggle = (id) => {
        setOpenDropdown(openDropdown === id ? null : id);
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
            setSaveLoading(true);
            const ratingsPayload = groupedDependencies
                .filter(troop => troop.hasSpecialties) // Yalnız ixtisasları olan qoşun növləri üçün
                .map((troop) => {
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
        } finally {
            setSaveLoading(false);
        }
    };

    // CRUD Funksiyaları
    const handleEditClick = (item, type) => {
        setEditingItem(item);
        setEditingType(type);
        setShowModal(true);
        // Modal açıq olduqda bütün ixtisaslar modalını bağla
        setShowAllSpecialtiesModal(false); 
    };

    const handleCreateUpdateSubmit = async (id, payload, type) => {
        try {
            let apiCall;
            if (type === 'troop') {
                apiCall = id ? adminAPI.updateTroopType(id, payload) : adminAPI.createTroopType(payload);
            } else if (type === 'civil') {
                apiCall = id ? adminAPI.updateCivilSpecialty(id, payload) : adminAPI.createCivilSpecialty(payload);
            } else if (type === 'military') {
                apiCall = id ? adminAPI.updateMilitarySpecialty(id, payload) : adminAPI.createMilitarySpecialty(payload);
            }

            const response = await apiCall;

            if (response.data.success) {
                toast.success(id ? 'Uğurla yeniləndi' : 'Uğurla əlavə edildi');
                setShowModal(false);
                await loadData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xəta baş verdi');
        }
    };

    // DELETE FUNKSİYASI
    const handleDelete = async (id, type) => {
        const typeName = type === 'troopType' ? 'qoşun növü' : type === 'civilSpecialty' ? 'Orta ixtisas təhsili üzrə ixtisasını' : type === 'military' ? 'hərbi uçot ixtisasını' : 'asılılıq';
        const message = type === 'dependency'
            ? 'Bu asılılığı silmək istədiyinizə əminsiniz?'
            : `Bu ${typeName}-nı tamamilə silmək istədiyinizə əminsiniz? Onunla bağlı bütün asılılıqlar da silinəcək.`;

        const confirmed = await confirmDialog(message);
        if (!confirmed) return;

        try {
            console.log('Deleting:', { id, type }); 

            let apiCall;
            if (type === 'troopType') { 
                apiCall = adminAPI.deleteTroopType(id);
            } else if (type === 'civilSpecialty') { 
                apiCall = adminAPI.deleteCivilSpecialty(id);
            } else if (type === 'military') { 
                apiCall = adminAPI.deleteMilitarySpecialty(id);
            } else if (type === 'dependency') {
                apiCall = adminAPI.deleteDependency(id);
            } else {
                throw new Error('Invalid delete type: ' + type);
            }

            const response = await apiCall;
            console.log('Delete response:', response); 

            if (response && (response.data?.success || response.status === 200 || response.data?.message === 'success')) {
                toast.success('Uğurla silindi');
                // Hər iki modalı bağlayırıq (təhlükəsizlik üçün)
                setShowAllSpecialtiesModal(false);
                setShowModal(false); 
                await loadData();
            } else {
                if (response && (response.status >= 200 && response.status < 300)) {
                    toast.success('Uğurla silindi');
                    setShowAllSpecialtiesModal(false);
                    setShowModal(false); 
                    await loadData();
                } else {
                    throw new Error(response?.data?.message || 'Silinmə uğursuz oldu');
                }
            }
        } catch (error) {
            console.error('Delete error:', error); 
            toast.error(error.response?.data?.message || error.message || 'Silinmə zamanı xəta baş verdi');
        }
    };
    

    const handleCreateDependencySubmit = async (e) => {
        e.preventDefault();
        try {
            const { troopTypeId, civilSpecialtyId, militarySpecialtyId } = createDepFormData;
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
                setShowCreateDepModal(false);
                setCreateDepFormData({ troopTypeId: '', civilSpecialtyId: '', militarySpecialtyId: '' });
                await loadData();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Xəta baş verdi');
        }
    };

    // Available options
    const availableCivilSpecialties = useMemo(() => {
        const civilIdsInOtherTroops = new Set(
            dependencies
                .filter(dep => String(dep.troopTypeId) !== String(createDepFormData.troopTypeId))
                .map(dep => String(dep.civilSpecialtyId))
        );
        return civilSpecialties.filter(spec =>
            !civilIdsInOtherTroops.has(String(spec.id))
        );
    }, [createDepFormData.troopTypeId, dependencies, civilSpecialties]);

    const availableMilitarySpecialties = useMemo(() => {
        if (!createDepFormData.troopTypeId || !createDepFormData.civilSpecialtyId) return [];

        const militaryIdsForCivilAndTroop = new Set(
            dependencies
                .filter(dep =>
                    String(dep.troopTypeId) === String(createDepFormData.troopTypeId) &&
                    String(dep.civilSpecialtyId) === String(createDepFormData.civilSpecialtyId)
                )
                .map(dep => String(dep.militarySpecialtyId))
        );

        const militaryIdsInAnyCivil = new Set(
            dependencies
                .filter(dep => String(dep.civilSpecialtyId) !== String(createDepFormData.civilSpecialtyId))
                .map(dep => String(dep.militarySpecialtyId))
        );

        return militarySpecialties.filter(spec =>
            !militaryIdsForCivilAndTroop.has(String(spec.id)) &&
            !militaryIdsInAnyCivil.has(String(spec.id))
        );
    }, [createDepFormData.troopTypeId, createDepFormData.civilSpecialtyId, dependencies, militarySpecialties]);

    // Filtrlənmiş nəticələr
    const filteredDependencies = groupedDependencies.filter(group => {
        const search = searchTerm.toLowerCase();
        const troopName = group.name.toLowerCase();

        // Status filtri
        if (showInactiveOnly && group.isActive) return false;

        // Axtarış filtri
        const matches = group.civilSpecialties.some(cs =>
            cs.name.toLowerCase().includes(search) ||
            cs.military.some(ms => ms.name.toLowerCase().includes(search))
        );
        return troopName.includes(search) || matches;
    });

    // Statistik məlumatlar
    const stats = useMemo(() => {
        const totalTroops = troopTypes.length;
        const totalCivil = civilSpecialties.length;
        const totalMilitary = militarySpecialties.length;
        const totalDependencies = dependencies.length;

        console.log('Dependencies for stats calculation:', dependencies);
        console.log('Dependencies count:', dependencies.length);

        // Əgər dependencies varsa ilk bir neçəsini göstər
        if (dependencies.length > 0) {
            console.log('First dependency:', dependencies[0]);
            console.log('Dependency fields:', Object.keys(dependencies[0]));
        }

        // Kvotaları yalnız asılılıqlardan hesablayaq və təkrarlanmaları aradan qaldıraq
        const troopQuotaMap = new Map(); // troopTypeId -> quota (max from dep or entity)
        const civilQuotaMap = new Map(); // civilSpecialtyId -> quota (max from dep or entity)
        const militaryQuotaMap = new Map(); // militarySpecialtyId -> quota (max from dep or entity)

        // Helper lookups
        const troopById = new Map(troopTypes.map(t => [t.id, t]));
        const civilById = new Map(civilSpecialties.map(c => [c.id, c]));
        const militaryById = new Map(militarySpecialties.map(m => [m.id, m]));

        dependencies.forEach((dep) => {
            const tId = dep.troopTypeId;
            const cId = dep.civilSpecialtyId;
            const mId = dep.militarySpecialtyId;

            const depT = parseInt(dep.troopQuota ?? dep.troopTypeQuota ?? dep.quota ?? 0) || 0;
            const entT = tId != null ? (parseInt(troopById.get(tId)?.quota) || 0) : 0;
            const tQuota = Math.max(depT, entT);

            const depC = parseInt(dep.civilQuota ?? dep.civilSpecialtyQuota ?? 0) || 0;
            const entC = cId != null ? (parseInt(civilById.get(cId)?.quota) || 0) : 0;
            const cQuota = Math.max(depC, entC);

            const depM = parseInt(dep.militaryQuota ?? dep.militarySpecialtyQuota ?? 0) || 0;
            const entM = mId != null ? (parseInt(militaryById.get(mId)?.quota) || 0) : 0;
            const mQuota = Math.max(depM, entM);

            if (tId != null) {
                troopQuotaMap.set(tId, Math.max(troopQuotaMap.get(tId) || 0, tQuota));
            }
            if (cId != null) {
                civilQuotaMap.set(cId, Math.max(civilQuotaMap.get(cId) || 0, cQuota));
            }
            if (mId != null) {
                militaryQuotaMap.set(mId, Math.max(militaryQuotaMap.get(mId) || 0, mQuota));
            }
        });

        const totalTroopQuota = Array.from(troopQuotaMap.values()).reduce((a, b) => a + b, 0);
        const totalCivilQuota = Array.from(civilQuotaMap.values()).reduce((a, b) => a + b, 0);
        const totalMilitaryQuota = Array.from(militaryQuotaMap.values()).reduce((a, b) => a + b, 0);

        console.log('Total quotas (deps-linked, entity fallback, dedup):', { totalTroopQuota, totalCivilQuota, totalMilitaryQuota });

        return {
            totalTroops,
            totalCivil,
            totalMilitary,
            totalDependencies,
            totalQuota: totalTroopQuota, // Ümumi kvotanı Qoşun Kvotası kimi saxladıq
            totalTroopQuota: totalTroopQuota,            // Bu dəyərlər cədvəlin alt hissəsində istifadə olunacaq
            totalCivilQuota: totalCivilQuota,
            totalMilitaryQuota: totalMilitaryQuota,
            activeTroops: troopTypes.filter(t => t.isActive).length,
            activeCivil: civilSpecialties.filter(c => c.isActive).length,
            activeMilitary: militarySpecialties.filter(m => m.isActive).length,
        };
    }, [troopTypes, civilSpecialties, militarySpecialties, dependencies]);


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
                classes += 'ring-2 ring-mmu-yellow bg-yellow-50 ';
            }
        }

        return classes;
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-center h-64">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-mmu-yellow mx-auto mb-4"></div>
                            <p className="text-gray-600">Məlumatlar yüklənir...</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Modals */}
                <SpecialtyEditModal
                    isOpen={showModal}
                    onClose={() => {
                        setShowModal(false);
                        setEditingItem(null);
                        setEditingType(null);
                    }}
                    item={editingItem}
                    type={editingType}
                    onSubmit={handleCreateUpdateSubmit}
                />

                <AllSpecialtiesModal
                    isOpen={showAllSpecialtiesModal}
                    onClose={() => setShowAllSpecialtiesModal(false)}
                    title={modalData.title}
                    data={modalData.data}
                    type={modalData.type}
                    icon={modalData.icon}
                    onEdit={handleEditClick} 
                    onDelete={handleDelete} 
                />

                <CreateDependencyModal
                    isOpen={showCreateDepModal}
                    onClose={() => {
                        setShowCreateDepModal(false);
                        setCreateDepFormData({ troopTypeId: '', civilSpecialtyId: '', militarySpecialtyId: '' });
                    }}
                    troopTypes={troopTypes}
                    availableCivilSpecialties={availableCivilSpecialties}
                    availableMilitarySpecialties={availableMilitarySpecialties}
                    formData={createDepFormData}
                    setFormData={setCreateDepFormData}
                    onSubmit={handleCreateDependencySubmit}
                />

                {/* Header */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                        <div className="mb-4 lg:mb-0">
                            <h1 className="text-3xl font-bold text-mmu-dark mb-2">
                                İxtisasların Mərkəzləşdirilmiş İdarəetməsi
                            </h1>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={saveOrder}
                                disabled={saveLoading}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {saveLoading ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Saxlanır...
                                    </>
                                ) : (
                                    <>
                                        <Save className="h-4 w-4 mr-2" />
                                        Sıralamanı Saxla
                                    </>
                                )}
                            </button>

                            <button
                                onClick={() => {
                                    setEditingItem(null);
                                    setEditingType('troop');
                                    setShowModal(true);
                                }}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Yeni Qoşun
                            </button>

                            <button
                                onClick={() => {
                                    setEditingItem(null);
                                    setEditingType('civil');
                                    setShowModal(true);
                                }}
                                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Yeni Orta ixtisas təhsili üzrə ixtisas
                            </button>

                            <button
                                onClick={() => {
                                    setEditingItem(null);
                                    setEditingType('military');
                                    setShowModal(true);
                                }}
                                className="bg-mmu-yellow hover:bg-yellow-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
                            >
                                <Plus className="h-4 w-4 mr-2" />
                                Yeni Hərbi Uçot İxtisası
                            </button>

                            <button
                                onClick={() => setShowCreateDepModal(true)}
                                className="bg-mmu-dark hover:bg-gray-800 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
                            >
                                <Link className="h-4 w-4 mr-2" />
                                Yeni Asılılıq
                            </button>
                        </div>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div onClick={() => handleHeaderClick('troop')} className="cursor-pointer transform hover:scale-105 transition-transform">
                        <StatCard
                            icon={Shield}
                            title="Qoşun Növləri"
                            value={stats.totalTroops}
                            subtitle={`${stats.activeTroops} aktiv`}
                            color="bg-blue-500"
                        />
                    </div>
                    <div onClick={() => handleHeaderClick('civil')} className="cursor-pointer transform hover:scale-105 transition-transform">
                        <StatCard
                            icon={GraduationCap}
                            title="Orta ixtisas təhsili üzrə ixtisaslar "
                            value={stats.totalCivil}
                            subtitle={`${stats.activeCivil} aktiv`}
                            color="bg-green-500"
                        />
                    </div>
                    <div onClick={() => handleHeaderClick('military')} className="cursor-pointer transform hover:scale-105 transition-transform">
                        <StatCard
                            icon={Tag}
                            title="Hərbi Uçot İxtisasları"
                            value={stats.totalMilitary}
                            subtitle={`${stats.activeMilitary} aktiv`}
                            color="bg-mmu-yellow"
                        />
                    </div>
                    <StatCard
                        icon={Target}
                        title="Ümumi Plan Yeri"
                        value={stats.totalQuota}
                        subtitle={`${stats.totalDependencies} asılılıq`}
                        color="bg-purple-500"
                    />
                </div>

                {/* Filters and Search */}
                <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                    <div className="flex flex-col lg:flex-row gap-4">
                        <div className="flex-1">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Qoşun növü, Orta ixtisas təhsili üzrə ixtisaslar və ya Hərbi Uçot İxtisasları axtar..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-mmu-yellow focus:border-transparent transition-all"
                                />
                                {searchTerm && (
                                    <button
                                        onClick={() => setSearchTerm('')}
                                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {(searchTerm || showInactiveOnly) && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                            <div className="flex items-center justify-between text-sm text-gray-600">
                                <span>{filteredDependencies.length} nəticə tapıldı</span>
                                <button
                                    onClick={() => {
                                        setSearchTerm('');
                                        setShowInactiveOnly(false);
                                    }}
                                    className="text-mmu-yellow hover:text-yellow-600 font-medium"
                                >
                                    Filtrlər təmizlə
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Main Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-xs border border-gray-900">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4 border-r-2 border-gray-900">
                                        <div
                                            className="flex items-center cursor-pointer hover:text-blue-600 transition-colors"
                                            onClick={() => handleHeaderClick('troop')}
                                            title="Bütün qoşun növlərini gör"
                                        >
                                            <ArrowUpDown className="h-3 w-3 mr-1" />
                                            Qoşun Növü
                                        </div>
                                    </th>
                                    <th className="px-2 py-1 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6 border-r-2 border-gray-900">
                                        Plan Yeri & Əməliyyatlar
                                    </th>
                                    <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4 border-r-2 border-gray-900">
                                        <div
                                            className="flex items-center cursor-pointer hover:text-green-600 transition-colors"
                                            onClick={() => handleHeaderClick('civil')}
                                            title="Bütün mülki ixtisasları gör"
                                        >
                                            <ArrowUpDown className="h-3 w-3 mr-1" />
                                            Orta ixtisas təhsili üzrə ixtisaslar
                                        </div>
                                    </th>
                                    <th className="px-2 py-1 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6 border-r-2 border-gray-900">
                                        Plan Yeri & Əməliyyatlar
                                    </th>
                                    <th className="px-2 py-1 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4 border-r-2 border-gray-900">
                                        <div
                                            className="flex items-center cursor-pointer hover:text-yellow-600 transition-colors"
                                            onClick={() => handleHeaderClick('military')}
                                            title="Bütün hərbi ixtisasları gör"
                                        >
                                            <ArrowUpDown className="h-3 w-3 mr-1" />
                                            Hərbi Uçot İxtisas
                                        </div>
                                    </th>
                                    <th className="px-2 py-1 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                                        Plan Yeri & Əməliyyatlar
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200 text-xs">
                                {filteredDependencies.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center py-12 text-gray-500 border-r-2 border-gray-900">
                                            <div className="flex flex-col items-center">
                                                <div className="h-16 w-16 text-gray-300 mb-4">
                                                    <BookOpen className="h-full w-full" />
                                                </div>
                                                <p className="text-lg font-medium text-gray-400 mb-2">
                                                    {searchTerm || showInactiveOnly ? 'Axtarış üzrə nəticə tapılmadı' : 'Məlumat tapılmadı'}
                                                </p>
                                                <p className="text-gray-400">
                                                    {searchTerm || showInactiveOnly ? 'Filtrlər dəyişdirin və ya yeni məlumat əlavə edin' : 'Yeni asılılıq əlavə edin'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredDependencies.map((troop, tIdx) => {
                                        const colorClasses = troopColorMap[troop.id] || SPECIALTY_COLORS[0];
                                        const primaryBg = colorClasses.bg;
                                        const primaryText = colorClasses.text;
                                        const lightBg = colorClasses.lightBg;
                                        const borderColor = colorClasses.border;

                                        if (!troop.hasSpecialties) {
                                            return (
                                                <tr
                                                    key={`troop-only-${troop.id}`}
                                                    className={`hover:${lightBg} transition-all group border-b border-gray-900 ${getDragStyling('troop', { tIdx })}`}
                                                    draggable
                                                    onDragStart={(e) => { handleDragStart(e, 'troop', { tIdx }); }}
                                                    onDragEnd={handleDragEnd}
                                                    onDragOver={(e) => { handleDragOver(e, 'troop', { tIdx }); }}
                                                    onDrop={(e) => { handleDrop(e, 'troop', { tIdx }); }}
                                                >
                                                    {/* Qoşun Növü */}
                                                    <td className={`px-1 py-1 border-b  font-bold text-mmu-dark cursor-move ${lightBg} border-r-2 border-b border-gray-900`}>
                                                        <div className="flex items-center">
                                                            <GripVertical className="h-3 w-3 text-gray-400 mr-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                            <Shield className={`h-4 w-4 mr-1 ${primaryText}`} />
                                                            <div>
                                                                <div className="font-bold text-xs">{troop.name}</div>
                                                                <div className={`inline-flex px-1 py-0.5 text-xs font-medium rounded-full mt-1 ${troop.isActive
                                                                    ? 'bg-green-100 text-green-800'
                                                                    : 'bg-red-100 text-red-800'
                                                                    }`}>
                                                                    {troop.isActive ? 'Aktiv' : 'Deaktiv'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Qoşun Kvota & Əməliyyatlar */}
                                                    <td className={`px-1 py-1 text-center ${lightBg} border-r-2 border-b border-gray-900`}>
                                                        <div className="flex items-center justify-center gap-2">
                                                            <div className={`font-bold text-sm ${primaryText}`}>
                                                                {troop.quota ?? 0}
                                                            </div>
                                                            <div className="relative">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDropdownToggle(`troop-${troop.id}`);
                                                                    }}
                                                                    className="p-0.5 text-gray-500 hover:bg-gray-200 rounded-md transition-colors"
                                                                    title="Əməliyyatlar"
                                                                >
                                                                    <MoreVertical className="h-3 w-3" />
                                                                </button>
                                                                {openDropdown === `troop-${troop.id}` && (
                                                                    <div className="absolute right-0 top-8 w-48 bg-white rounded-md shadow-lg z-50 border text-xs transform -translate-y-full">
                                                                        <button
                                                                            onClick={() => { handleEditClick(troop, 'troop'); setOpenDropdown(null); }}
                                                                            className="w-full text-left flex items-center px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                                                        >
                                                                            <Edit className="h-3 w-3 mr-2" /> Qoşun növünü redaktə et
                                                                        </button>
                                                                        <button
                                                                            onClick={() => { handleDelete(troop.id, 'troopType'); setOpenDropdown(null); }}
                                                                            className="w-full text-left flex items-center px-3 py-1.5 text-xs text-orange-600 hover:bg-orange-50 border-b border-gray-900"
                                                                        >
                                                                            <Trash2 className="h-3 w-3 mr-2" /> Qoşun növünü sil
                                                                        </button>
                                                                        <button
                                                                            onClick={() => {
                                                                                // Qoşun növü üçün asılılığı tap
                                                                                const dependency = dependencies.find(dep => dep.troopTypeId === troop.id);
                                                                                if (dependency) {
                                                                                    handleDelete(dependency.id, 'dependency');
                                                                                } else {
                                                                                    toast.error('Bu qoşun növü üçün asılılıq tapılmadı');
                                                                                }
                                                                                setOpenDropdown(null);
                                                                            }}
                                                                            className="w-full text-left flex items-center px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                                        >
                                                                            <Trash2 className="h-3 w-3 mr-2" /> Yalnız asılılığı sil
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    {/* Təyin Olunmayıb Yazısı */}
                                                    <td colSpan="4" className={`px-2 py-3 text-center ${lightBg} border-r-2 border-gray-900`}>
                                                        <div className="flex flex-col items-center justify-center">
                                                            <AlertTriangle className={`h-5 w-5 ${primaryText} mb-1`} />
                                                            <p className={`text-sm font-medium ${primaryText} mb-1`}>
                                                            Orta ixtisas təhsili üzrə ixtisaslar Təyin Olunmayıb
                                                            </p>
                                                            <p className={`text-xs ${primaryText} mb-2`}>
                                                                Bu qoşun növü üçün hələ orta ixtisas təhsili və hərbi uçot ixtisasları təyin edilməyib
                                                            </p>
                                                            <button
                                                                onClick={() => {
                                                                    setCreateDepFormData({
                                                                        troopTypeId: String(troop.id),
                                                                        civilSpecialtyId: '',
                                                                        militarySpecialtyId: ''
                                                                    });
                                                                    setShowCreateDepModal(true);
                                                                }}
                                                                className={`bg-orange-500 hover:bg-orange-600 text-white px-2 py-1 rounded text-xs`}
                                                            >
                                                                <Plus className="h-3 w-3 mr-1 inline" />
                                                                İxtisas Təyin Et
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        }

                                        // İxtisasları olan qoşun növləri üçün mövcud məntiq
                                        const troopRowSpan = troop.civilSpecialties.reduce((sum, civil) => sum + civil.military.length, 0);
                                        let troopRowCounter = 0;

                                        return troop.civilSpecialties.map((civil, cIdx) => {
                                            const civilRowSpan = civil.military.length;
                                            let civilRowCounter = 0;

                                            return civil.military.map((military, mIdx) => {
                                                const isFirstRowOfTroop = troopRowCounter === 0;
                                                const isFirstRowOfCivil = civilRowCounter === 0;
                                                const isLastRowOfGroup = mIdx === civil.military.length - 1 && cIdx === troop.civilSpecialties.length - 1;

                                                troopRowCounter++;
                                                civilRowCounter++;

                                                return (
                                                    <tr
                                                        key={`${troop.id}-${civil.id}-${military.linkId}`}
                                                        className={`hover:${lightBg} transition-all group border-b border-gray-900
                                            ${getDragStyling('military', { tIdx, cIdx, mIdx })}`}
                                                        draggable
                                                        onDragStart={(e) => { handleDragStart(e, 'military', { tIdx, cIdx, mIdx }); }}
                                                        onDragEnd={handleDragEnd}
                                                        onDragOver={(e) => { handleDragOver(e, 'military', { tIdx, cIdx, mIdx }); }}
                                                        onDrop={(e) => { handleDrop(e, 'military', { tIdx, cIdx, mIdx }); }}
                                                    >
                                                        {/* Qoşun Növü (Eyni) */}
                                                        {isFirstRowOfTroop && (
                                                            <td
                                                                rowSpan={troopRowSpan}
                                                                className={`px-1 py-1 font-bold text-mmu-dark align-top border-r-2 border-b border-gray-900 cursor-move ${lightBg}
                                                    ${getDragStyling('troop', { tIdx })}`}
                                                                draggable
                                                                onDragStart={(e) => { e.stopPropagation(); handleDragStart(e, 'troop', { tIdx }); }}
                                                                onDragEnd={handleDragEnd}
                                                                onDragOver={(e) => { e.preventDefault(); handleDragOver(e, 'troop', { tIdx }); }}
                                                                onDrop={(e) => { e.preventDefault(); handleDrop(e, 'troop', { tIdx }); }}
                                                            >
                                                                <div className="flex items-center">
                                                                    <GripVertical className="h-3 w-3 text-gray-400 mr-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                    <Shield className={`h-4 w-4 mr-1 ${primaryText}`} />
                                                                    <div>
                                                                        <div className="font-bold text-xs">{troop.name}</div>
                                                                        <div className={`inline-flex px-1 py-0.5 text-xs font-medium rounded-full mt-1 ${troop.isActive
                                                                            ? 'bg-green-100 text-green-800'
                                                                            : 'bg-red-100 text-red-800'
                                                                            }`}>
                                                                            {troop.isActive ? 'Aktiv' : 'Deaktiv'}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        )}

                                                        {/* Qoşun Kvota & Əməliyyatlar (Eyni) */}
                                                        {isFirstRowOfTroop && (
                                                            <td
                                                                rowSpan={troopRowSpan}
                                                                className={`px-1 py-1 border-b text-center align-top border-r-2 border-gray-900 ${lightBg}`}
                                                            >
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <div className={`font-bold text-sm ${primaryText}`}>
                                                                        {troop.quota ?? 0}
                                                                    </div>
                                                                    <div className="relative">
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleDropdownToggle(`troop-${troop.id}`);
                                                                            }}
                                                                            className="p-0.5 text-gray-500 hover:bg-gray-200 rounded-md transition-colors"
                                                                            title="Əməliyyatlar"
                                                                        >
                                                                            <MoreVertical className="h-3 w-3" />
                                                                        </button>
                                                                        {openDropdown === `troop-${troop.id}` && (
                                                                            <div className="absolute right-0 mt-1 w-36 bg-white rounded-md shadow-lg z-10 border text-xs">
                                                                                <button
                                                                                    onClick={() => { handleEditClick(troop, 'troop'); setOpenDropdown(null); }}
                                                                                    className="w-full text-left flex items-center px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                                                                >
                                                                                    <Edit className="h-3 w-3 mr-2" /> Redaktə et
                                                                                </button>
                                                                                <button
                                                                                    onClick={() => { handleDelete(troop.id, 'troopType'); setOpenDropdown(null); }}
                                                                                    className="w-full text-left flex items-center px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                                                >
                                                                                    <Trash2 className="h-3 w-3 mr-2" /> Sil
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        )}

                                                        {/* Mülki İxtisas */}
                                                        {isFirstRowOfCivil && (
                                                            <td
                                                                rowSpan={civilRowSpan}
                                                                className={`px-1 py-1 border-b  font-medium text-mmu-dark align-top cursor-move ${lightBg} border-r-2 border-gray-900 ${getDragStyling('civil', { tIdx, cIdx })}`}
                                                                draggable
                                                                onDragStart={(e) => { e.stopPropagation(); handleDragStart(e, 'civil', { tIdx, cIdx }); }}
                                                                onDragEnd={handleDragEnd}
                                                                onDragOver={(e) => { e.stopPropagation(); handleDragOver(e, 'civil', { tIdx, cIdx }); }}
                                                                onDrop={(e) => { e.stopPropagation(); handleDrop(e, 'civil', { tIdx, cIdx }); }}
                                                            >
                                                                <div className="flex items-center">
                                                                    <GripVertical className="h-3 w-3 text-gray-400 mr-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                    <GraduationCap className={`h-4 w-4 mr-1 ${primaryText}`} />
                                                                    <div className="font-medium text-xs">{civil.name}</div>
                                                                </div>
                                                            </td>
                                                        )}

                                                        {/* Mülki Kvota & Əməliyyatlar */}
                                                        {isFirstRowOfCivil && (
                                                            <td
                                                                rowSpan={civilRowSpan}
                                                                className={`px-1 py-1 border-b  text-center align-top border-r-2 border-gray-900 ${lightBg}`}
                                                            >
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <div className="font-bold text-sm text-green-600">
                                                                        {civil.quota ?? 0}
                                                                    </div>
                                                                    <div className="relative">
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleDropdownToggle(`civil-${civil.id}`);
                                                                            }}
                                                                            className="p-0.5 text-gray-500 hover:bg-gray-200 rounded-md transition-colors"
                                                                            title="Əməliyyatlar"
                                                                        >
                                                                            <MoreVertical className="h-3 w-3" />
                                                                        </button>
                                                                        {openDropdown === `civil-${civil.id}` && (
                                                                            <div className="absolute right-0 top-8 w-48 bg-white rounded-md shadow-lg z-50 border text-xs transform -translate-y-full">
                                                                                <button
                                                                                    onClick={() => { handleEditClick(civil, 'civil'); setOpenDropdown(null); }}
                                                                                    className="w-full text-left flex items-center px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                                                                                >
                                                                                    <Edit className="h-3 w-3 mr-2" />  İxtisası redaktə et
                                                                                </button>
                                                                                <button
                                                                                    onClick={() => { handleDelete(civil.id, 'civilSpecialty'); setOpenDropdown(null); }}
                                                                                    className="w-full text-left flex items-center px-3 py-1.5 text-xs text-orange-600 hover:bg-orange-50 border-b border-gray-900"
                                                                                >
                                                                                    <Trash2 className="h-3 w-3 mr-2" />  ixtisası sil
                                                                                </button>
                                                                                <button
                                                                                    onClick={() => {
                                                                                        // Mülki ixtisas üçün asılılığı tap
                                                                                        const dependency = dependencies.find(dep => dep.civilSpecialtyId === civil.id);
                                                                                        if (dependency) {
                                                                                            handleDelete(dependency.id, 'dependency');
                                                                                        } else {
                                                                                            toast.error('Bu Orta ixtisas təhsili üzrə ixtisas üçün asılılıq tapılmadı');
                                                                                        }
                                                                                        setOpenDropdown(null);
                                                                                    }}
                                                                                    className="w-full text-left flex items-center px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                                                >
                                                                                    <Trash2 className="h-3 w-3 mr-2" /> Yalnız asılılığı sil
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        )}

                                                        {/* Hərbi İxtisas */}
                                                        <td className={`px-1 py-1 border-b  ${lightBg} border-r-2 border-gray-900`}>
                                                            <div className="flex items-center">
                                                                <GripVertical className="h-2 w-2 text-gray-400 mr-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                                <Tag className={`h-3 w-3 mr-1 ${primaryText}`} />
                                                                <div className="font-medium text-xs">{military.name}</div>
                                                            </div>
                                                        </td>

                                                        {/* Hərbi Kvota & Əməliyyatlar */}
                                                        <td className={`px-1 py-1 border-b  border-gray-900 text-center ${lightBg}`}>
                                                            <div className="flex items-center justify-center gap-2">
                                                                <div className={`font-bold text-sm ${primaryText}`}>
                                                                    {military.quota ?? 0}
                                                                </div>
                                                                <div className='relative'>
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDropdownToggle(`military-${military.linkId}`);
                                                                        }}
                                                                        className="p-0.5 text-gray-500 hover:bg-gray-200 rounded-md transition-colors"
                                                                        title="Əməliyyatlar"
                                                                    >
                                                                        <MoreVertical className="h-3 w-3" />
                                                                    </button>
                                                                    {openDropdown === `military-${military.linkId}` && (
                                                                        <div className="absolute right-0 top-8 w-48 bg-white rounded-md shadow-lg z-50 border text-xs transform -translate-y-full">
                                                                            <button
                                                                                onClick={() => { handleEditClick(military, 'military'); setOpenDropdown(null); }}
                                                                                className="w-full text-left flex items-center px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 border-b border-gray-900"
                                                                            >
                                                                                <Edit className="h-3 w-3 mr-2" /> Hərbi uçot ixtisasını redaktə et
                                                                            </button>
                                                                            <button
                                                                                onClick={() => { handleDelete(military.id, 'military'); setOpenDropdown(null); }}
                                                                                className="w-full text-left flex items-center px-3 py-1.5 text-xs text-orange-600 hover:bg-orange-50 border-b border-gray-900"
                                                                            >
                                                                                <Trash2 className="h-3 w-3 mr-2" /> Hərbi Uçot ixtisası sil
                                                                            </button>
                                                                            <button
                                                                                onClick={() => { handleDelete(military.linkId, 'dependency'); setOpenDropdown(null); }}
                                                                                className="w-full text-left flex items-center px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                                                                            >
                                                                                <Trash2 className="h-3 w-3 mr-2" /> Asılılığı sil
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            });
                                        }).flat();
                                    })
                                )}
                            </tbody>
                            <tfoot className="bg-gray-100 border-t-2 border-black">
                                <tr>
                                    <td className="px-2 py-3 text-left font-bold text-mmu-dark border-r-2 border-gray-900">
                                        Plan Yerlərinin Cəmi:
                                    </td>
                                    {/* Qoşun Kvotası Cəmi */}
                                    <td className="px-2 py-3 text-center font-bold text-lg text-mmu-dark border-r-2 border-gray-900">
                                        {stats.totalTroopQuota}
                                    </td>
                                    <td className="px-2 py-3 text-left font-bold text-mmu-dark border-r-2 border-gray-900">

                                    </td>
                                    {/* Mülki Kvotası Cəmi */}
                                    <td className="px-2 py-3 text-center font-bold text-lg text-mmu-dark border-r-2 border-gray-900">
                                        {stats.totalCivilQuota}
                                    </td>
                                    <td className="px-2 py-3 text-left font-bold text-mmu-dark border-r-2 border-gray-900">

                                    </td>
                                    {/* Hərbi Kvotası Cəmi */}
                                    <td className="px-2 py-3 text-center font-bold text-lg text-mmu-dark">
                                        {stats.totalMilitaryQuota}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>

            {/* Köhnə Liste Modal (Silindi) */}
        </div>
    );
};