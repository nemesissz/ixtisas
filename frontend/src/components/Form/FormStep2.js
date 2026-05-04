import React from 'react';
import { CheckCircle, ArrowLeft, ArrowRight, User, Shield, GraduationCap } from 'lucide-react';
import backgroundImage from '../../images/fon.png';

const FormStep2 = ({ formData, militarySpecialties, civilSpecialties, onConfirm, onBack }) => {
  const selectedMilitarySpecialty = militarySpecialties.find(
    specialty => specialty.id === parseInt(formData.militarySpecialtyId)
  );
  
  const selectedCivilSpecialty = civilSpecialties.find(
    specialty => specialty.id === parseInt(formData.civilSpecialtyId)
  );

  return (
    <div
      className="space-y-8 min-h-screen"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-mmu-dark mb-2">
          Seçiminizi Təsdiqləyin
        </h2>
        <p className="text-mmu-gray">
          Aşağıdakı məlumatları yoxlayın və təsdiqləyin
        </p>
      </div>

      {/* Confirmation Card */}
      <div className="bg-gradient-to-r from-mmu-yellow to-yellow-400 rounded-xl p-6 shadow-mmu-lg">
        <div className="flex items-center mb-4">
          <CheckCircle className="h-6 w-6 text-mmu-dark mr-2" />
          <h3 className="text-lg font-semibold text-mmu-dark">
            Seçimlərinizi Yoxlayın
          </h3>
        </div>
        
        <div className="space-y-4">
          {/* Personal Information */}
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h4 className="font-semibold text-mmu-dark mb-3 flex items-center">
              <User className="h-4 w-4 mr-2" />
              Şəxsi Məlumatlar
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="font-medium text-gray-600">Paqon No:</span>
                <span className="ml-2 text-mmu-dark">{formData.pagonNo}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">FİN:</span>
                <span className="ml-2 text-mmu-dark">{formData.finCode}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Ad:</span>
                <span className="ml-2 text-mmu-dark">{formData.firstName}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Soyad:</span>
                <span className="ml-2 text-mmu-dark">{formData.lastName}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Ata Adı:</span>
                <span className="ml-2 text-mmu-dark">{formData.fatherName}</span>
              </div>
            </div>
          </div>

          {/* Military Specialty */}
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h4 className="font-semibold text-mmu-dark mb-3 flex items-center">
              <Shield className="h-4 w-4 mr-2" />
              Hərbi İxtisas
            </h4>
            <div className="flex items-center">
              <div className="bg-mmu-dark text-white rounded-full w-8 h-8 flex items-center justify-center mr-3">
                <Shield className="h-4 w-4" />
              </div>
              <span className="text-mmu-dark font-medium">
                {selectedMilitarySpecialty?.name}
              </span>
            </div>
          </div>

          {/* Civil Specialty */}
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h4 className="font-semibold text-mmu-dark mb-3 flex items-center">
              <GraduationCap className="h-4 w-4 mr-2" />
              Mülki İxtisas
            </h4>
            <div className="flex items-center">
              <div className="bg-mmu-dark text-white rounded-full w-8 h-8 flex items-center justify-center mr-3">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="text-mmu-dark font-medium">
                {selectedCivilSpecialty?.name}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Warning Message */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <CheckCircle className="h-5 w-5 text-blue-400 mt-0.5 mr-3" />
          <div>
            <h4 className="text-sm font-medium text-blue-800">
              Əhəmiyyətli Qeyd
            </h4>
            <p className="mt-1 text-sm text-blue-700">
              Seçiminizi təsdiqlədikdən sonra dəyişiklik etmək mümkün olmayacaq. 
              Bütün məlumatları diqqətlə yoxlayın.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onBack}
          className="btn-outline flex items-center"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Geri Qayıt
        </button>
        
        <button
          type="button"
          onClick={onConfirm}
          className="btn-primary flex items-center"
        >
          Təsdiqlə və Davam Et
          <ArrowRight className="h-4 w-4 ml-2" />
        </button>
      </div>
    </div>
  );
};

export default FormStep2;
