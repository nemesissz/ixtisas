import React, { useState, useEffect } from 'react';
import { confirmDialog } from '../components/confirmDialog';
import { adminAPI } from '../services/api';
import {
  Shield,
  GraduationCap,
  Plus,
  Edit,
  Trash2,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminSpecialties = () => {
  const [activeTab, setActiveTab] = useState('military');
  const [militarySpecialties, setMilitarySpecialties] = useState([]);
  const [civilSpecialties, setCivilSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ name: '', isActive: true, quota: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [totalMilitaryQuota, setTotalMilitaryQuota] = useState(0); // BU SATIRI EKLEYİN
  const [totalCivilQuota, setTotalCivilQuota] = useState(0);
  useEffect(() => {
    loadSpecialties();
  }, []);

 const loadSpecialties = async () => {
        try {
            setLoading(true);
            const [militaryResponse, civilResponse, dependenciesResponse] = await Promise.all([
                adminAPI.getMilitarySpecialties(),
                adminAPI.getCivilSpecialties(),
                adminAPI.getDependencies(),
            ]);

            // Asılılıkları ID'lere göre gruplayın
            const militaryDependencies = {};
            const civilDependencies = {};

            if (dependenciesResponse.data.success) {
                dependenciesResponse.data.data.forEach(dep => {
                    militaryDependencies[dep.militarySpecialtyId] = {
                        troopTypeName: dep.troopType?.name,
                        civilSpecialtyName: dep.civilSpecialty?.name,
                    };
                    civilDependencies[dep.civilSpecialtyId] = {
                        troopTypeName: dep.troopType?.name,
                    };
                });
            }

            if (militaryResponse.data.success) {
                const militaryData = militaryResponse.data.data.map(item => ({
                    ...item,
                    ...militaryDependencies[item.id],
                }));
                setMilitarySpecialties(militaryData);
                // Hərbi ixtisasların toplam kotasını hesapla
                const sum = militaryData.reduce((acc, item) => acc + (item.quota || 0), 0);
                setTotalMilitaryQuota(sum); // BU SATIRI EKLEYİN
            }

            if (civilResponse.data.success) {
                const civilData = civilResponse.data.data.map(item => ({
                    ...item,
                    ...civilDependencies[item.id],
                }));
                setCivilSpecialties(civilData);
                // Mülki ixtisasların toplam kotasını hesapla
                const sum = civilData.reduce((acc, item) => acc + (item.quota || 0), 0);
                setTotalCivilQuota(sum); // BU SATIRI EKLEYİN
            }

        } catch (error) {
            toast.error('İxtisaslar yüklənərkən xəta baş verdi');
        } finally {
            setLoading(false);
        }
    };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        isActive: formData.isActive,
        quota: Number(formData.quota) || 0
      };

      const apiCall = activeTab === 'military'
        ? (editingItem ? adminAPI.updateMilitarySpecialty(editingItem.id, payload) : adminAPI.createMilitarySpecialty(payload))
        : (editingItem ? adminAPI.updateCivilSpecialty(editingItem.id, payload) : adminAPI.createCivilSpecialty(payload));

      const response = await apiCall;

      if (response.data.success) {
        toast.success(editingItem ? 'İxtisas uğurla yeniləndi' : 'İxtisas uğurla əlavə edildi');
        setShowModal(false);
        loadSpecialties();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Xəta baş verdi');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({ name: item.name, isActive: item.isActive, quota: item.quota ?? 0 });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDialog('Bu ixtisası silmək istədiyinizə əminsinizmi? Bu ixtisasa aid bütün asılılıqlar da silinəcək.');
    if (!confirmed) return;
    try {
      const response = activeTab === 'military'
        ? await adminAPI.deleteMilitarySpecialty(id)
        : await adminAPI.deleteCivilSpecialty(id);

      if (response.data.success) {
        toast.success('İxtisas uğurla silindi');
        loadSpecialties();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Xəta baş verdi');
    }
  };

  const openModalForCreate = () => {
    setEditingItem(null);
    setFormData({ name: '', isActive: true, quota: 0 });
    setShowModal(true);
  };

  const currentSpecialties = (activeTab === 'military' ? militarySpecialties : civilSpecialties)
    .filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));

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
          <h1 className="text-3xl font-bold text-mmu-dark mb-2">İxtisas İdarəetməsi</h1>
        </div>
        <button onClick={openModalForCreate} className="btn-primary flex items-center mt-4 sm:mt-0">
          <Plus className="h-4 w-4 mr-2" />
          Yeni İxtisas
        </button>
      </div>
<div className="card p-4 flex items-center mb-6">
    <Shield className="h-8 w-8 text-blue-500 mr-4" />
    <div>
        <p className="text-gray-500">
            Ümumi Kvota Yeri ({activeTab === 'military' ? 'Hərbi' : 'Mülki'})
        </p>
        <p className="text-2xl font-bold">
            {activeTab === 'military' ? totalMilitaryQuota : totalCivilQuota}
        </p>
    </div>
</div>
      <div className="flex space-x-1 mb-6 bg-gray-100 rounded-lg p-1">

        <button onClick={() => setActiveTab('civil')} className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${activeTab === 'civil' ? 'bg-white text-mmu-dark shadow-sm' : 'text-gray-600 hover:text-mmu-dark'}`}>
          <GraduationCap className="inline h-4 w-4 mr-2" />
          Mülki İxtisaslar ({civilSpecialties.length})
        </button>
        <button onClick={() => setActiveTab('military')} className={`flex-1 py-2 px-4 rounded-md font-medium transition-colors ${activeTab === 'military' ? 'bg-white text-mmu-dark shadow-sm' : 'text-gray-600 hover:text-mmu-dark'}`}>
          <Shield className="inline h-4 w-4 mr-2" />
          Hərbi İxtisaslar ({militarySpecialties.length})
        </button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input type="text" placeholder="İxtisas axtar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="input-field pl-10" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Ad</th>
                {activeTab === 'civil' && (
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">A.O. Qoşun Növü</th>
                )}
                {activeTab === 'military' && (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">A.O Mülki İxtisas</th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">A.O. Qoşun Növü</th>
                  </>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Plan Yeri (Kvota)</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Yaradılma Tarixi</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider">Əməliyyatlar</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentSpecialties.map((specialty) => (
                <tr key={specialty.id} className="table-row">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {activeTab === 'military' ? <Shield className="h-5 w-5 text-mmu-dark mr-3" /> : <GraduationCap className="h-5 w-5 text-mmu-dark mr-3" />}
                      <span className="font-medium text-mmu-dark">{specialty.name}</span>
                    </div>
                  </td>
                  {activeTab === 'civil' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-mmu-dark font-medium">
                      {specialty.troopTypeName || 'Seçilməyib'}
                    </td>
                  )}
                  {activeTab === 'military' && (
                    <>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-mmu-dark font-medium">
                        {specialty.civilSpecialtyName || 'Seçilməyib'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-mmu-dark font-medium">
                        {specialty.troopTypeName || 'Seçilməyib'}
                      </td>
                    </>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-mmu-dark font-medium">{specialty.quota ?? 0}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`badge ${specialty.isActive ? 'badge-success' : 'badge-error'}`}>{specialty.isActive ? 'Aktiv' : 'Deaktiv'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(specialty.createdAt).toLocaleDateString('az-AZ')}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex items-center justify-end space-x-2">
                      <button onClick={() => handleEdit(specialty)} className="text-mmu-yellow hover:text-yellow-600"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(specialty.id)} className="text-red-600 hover:text-red-800"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <h3 className="text-lg font-medium text-mmu-dark mb-4">{editingItem ? 'İxtisası Yenilə' : 'Yeni İxtisas Əlavə Et'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-mmu-dark mb-2">İxtisas Adı</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="input-field" placeholder="İxtisas adını daxil edin" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-mmu-dark mb-2">Plan Yeri (Kvota)</label>
                <input type="number" min="0" value={formData.quota} onChange={(e) => setFormData({ ...formData, quota: Number(e.target.value) })} className="input-field" placeholder="Kvotanı daxil edin" required />
              </div>
              <div className="flex items-center">
                <input type="checkbox" id="isActive" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="h-4 w-4 text-mmu-yellow focus:ring-mmu-yellow border-gray-300 rounded" />
                <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">Aktiv</label>
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="btn-outline">Ləğv Et</button>
                <button type="submit" className="btn-primary">{editingItem ? 'Yenilə' : 'Əlavə Et'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSpecialties;