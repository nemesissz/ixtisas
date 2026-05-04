import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserCheck } from 'lucide-react';

const StatusPage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [nextStep, setNextStep] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [nextStepText, setNextStepText] = useState('');

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem('current_user');
      if (userRaw) {
        const parsedUser = JSON.parse(userRaw);
        setUser(parsedUser);

        // YENİ MƏNTİQ: Backend-dən gələn hazır bayrağı istifadə edirik
        if (parsedUser.isSelectionComplete) {
          setIsCompleted(true);
        } else {
          setIsCompleted(false);
          let text = '';
          if (!parsedUser.troopTypeId) {
            text = 'Hərbi ixtisas ve Mülki ixtisas seçimi';
          } else if (!parsedUser.militarySpecialtyId) {
            text = 'Hərbi ixtisas seçimi';
          } else if (!parsedUser.civilSpecialtyId) {
            text = 'Mülki ixtisas seçimi';
          }
          setNextStepText(text);
        }
      } else {
        navigate('/');
      }
    } catch (error) { navigate('/'); }
  }, [navigate]);

  const handleContinue = () => {
    // Bu yoxlama əminlik üçün qalır
    if (user && !user.isSelectionComplete) {
      navigate('/form', { state: { user: user, step: 1 } });
    }
  };

  if (!user) return null; 

  return (
    <div className="min-h-screen bg-gradient-to-br from-mmu-light to-white flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-8 md:p-12 text-center">
        {!isCompleted ? (
          <UserCheck className="w-20 h-20 text-mmu-yellow mx-auto mb-6" />
        ) : null}
        <h1 className="text-3xl md:text-4xl font-bold text-gradient mb-4">
          Xoş gəlmisiniz, {user.firstName} {user.lastName}!
        </h1>
        <div className="bg-gray-50 rounded-lg p-6 my-8 border border-gray-200">
          <h2 className="text-xl font-semibold text-mmu-dark mb-3">Sizin Vəziyyətiniz</h2>
          {!isCompleted ? (
            <p className="text-lg text-gray-700">
              Zəhmət olmasa, prosesi tamamlamaq üçün davam edin.
              <br />
              <span className="font-semibold text-mmu-dark mt-2 block">Növbəti addımınız: {nextStepText}</span>
            </p>
          ) : null}
        </div>
        {!isCompleted && (
          <button
            onClick={handleContinue}
            className="w-full md:w-auto bg-mmu-yellow text-mmu-dark font-bold py-3 px-12 rounded-lg hover:bg-mmu-dark hover:text-white transition-all duration-300"
          >
            Prosesə Davam Et
          </button>
        )}
      </div>
    </div>
  );
};

export default StatusPage;
