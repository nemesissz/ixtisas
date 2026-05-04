import { CheckCircle } from 'lucide-react';
import React from 'react';
import backgroundImage from '../../images/fon.png';

const FormStep4 = ({ formData, militarySpecialties, civilSpecialties }) => {

  // *** DÜZƏLİŞ BURADADIR ***
  // ID-lərə əsasən ixtisasların adlarını tapırıq
  const selectedMilitaryId = parseInt(formData?.militarySpecialtyId, 10);
  const selectedCivilId = parseInt(formData?.civilSpecialtyId, 10);

  const militaryList = Array.isArray(militarySpecialties) ? militarySpecialties : [];
  const civilList = Array.isArray(civilSpecialties) ? civilSpecialties : [];
  const militarySpecialty = militaryList.find(spec => spec.id === selectedMilitaryId);
  const civilSpecialty = civilList.find(spec => spec.id === selectedCivilId);

  return (
    <div
      className="text-center p-8 min-h-screen bg-white rounded-lg shadow-xl"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6 animate-pulse" />
      
      <p className="text-mmu-dark text-lg mb-6">
        İxtisas seçiminiz uğurla qeydə alındı.
      </p>

      {/* Seçilmiş məlumatları göstərən blok */}
      <div className="text-left bg-gray-50 p-6 rounded-lg border border-gray-200 mb-8 max-w-md mx-auto">
        <h3 className="text-lg font-semibold text-mmu-dark mb-4">İxtisas Seçimləri</h3>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-600">Hərbi İxtisas:</span>
            <span className="font-bold text-mmu-dark">{militarySpecialty?.name || 'Seçilməyib'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Mülki İxtisas:</span>
            <span className="font-bold text-mmu-dark">{civilSpecialty?.name || 'Seçilməyib'}</span>
          </div>
        </div>
      </div>

      {/* Yenidən qeydiyyat yoxdur: hər kursant bir dəfə seçim edə bilər. */}
    </div>
  );
};

export default FormStep4;