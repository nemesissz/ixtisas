import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Shield, UserPlus, Trash2, RefreshCw, Lock, Unlock, Check, X, Edit2, Save } from 'lucide-react';
import toast from 'react-hot-toast';

// İnsanların daha rahat anlaması üçün permission meta məlumatları (lokallaşdırılmış)
const permissionMeta = {
	// İstifadəçilər
	'users.view': { label: 'İstifadəçi siyahısına bax', group: 'İstifadəçilər' },
	'users.view_details': { label: 'İstifadəçi detalları', group: 'İstifadəçilər' },
	'users.create': { label: 'İstifadəçi yarat', group: 'İstifadəçilər' },
	'users.update': { label: 'İstifadəçi yenilə', group: 'İstifadəçilər' },
	'users.delete': { label: 'İstifadəçi sil', group: 'İstifadəçilər' },
	'users.export': { label: 'Məlumatları export et', group: 'İstifadəçilər' },
	'users.import': { label: 'İdxal (import)', group: 'İstifadəçilər' },
	'users.edit': { label: 'İstifadəçi redaktə et', group: 'İstifadəçilər' },
	
	// Formlar
	'forms.view': { label: 'Formları görüntülə', group: 'Formlar' },
	'forms.create': { label: 'Form yarat', group: 'Formlar' },
	'forms.edit': { label: 'Form redaktə et', group: 'Formlar' },
	'forms.delete': { label: 'Form sil', group: 'Formlar' },
	'forms.export': { label: 'Form məlumatlarını export et', group: 'Formlar' },
	
	// İxtisaslar
	'specialties.view': { label: 'İxtisaslara bax', group: 'İxtisaslar' },
	'specialties.create': { label: 'İxtisas yarat', group: 'İxtisaslar' },
	'specialties.update': { label: 'İxtisas yenilə', group: 'İxtisaslar' },
	'specialties.delete': { label: 'İxtisas sil', group: 'İxtisaslar' },
	'specialties.edit': { label: 'İxtisas redaktə et', group: 'İxtisaslar' },
	
	// Qoşun Növləri
	'troop_types.view': { label: 'Qoşun növlərinə bax', group: 'Qoşun Növləri' },
	'troop_types.create': { label: 'Qoşun növü yarat', group: 'Qoşun Növləri' },
	'troop_types.edit': { label: 'Qoşun növü redaktə et', group: 'Qoşun Növləri' },
	'troop_types.delete': { label: 'Qoşun növü sil', group: 'Qoşun Növləri' },
	
	// Asılılıqlar
	'dependencies.view': { label: 'Asılılıqlara bax', group: 'Asılılıqlar' },
	'dependencies.create': { label: 'Asılılıq yarat', group: 'Asılılıqlar' },
	'dependencies.edit': { label: 'Asılılıq redaktə et', group: 'Asılılıqlar' },
	'dependencies.delete': { label: 'Asılılıq sil', group: 'Asılılıqlar' },
	
	// Birləşdirilmiş İxtisaslar
	'unified_specialties.view': { label: 'Birləşdirilmiş ixtisaslara bax', group: 'Birləşdirilmiş İxtisaslar' },
	'unified_specialties.create': { label: 'Birləşdirilmiş ixtisas yarat', group: 'Birləşdirilmiş İxtisaslar' },
	'unified_specialties.edit': { label: 'Birləşdirilmiş ixtisas redaktə et', group: 'Birləşdirilmiş İxtisaslar' },
	'unified_specialties.delete': { label: 'Birləşdirilmiş ixtisas sil', group: 'Birləşdirilmiş İxtisaslar' },
	
	// Yerləşdirmə
	'allocation.view': { label: 'Yerləşdirmə nəticələrinə bax', group: 'Yerləşdirmə' },
	'allocation.run': { label: 'Yerləşdirməni işə sal', group: 'Yerləşdirmə' },
	'allocation.export': { label: 'Yerləşdirmə nəticələrini export et', group: 'Yerləşdirmə' },
	
	// Statistikalar
	'statistics.view': { label: 'Statistikaya bax', group: 'Statistika' },
	
	// Admin idarəetməsi
	'admins.view': { label: 'Admin siyahısı', group: 'Adminlər' },
	'admins.create': { label: 'Admin yarat', group: 'Adminlər' },
	'admins.update': { label: 'Admin yenilə', group: 'Adminlər' },
	'admins.edit': { label: 'Admin redaktə et', group: 'Adminlər' },
	'admins.delete': { label: 'Admin sil', group: 'Adminlər' },
	'admins.manage_permissions': { label: 'Admin icazələrini idarə et', group: 'Adminlər' }
};

// Rol adlarını lokallaşdırmaq üçün
const getRoleDisplayName = (role) => {
	const roleNames = {
		'super_admin': 'Super Admin',
		'admin': 'Admin',
		'viewer': 'İzləyici'
	};
	return roleNames[role] || role;
};

// Sadə permission badge komponenti (etiket + hover-da kod)
const PermBadge = ({ name, active, onToggle, disabled }) => {
	const meta = permissionMeta[name] || { label: name, group: 'Digər' };
	return (
		<button
			type="button"
			onClick={() => !disabled && onToggle(name)}
			className={`px-2 py-1 text-xs rounded border mr-2 mb-2 transition-colors whitespace-nowrap ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
			title={`${meta.label} (kod: ${name})`}
		>
			{active ? <Check className="inline h-3 w-3 mr-1"/> : <X className="inline h-3 w-3 mr-1"/>}
			{meta.label}
		</button>
	);
};

const AdminManagement = () => {
	const { user } = useAuth();
	const [loading, setLoading] = useState(true);
	const [admins, setAdmins] = useState([]);
	const [availableRoles, setAvailableRoles] = useState(['viewer', 'super_admin']); // Default fallback
	const [creating, setCreating] = useState(false);
	const [form, setForm] = useState({ username: '', password: '', role: 'viewer' });
	const [savingPerms, setSavingPerms] = useState(false);
	const [permData, setPermData] = useState({ allPermissions: [], rolePermissions: {} });
	const [selectedRole, setSelectedRole] = useState('viewer');
	const [rolePermEdits, setRolePermEdits] = useState(new Set());
	const [showCreate, setShowCreate] = useState(false);
	const [deletingId, setDeletingId] = useState(null);
	const [editingUsername, setEditingUsername] = useState(null);
	const [editingUsernameValue, setEditingUsernameValue] = useState('');

	const isSuper = user?.role === 'super_admin';
	const canManageAdmins = isSuper && (user?.permissions || []).includes('admins.view');

	const load = async () => {
		if (!isSuper) return;
		try {
			setLoading(true);
			const [adminsRes, permsRes, rolesRes] = await Promise.all([
				adminAPI.getAdmins(),
				adminAPI.getPermissionsMatrix(),
				adminAPI.getRoles()
			]);
			if (adminsRes.data.success) setAdmins(adminsRes.data.data || []);
			if (permsRes.data.success) {
				setPermData(permsRes.data.data);
				// Viewer rolunu default seçək
				const rp = permsRes.data.data.rolePermissions['viewer'] || [];
				setRolePermEdits(new Set(rp.map(p => p.name)));
			}
			if (rolesRes.data.success) {
				setAvailableRoles(rolesRes.data.data || ['viewer', 'super_admin']);
			}
		} catch (e) {
			console.error('Load error:', e);
			toast.error('Admin, icazə və ya rol məlumatları yüklənmədi');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const handleCreate = async (e) => {
		e.preventDefault();
		if (!form.username || !form.password) {
			toast.error('İstifadəçi adı və şifrə tələb olunur');
			return;
		}
		try {
			setCreating(true);
			const res = await adminAPI.createAdmin(form);
			if (res.data.success) {
				toast.success('Admin yaradıldı');
				setForm({ username: '', password: '', role: 'viewer' });
				setShowCreate(false);
				load();
			} else toast.error(res.data.message || 'Xəta');
		} catch (err) {
			toast.error(err.response?.data?.message || 'Yaratma zamanı xəta');
		} finally {
			setCreating(false);
		}
	};

	const toggleRolePerm = (perm) => {
		setRolePermEdits(prev => {
			const n = new Set(prev);
			if (n.has(perm)) n.delete(perm); else n.add(perm);
			return n;
		});
	};

	const handleSaveRolePerms = async () => {
		try {
			setSavingPerms(true);
			const res = await adminAPI.updateRolePermissions(selectedRole, Array.from(rolePermEdits));
			if (res.data.success) {
				toast.success('Icazələr yeniləndi');
				load();
			} else toast.error(res.data.message || 'Yenilənmədi');
		} catch (err) {
			toast.error(err.response?.data?.message || 'Yeniləmə zamanı xəta');
		} finally {
			setSavingPerms(false);
		}
	};

	const handleChangeRole = async (id, newRole) => {
		try {
			const res = await adminAPI.updateAdmin(id, { role: newRole });
			if (res.data.success) {
				toast.success('Rol yeniləndi');
				setAdmins(a => a.map(ad => ad.id === id ? { ...ad, role: newRole } : ad));
			} else toast.error(res.data.message || 'Rol yenilənmədi');
		} catch (err) {
			toast.error(err.response?.data?.message || 'Rol dəyişərkən xəta');
		}
	};

	const handleToggleActive = async (id, isActive) => {
		try {
			const res = await adminAPI.updateAdmin(id, { isActive: !isActive });
			if (res.data.success) {
				toast.success('Status yeniləndi');
				setAdmins(a => a.map(ad => ad.id === id ? { ...ad, isActive: !isActive } : ad));
			} else toast.error(res.data.message || 'Status yenilənmədi');
		} catch (err) {
			toast.error(err.response?.data?.message || 'Status dəyişərkən xəta');
		}
	};

	const handleDelete = async (id) => {
		if (!window.confirm('Silinsin?')) return;
		try {
			setDeletingId(id);
			const res = await adminAPI.deleteAdmin(id);
			if (res.data.success) {
				toast.success('Admin silindi');
				setAdmins(a => a.filter(ad => ad.id !== id));
			} else toast.error(res.data.message || 'Silinmədi');
		} catch (err) {
			toast.error(err.response?.data?.message || 'Silinərkən xəta');
		} finally {
			setDeletingId(null);
		}
	};

	const handleSelectRole = (role) => {
		console.log('🔄 Rol seçildi:', role);
		console.log('📋 Mövcud role permissions:', permData.rolePermissions);
		setSelectedRole(role);
		const base = permData.rolePermissions[role] || [];
		console.log('🎯 Bu rol üçün icazələr:', base);
		setRolePermEdits(new Set(base.map(p => p.name)));
	};

	const handleStartEditUsername = (admin) => {
		setEditingUsername(admin.id);
		setEditingUsernameValue(admin.username);
	};

	const handleCancelEditUsername = () => {
		setEditingUsername(null);
		setEditingUsernameValue('');
	};

	const handleSaveUsername = async (id) => {
		if (!editingUsernameValue.trim()) {
			toast.error('İstifadəçi adı boş ola bilməz');
			return;
		}
		try {
			const res = await adminAPI.updateAdmin(id, { username: editingUsernameValue.trim() });
			if (res.data.success) {
				toast.success('İstifadəçi adı yeniləndi');
				setAdmins(a => a.map(ad => ad.id === id ? { ...ad, username: editingUsernameValue.trim() } : ad));
				setEditingUsername(null);
				setEditingUsernameValue('');
			} else {
				toast.error(res.data.message || 'İstifadəçi adı yenilənmədi');
			}
		} catch (err) {
			toast.error(err.response?.data?.message || 'İstifadəçi adı dəyişərkən xəta');
		}
	};

	if (!isSuper) {
		return (
			<div className="p-6">
				<div className="max-w-xl mx-auto bg-red-50 border border-red-200 p-6 rounded">
					<h2 className="text-lg font-semibold text-red-700 mb-2">İcazə yoxdur</h2>
					<p className="text-sm text-red-600">Bu səhifə yalnız super admin üçün nəzərdə tutulub.</p>
				</div>
			</div>
		);
	}

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <Shield className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Admin İdarəetməsi</h1>
          </div>
          <button
            onClick={() => setShowCreate(s => !s)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <UserPlus className="h-4 w-4 mr-2"/>
            {showCreate ? 'Formu Gizlət' : 'Yeni Admin'}
          </button>
        </div>        {showCreate && (
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Yeni Admin Yarat</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">İstifadəçi adı</label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={e => setForm(f => ({...f, username: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Şifrə</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={e => setForm(f => ({...f, password: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                  <select
                    value={form.role}
                    onChange={e => setForm(f => ({...f, role: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  >
                    {availableRoles.map(role => (
                      <option key={role} value={role}>{getRoleDisplayName(role)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Bağla
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {creating ? 'Yaradılır...' : 'Yarat'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Admin List */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Lock className="h-5 w-5 mr-2 text-gray-600" />
              Adminlər
            </h2>
            {loading ? (
              <p className="text-gray-500">Yüklənir...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 font-medium text-gray-700">İstifadəçi</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-700">Rol</th>
                      <th className="text-left py-2 px-3 font-medium text-gray-700">Status</th>
                      <th className="text-right py-2 px-3 font-medium text-gray-700">Əməliyyatlar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map(a => (
                      <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                        <td className="py-2 px-3">
                          <div>
                            {editingUsername === a.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="text"
                                  value={editingUsernameValue}
                                  onChange={e => setEditingUsernameValue(e.target.value)}
                                  className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-blue-500 focus:border-blue-500"
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') handleSaveUsername(a.id);
                                    if (e.key === 'Escape') handleCancelEditUsername();
                                  }}
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleSaveUsername(a.id)}
                                  className="text-green-600 hover:text-green-800 p-1"
                                  title="Yadda saxla"
                                >
                                  <Save className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={handleCancelEditUsername}
                                  className="text-red-600 hover:text-red-800 p-1"
                                  title="Ləğv et"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="font-medium text-gray-900">{a.username}</div>
                                  <div className="text-sm text-gray-500">ID: {a.id}</div>
                                </div>
                                {a.username !== user.username && (
                                  <button
                                    onClick={() => handleStartEditUsername(a)}
                                    className="text-gray-400 hover:text-gray-600 p-1"
                                    title="Adı redaktə et"
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          {a.username === user.username ? (
                            <span className="text-gray-600 text-sm">{getRoleDisplayName(a.role)}</span>
                          ) : (
                            <select
                              value={a.role}
                              onChange={e => handleChangeRole(a.id, e.target.value)}
                              className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-blue-500 focus:border-blue-500"
                            >
                              {availableRoles.map(role => (
                                <option key={role} value={role}>{getRoleDisplayName(role)}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="py-2 px-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            a.isActive 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {a.isActive ? 'Aktiv' : 'Passiv'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <div className="flex justify-end space-x-2">
                            {a.username !== user.username && (
                              <>
                                <button
                                  onClick={() => handleToggleActive(a.id, a.isActive)}
                                  className="text-sm px-3 py-1 border border-gray-300 rounded hover:bg-gray-50 text-gray-700 transition-colors"
                                >
                                  {a.isActive ? 'Deaktiv et' : 'Aktiv et'}
                                </button>
                                <button
                                  disabled={deletingId === a.id}
                                  onClick={() => handleDelete(a.id)}
                                  className="text-sm px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center"
                                >
                                  <Trash2 className="h-3 w-3 mr-1"/>
                                  {deletingId === a.id ? 'Silinir...' : 'Sil'}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {/* Role Permissions */}
          <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Unlock className="h-5 w-5 mr-2 text-gray-600" />
              Rol İcazələri
            </h2>
            <div className="flex space-x-2 mb-4">
              {availableRoles.map(r => (
                <button
                  key={r}
                  onClick={() => handleSelectRole(r)}
                  className={`px-3 py-1 text-sm font-medium rounded-lg transition-colors ${
                    selectedRole === r 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {getRoleDisplayName(r)}
                </button>
              ))}
            </div>
            <div className="space-y-4">
              {(() => {
                // Group permissions
                const grouped = {};
                permData.allPermissions.forEach(p => {
                  const meta = permissionMeta[p.name] || { group: 'Digər', label: p.name };
                  
                  // Admin icazələrini yalnız super_admin üçün göstər
                  if (p.name.startsWith('admins.') && selectedRole !== 'super_admin') {
                    return; // Bu permission-u atlama
                  }
                  
                  if (!grouped[meta.group]) grouped[meta.group] = [];
                  grouped[meta.group].push(p.name);
                });
                return Object.keys(grouped)
                  .filter(group => grouped[group].length > 0) // Boş qrupları filterlə
                  .sort()
                  .map(group => (
                  <div key={group} className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">{group}</h4>
                    <div className="flex flex-wrap gap-2">
                      {grouped[group].sort().map(name => (
                        <PermBadge
                          key={name}
                          name={name}
                          active={rolePermEdits.has(name)}
                          onToggle={toggleRolePerm}
                          disabled={selectedRole === 'super_admin' && name.startsWith('admins.')}
                        />
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={() => handleSelectRole(selectedRole)}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <RefreshCw className="h-4 w-4 mr-2"/>
                Reset
              </button>
              <button
                disabled={savingPerms}
                onClick={handleSaveRolePerms}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {savingPerms ? 'Yadda saxlanır...' : 'Yadda saxla'}
              </button>
            </div>
            {selectedRole === 'super_admin' && (
              <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-700">
                  <strong>Qeyd:</strong> Super admin rolu sistemin ən yüksək roludur. Kritik idarəetmə icazələrini çıxartmaq sistemə girişdə problem yarada bilər.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminManagement;
