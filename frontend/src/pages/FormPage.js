import React, { useState, useEffect } from 'react';
import { CheckCircle, Shield, GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';
import UserIdentifierStep from '../components/Form/UserIdentifierStep';
import ChoiceBuilderStep from '../components/Form/ChoiceBuilderStep';
import { useNavigate } from 'react-router-dom';
import { submitForm, formAPI } from '../services/api'; 
import { Link } from 'react-router-dom';
import backgroundImage from '../images/fon.png';
import mmuLogo from '../images/MMU Logo 3d.png';
const FormPage = () => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({});
  const [countdown, setCountdown] = useState(10);
  const navigate = useNavigate();

  // Təşəkkür səhifəsində 10 saniyə geri sayım və avtomatik refresh
  useEffect(() => {
    let timer;
    if (step === 3) {
      timer = setInterval(() => {
        setCountdown((prevCount) => {
          if (prevCount <= 1) {
            clearInterval(timer);
            window.location.reload(); // Səhifəni yenilə
            return 0;
          }
          return prevCount - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step]);

  const handleNextStep1 = async (credentials) => {
    setIsLoading(true);
    try {
      const response = await formAPI.identifyUser(credentials);
      if (response.data.success) {
        const user = response.data.data;
        setFormData(user);

        // İstifadəçinin seçim etdiyini yoxlayırıq
        if (user.hasSubmittedPreferences) {
            // Əgər seçim edilibsə, onu xüsusi səhifəyə yönləndiririk
            navigate('/completed');
            toast.error('Bu istifadəçi artıq seçim edib.');
        } else {
            setStep(2);
        }

      } else {
        toast.error(response.data.message || 'İstifadəçi tapılmadı');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'İstifadəçi yoxlanarkən xəta baş verdi');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalSubmit = async (choiceData) => {
    setIsLoading(true);
    try {
      const finalData = { ...formData, ...choiceData };
      await formAPI.submitPreferences(finalData);
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Göndərmə zamanı xəta baş verdi');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return <UserIdentifierStep onSubmit={handleNextStep1} isLoading={isLoading} />;
      case 2:
        return <ChoiceBuilderStep onSubmit={handleFinalSubmit} userData={formData} />;
      case 3:
        return (
          <div className="p-6 text-center">
            <div className="flex items-center justify-center mb-4">
              <CheckCircle className="h-12 w-12 text-green-500" />
            </div>
            <p className="text-mmu-gray mb-4">Seçimləriniz uğurla qeyd olundu.</p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
              <p className="text-sm text-yellow-800">
                Səhifə {countdown} saniyə sonra avtomatik olaraq yenilənəcək...
              </p>
              <div className="mt-2 bg-yellow-200 rounded-full h-2">
                <div 
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-1000 ease-linear"
                  style={{width: `${((10 - countdown) / 10) * 100}%`}}
                ></div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="min-h-screen py-7 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
           <img style={{ height: '10rem' }} src={mmuLogo} alt="MMU 3D" className="h-16" />
          </div>
          <h1 className="text-4xl font-bold text-gradient mb-2">Milli Müdafiə Universiteti</h1>
          <p className="text-xl text-mmu-gray">İxtisas Seçimi Formu</p>
        </div>
        <div className="mb-8">
          <div className="flex items-center justify-center">
            {[1, 2, 3].map((s, idx) => (
              <div key={s} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${step >= s ? 'bg-mmu-yellow text-mmu-dark' : 'bg-gray-300 text-gray-600'}`}>
                  {s < step ? <CheckCircle className="h-5 w-5" /> : idx + 1}
                </div>
                {idx < 2 && (<div className={`w-16 h-1 mx-2 ${step > s ? 'bg-mmu-yellow' : 'bg-gray-300'}`} />)}
              </div>
            ))}
          </div>
          <div className="flex justify-center mt-2"><div className="text-sm text-mmu-gray">Mərhələ {Math.min(step, 3)} / 3</div></div>
        </div>
        <div className=" card p-8 w-full max-w-full mx-auto">{renderStep()}</div>
        <div className="text-center mt-8 text-mmu-gray">
          <p className="text-sm">© {new Date().getFullYear()} Milli Müdafiə Universiteti. Bütün hüquqlar qorunur.</p>
          {/* <p className="mt-2 text-xs"><Link to="/admin/login" className="createWhite text-mmu-gray hover:text-mmu-dark visibility-hidden">Admin Girişi</Link></p> */}
        </div>
      </div>
    </div>
  );
};

export default FormPage;