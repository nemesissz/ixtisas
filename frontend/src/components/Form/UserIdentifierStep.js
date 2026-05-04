import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, CreditCard, ArrowRight } from 'lucide-react';
import backgroundImage from '../../images/fon.png';
import mmuLogo from '../../images/MMU Logo 3d.png';

const UserIdentifierStep = ({ onSubmit, isLoading }) => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [localError, setLocalError] = useState('');

  const onLocalSubmit = (data) => {
    setLocalError('');
    if (!data.finCode || !data.pagonNo) {
      setLocalError('FinKod və Paqon nömrəsi tələb olunur');
      return;
    }
    onSubmit({ finCode: data.finCode.toUpperCase(), pagonNo: data.pagonNo });
  };

  return (
    <div
      className="space-y-3 "
      style={{
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div>
        <label className="block text-sm font-medium text-mmu-dark mb-1">
          <CreditCard className="inline h-4 w-4 mr-2" />
          FİN
        </label>
        <input
          type="text"
          {...register('finCode', {
            required: 'FinKod tələb olunur',
            pattern: { value: /^[0-9A-Z]{7}$/, message: '7 simvol (rəqəm və böyük hərflər)' }
          })}
          className="input-field"
          placeholder="7C57M7U"
          maxLength={7}
          onChange={(e) => { e.target.value = e.target.value.toUpperCase(); }}
        />
        {errors.finCode && <p className="mt-1 text-sm text-red-600">{errors.finCode.message}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-mmu-dark mb-2">
          <User className="inline h-4 w-4 mr-2" />
          Abituriyentin iş nömrəsi
        </label>
        <input
          type="text"
          {...register('pagonNo', {
            required: 'Abituriyentin iş nömrəsi tələb olunur',
            pattern: { value: /^\d{6}$/, message: 'Yalnız 6 rəqəm' }
          })}
          className="input-field"
          placeholder="000000"
          maxLength={6}
        />
        {errors.pagonNo && <p className="mt-1 text-sm text-red-600">{errors.pagonNo.message}</p>}
      </div>

      {localError && <p className="text-sm text-red-600">{localError}</p>}

      <div className="flex justify-end pt-4">
        <button
          type="button"
          onClick={handleSubmit(onLocalSubmit)}
          disabled={isLoading}
          className="btn-primary flex items-center"
        >
          {isLoading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-mmu-dark mr-2"></div>
          )}
          Növbəti
          <ArrowRight className="h-4 w-4 ml-2" />
        </button>
      </div>
    </div>
  );
};

export default UserIdentifierStep;
