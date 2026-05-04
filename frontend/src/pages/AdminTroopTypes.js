import React, { useEffect, useState } from 'react';
import { confirmDialog } from '../components/confirmDialog';
import { adminAPI } from '../services/api';
import { Shield, Plus, Edit, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminTroopTypes = () => {
  const [troopTypes, setTroopTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ name: '', isActive: true, quota: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [totalQuota, setTotalQuota] = useState(0); // BU SATIRI EKLEYİN

  useEffect(() => {
    loadTroopTypes();
  }, []);

  const loadTroopTypes = async () => {
        try {
            setLoading(true);
            const res = await adminAPI.getTroopTypes();
            if (res.data.success) {
                const types = res.data.data;
                setTroopTypes(types);

                // Toplam kotayı hesapla
                const sum = types.reduce((acc, t) => acc + (t.quota || 0), 0);
                setTotalQuota(sum);
            }
        } catch (err) {
            toast.error('Qoşun növləri yüklənərkən xəta baş verdi');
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

      let response;
      if (editingItem) {
        response = await adminAPI.updateTroopType(editingItem.id, payload);
      } else {
        response = await adminAPI.createTroopType(payload);
      }

      if (response.data.success) {
        toast.success(editingItem ? 'Yeniləndi' : 'Əlavə edildi');
        setShowModal(false);
        loadTroopTypes(); // Siyahını yenilə
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Xəta baş verdi');
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmDialog('Silmək istədiyinizə əminsiniz? Bu qoşun növünə aid bütün asılılıqlar da silinəcək.');
    if (!confirmed) return;
    try {
      const res = await adminAPI.deleteTroopType(id);
      if (res.data.success) {
        toast.success('Silindi');
        loadTroopTypes();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Xəta baş verdi');
    }
  };

  const openModalForCreate = () => {
    setEditingItem(null);
    setFormData({ name: '', isActive: true, quota: 0 });
    setShowModal(true);
  };

  const openModalForEdit = (item) => {
    setEditingItem(item);
    setFormData({ name: item.name, isActive: item.isActive, quota: item.quota ?? 0 });
    setShowModal(true);
  };

  const filtered = troopTypes.filter(t => t.name.toLowerCase().includes(searchTerm.toLowerCase()));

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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-mmu-dark">Qoşun Növləri</h1>
        <button className="btn-primary flex items-center" onClick={openModalForCreate}>
          <Plus className="h-4 w-4 mr-2" /> Yeni Qoşun Növü
        </button>
      </div>
<div className="card p-4 flex items-center mb-6">
    <Shield className="h-8 w-8 text-blue-500 mr-4" />
    <div>
        <p className="text-gray-500">Ümumi Kvota Yeri</p>
        <p className="text-2xl font-bold">{totalQuota}</p>
    </div>
</div>
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            className="input-field pl-10"
            placeholder="Qoşun növü axtar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Ad</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Plan Yeri (Kvota)</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider">Əməliyyatlar</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.map((t) => (
                <tr key={t.id} className="table-row">
                  <td className="px-6 py-4 whitespace-nowrap flex items-center">
                    <Shield className="h-5 w-5 text-mmu-dark mr-2" />
                    <span className="font-medium text-mmu-dark">{t.name}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-mmu-dark font-medium">{t.quota ?? 0}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`badge ${t.isActive ? 'badge-success' : 'badge-error'}`}>{t.isActive ? 'Aktiv' : 'Deaktiv'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="text-mmu-yellow hover:text-yellow-600" onClick={() => openModalForEdit(t)}><Edit className="h-4 w-4" /></button>
                      <button className="text-red-600 hover:text-red-800" onClick={() => handleDelete(t.id)}><Trash2 className="h-4 w-4" /></button>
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
            <h3 className="text-lg font-medium text-mmu-dark mb-4">{editingItem ? 'Qoşun Növünü Yenilə' : 'Yeni Qoşun Növü'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-mmu-dark mb-2">Ad</label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-mmu-dark mb-2">Plan Yeri (Kvota)</label>
                <input
                  type="number"
                  min="0"
                  className="input-field"
                  value={formData.quota}
                  onChange={(e) => setFormData({ ...formData, quota: Number(e.target.value) })}
                />
              </div>
              <div className="flex items-center">
                <input
                  id="isActive"
                  type="checkbox"
                  className="h-4 w-4 text-mmu-yellow focus:ring-mmu-yellow border-gray-300 rounded"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                />
                <label htmlFor="isActive" className="ml-2 text-sm">Aktiv</label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" className="btn-outline" onClick={() => setShowModal(false)}>Ləğv Et</button>
                <button type="submit" className="btn-primary">{editingItem ? 'Yenilə' : 'Əlavə Et'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTroopTypes;