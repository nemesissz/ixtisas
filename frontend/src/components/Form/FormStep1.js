import React from 'react';
import { User, CreditCard, UserCheck, ArrowRight, Shield } from 'lucide-react';
import backgroundImage from '../../images/fon.png';

const FormStep1 = ({ register, errors, troopTypes = [], militarySpecialties, civilSpecialties, loading, disableTroopType, disableMilitary, disableCivil }) => {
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
        <h2 className="text-2xl font-bold text-mmu-dark mb-2">Şəxsi Məlumatlar</h2>
        <p className="text-mmu-gray">Aşağıdakı məlumatları doldurun və ixtisas seçiminizi edin</p>
      </div>

      {/* Pagon No */}
      <div>
        <label className="block text-sm font-medium text-mmu-dark mb-2">
          <User className="inline h-4 w-4 mr-2" />
          Paqon Nömrəsi *
        </label>
        <input
          type="text"
          {...register('pagonNo', {
            required: 'Paqon nömrəsi tələb olunur',
            pattern: { value: /^\d{4}$/, message: 'Paqon nömrəsi yalnız 4 rəqəmdən ibarət olmalıdır' },
          })}
          className="input-field"
          placeholder="Paqon nömrənizi daxil edin"
          maxLength={4}
        />
        {errors.pagonNo && <p className="mt-1 text-sm text-red-600">{errors.pagonNo.message}</p>}
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <CreditCard className="inline h-4 w-4 mr-2" />
            FİN
          </label>
          <input
            type="text"
            {...register('finCode', {
              required: 'FinKod tələb olunur',
              pattern: { value: /^[0-9A-Z]{7}$/, message: 'FinKod 7 simvolu olmalıdır (rəqəm və böyük hərflər)' },
            })}
            className="input-field"
            placeholder="7C57M7U"
            maxLength={7}
            style={{ textTransform: 'uppercase' }}
            onChange={(e) => {
              e.target.value = e.target.value.toUpperCase();
            }}
          />
          {errors.finCode && <p className="mt-1 text-sm text-red-600">{errors.finCode.message}</p>}
        </div>

        {/* Ad */}
        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <User className="inline h-4 w-4 mr-2" />
            Ad *
          </label>
          <input
            type="text"
            {...register('firstName', { required: 'Ad tələb olunur', minLength: { value: 2, message: 'Ad ən azı 2 simvol olmalıdır' } })}
            className="input-field"
            placeholder="Adınızı daxil edin"
          />
          {errors.firstName && <p className="mt-1 text-sm text-red-600">{errors.firstName.message}</p>}
        </div>

        {/* Soyad */}
        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <User className="inline h-4 w-4 mr-2" />
            Soyad *
          </label>
          <input
            type="text"
            {...register('lastName', { required: 'Soyad tələb olunur', minLength: { value: 2, message: 'Soyad ən azı 2 simvol olmalıdır' } })}
            className="input-field"
            placeholder="Soyadınızı daxil edin"
          />
          {errors.lastName && <p className="mt-1 text-sm text-red-600">{errors.lastName.message}</p>}
        </div>

        {/* Ata Adı */}
        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <UserCheck className="inline h-4 w-4 mr-2" />
            Ata Adı *
          </label>
          <input
            type="text"
            {...register('fatherName', { required: 'Ata adı tələb olunur', minLength: { value: 2, message: 'Ata adı ən azı 2 simvol olmalıdır' } })}
            className="input-field"
            placeholder="Ata adınızı daxil edin"
          />
          {errors.fatherName && <p className="mt-1 text-sm text-red-600">{errors.fatherName.message}</p>}
        </div>

        {/* Qoşun Növü (yalnız mövcuddursa) */}
        {Array.isArray(troopTypes) && troopTypes.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-mmu-dark mb-2">
              <Shield className="inline h-4 w-4 mr-2" />
              Qoşun Növü {disableTroopType ? '' : '*'}
            </label>
            <select
              {...register('troopTypeId', { required: !disableTroopType ? 'Qoşun növü seçilməlidir' : false })}
              className="input-field"
              disabled={disableTroopType}
            >
              <option value="">Qoşun növü seçin</option>
              {troopTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            {errors.troopTypeId && <p className="mt-1 text-sm text-red-600">{errors.troopTypeId.message}</p>}
          </div>
        )}

        {/* Hərbi İxtisas */}
        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <User className="inline h-4 w-4 mr-2" />
            Hərbi İxtisas {disableMilitary ? '' : '*'}
          </label>
          <select
              {...register('militarySpecialtyId', { required: !disableMilitary ? 'Hərbi ixtisas seçilməlidir' : false })}
            className="input-field"
            disabled={disableMilitary}
          >
            <option value="">Hərbi ixtisas seçin</option>
            {militarySpecialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
          {errors.militarySpecialtyId && <p className="mt-1 text-sm text-red-600">{errors.militarySpecialtyId.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-mmu-dark mb-2">
            <User className="inline h-4 w-4 mr-2" />
            Mülki İxtisas {disableCivil ? '' : '*'}
          </label>
          <select
              {...register('civilSpecialtyId', { required: !disableCivil ? 'Orta ixtisas təhsili üzrə ixtisas seçilməlidir' : false })}
            className="input-field"
            disabled={!civilSpecialties.length || disableCivil}
          >
            <option value="">{civilSpecialties.length ? 'Orta ixtisas təhsili üzrə ixtisas seçin' : 'Əvvəlcə hərbi ixtisas seçin'}</option>
            {civilSpecialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
          {errors.civilSpecialtyId && <p className="mt-1 text-sm text-red-600">{errors.civilSpecialtyId.message}</p>}
          {civilSpecialties.length === 0 && (
            <p className="mt-1 text-sm text-gray-500">Orta ixtisas təhsili üzrə ixtisasları görmək üçün əvvəlcə hərbi ixtisas seçin</p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end pt-6 border-t border-gray-200">
        <button type="submit" disabled={loading} className="btn-primary flex items-center">
          {loading ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-mmu-dark mr-2"></div>
          ) : (
            <ArrowRight className="h-4 w-4 mr-2" />
          )}
          Yoxla və Davam Et
        </button>
      </div>
    </div>
  );
};

export default FormStep1;
