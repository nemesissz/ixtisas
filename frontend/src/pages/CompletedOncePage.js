import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const CompletedOncePage = () => {
  const [countdown, setCountdown] = useState(10);

  // 10 saniyə geri sayım və avtomatik refresh
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prevCount) => {
        if (prevCount <= 1) {
          clearInterval(timer);
          window.location.reload(); // Səhifəni yenilə
          return 0;
        }
        return prevCount - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  return (
    <div className="min-h-screen bg-gradient-to-br from-mmu-light to-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-8 md:p-12 text-center">
        <ShieldCheck className="w-20 h-20 text-green-500 mx-auto mb-6" />
        <h1 className="text-3xl md:text-4xl font-bold text-gradient mb-4">
          Seçim tamamlandı
        </h1>
        <div className="bg-gray-50 rounded-lg p-6 my-8 border border-gray-200">
          <p className="text-lg text-gray-700">
            Siz artıq ixtisas seçimi prosesini tamamlamısınız.
          </p>
          <p className="text-lg text-mmu-dark font-semibold mt-3">
            Hər kursant yalnız bir dəfə seçim edə bilər.
          </p>
        </div>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
          <p className="text-sm text-blue-800">
            Səhifə {countdown} saniyə sonra avtomatik olaraq yeniləyəcək...
          </p>
          <div className="mt-2 bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-1000 ease-linear"
              style={{width: `${((10 - countdown) / 10) * 100}%`}}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompletedOncePage;