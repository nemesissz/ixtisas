import React from 'react';
import backgroundImage from '../../images/fon.png';

// data shape: { civilSpecialties: [{ id, name, militarySpecialties: [{ id, name }] }] }
// rankings: { [civilId]: number[] } where array is ordered militarySpecialtyIds
const SpecialtyRanking = ({ data, rankings, setRankings }) => {
  const civilList = data?.civilSpecialties || [];

  const ensureInit = (civilId, defaultIds) => {
    if (!rankings[civilId] || rankings[civilId].length === 0) {
      setRankings(prev => ({ ...prev, [civilId]: defaultIds.slice() }));
    }
  };

  const move = (civilId, index, dir) => {
    setRankings(prev => {
      const arr = (prev[civilId] || []).slice();
      const newIndex = index + dir;
      if (newIndex < 0 || newIndex >= arr.length) return prev;
      const tmp = arr[index];
      arr[index] = arr[newIndex];
      arr[newIndex] = tmp;
      return { ...prev, [civilId]: arr };
    });
  };

  return (
    <div
      className="space-y-6 min-h-screen"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {civilList.map(civil => {
  const milList = Array.isArray(civil.militarySpecialties) ? civil.militarySpecialties : (civil.military || []);
  const defaultIds = milList.map(m => m.id);
        const currentOrder = rankings[civil.id] && rankings[civil.id].length
          ? rankings[civil.id]
          : defaultIds;
        ensureInit(civil.id, defaultIds);

        return (
          <div key={civil.id} className="border rounded-lg p-4">
            <h3 className="font-semibold text-mmu-dark mb-3">
              {civil.name}
            </h3>
            {currentOrder.length === 0 ? (
              <p className="text-sm text-gray-500">Bu Orta ixtisas təhsili üzrə ixtisaslar üçün hərbi ixtisas tapılmadı.</p>
            ) : (
              <ul className="space-y-2">
                {currentOrder.map((milId, idx) => {
                  const mil = milList.find(m => m.id === milId);
                  return (
                    <li key={milId} className="flex items-center justify-between bg-gray-50 rounded-md p-2">
                      <span className="text-mmu-dark text-sm">{idx + 1}. {mil?.name || `ID ${milId}`}</span>
                      <div className="space-x-2">
                        <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => move(civil.id, idx, -1)} disabled={idx === 0}>Yuxarı</button>
                        <button type="button" className="btn-outline px-2 py-1 text-xs" onClick={() => move(civil.id, idx, 1)} disabled={idx === currentOrder.length - 1}>Aşağı</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SpecialtyRanking;
