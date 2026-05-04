import React from 'react';
import backgroundImage from '../../images/fon.png';

const TroopTypeSelection = ({ troopTypes, selectedId, onSelect, loading }) => {
  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-mmu-yellow mx-auto"></div>
        <p className="mt-2 text-mmu-gray">Qoşun növləri yüklənir...</p>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 min-h-screen"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <h2 className="text-xl font-semibold text-mmu-dark">Qoşun Növü Seçin</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {troopTypes.map((t) => (
          <label key={t.id} className={`border rounded-lg p-4 cursor-pointer flex items-center justify-between ${selectedId === t.id ? 'border-mmu-yellow bg-yellow-50' : 'border-gray-200 hover:border-mmu-yellow'}`}>
            <div>
              <p className="font-medium text-mmu-dark">{t.name}</p>
              {typeof t.quota === 'number' && (
                <p className="text-xs text-gray-500">Kvota: {t.quota}</p>
              )}
            </div>
            <input
              type="radio"
              name="troopTypeId"
              value={t.id}
              checked={selectedId === t.id}
              onChange={() => onSelect(t.id)}
              className="h-4 w-4 text-mmu-yellow"
            />
          </label>
        ))}
      </div>
    </div>
  );
};

export default TroopTypeSelection;
