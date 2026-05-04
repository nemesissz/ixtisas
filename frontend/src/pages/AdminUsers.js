import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { confirmDialog } from '../components/confirmDialog';
import { adminAPI } from '../services/api';
import { useReactToPrint } from 'react-to-print'; // Bu importu əlavə edin

import {
    Users, Search, Eye, Trash2, Shield, GraduationCap, Calendar, User, FileSpreadsheet,
    ChevronDown, X, Info, Building, Award, Loader2, ArrowRight, Printer, AlertTriangle
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

// Score formatlama köməkçi funksiyası
const formatScore = (score) => {
    if (score === null || score === undefined || score === '') return '';
    const num = typeof score === 'number' ? score : parseFloat(score);
    if (isNaN(num)) return '';
    return num.toFixed(2);
};

const AdminUsers = () => {
    const { user: authUser } = useAuth();
    const permissions = authUser?.permissions || [];
    const isViewer = authUser?.role === 'viewer';
    const has = (perm) => permissions.includes(perm);

    const [decisionLogs, setDecisionLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [pagination, setPagination] = useState({});
    const [selectedUser, setSelectedUser] = useState(null);
    const [showUserModal, setShowUserModal] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [showExportOptions, setShowExportOptions] = useState(false);
    const [militarySpecialties, setMilitarySpecialties] = useState([]);
    const [civilSpecialties, setCivilSpecialties] = useState([]);
    const [selectedMilitarySpecialty, setSelectedMilitarySpecialty] = useState('');
    const [selectedCivilSpecialty, setSelectedCivilSpecialty] = useState('');
    const [importFile, setImportFile] = useState(null);
    const [importLoading, setImportLoading] = useState(false);
    const [selectedTroopType, setSelectedTroopType] = useState(''); // Yeni state əlavə edin
    const [troopTypes, setTroopTypes] = useState([]); // Yeni state əlavə edin
    const exportRef = useRef(null);
    const [unsubmittedCount, setUnsubmittedCount] = useState(0); // BU SATIRI EKLE

    // "Bütün məlumatları sil" funksionallığı üçün
    const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
    const [deleteAllPassword, setDeleteAllPassword] = useState('');
    const [deleteAllLoading, setDeleteAllLoading] = useState(false);
    const printRef = useRef(null);
    const [printLoading, setPrintLoading] = useState(false);
    const groupPreferencesForPrint = (preferences) => {
        if (!preferences || preferences.length === 0) return [];

        const grouped = {};

        preferences.forEach(p => {
            const tId = p.troopTypeId || p.troopTypeName;
            const tName = p.troopTypeName;
            const cId = p.civilSpecialtyId || p.civilSpecialtyName;
            const cName = p.civilSpecialtyName;
            const mName = p.militarySpecialtyName;

            if (!grouped[tId]) {
                grouped[tId] = {
                    id: tId,
                    name: tName,
                    minRank: p.preferenceRank,
                    civilChoices: {}
                };
            }

            if (!grouped[tId].civilChoices[cId]) {
                grouped[tId].civilChoices[cId] = {
                    id: cId,
                    name: cName,
                    minRank: p.preferenceRank,
                    militaryRankings: []
                };
            }

            grouped[tId].civilChoices[cId].militaryRankings.push({
                name: mName,
                rank: p.preferenceRank
            });

            grouped[tId].minRank = Math.min(grouped[tId].minRank, p.preferenceRank);
            grouped[tId].civilChoices[cId].minRank = Math.min(grouped[tId].civilChoices[cId].minRank, p.preferenceRank);
        });

        return Object.values(grouped)
            .sort((a, b) => a.minRank - b.minRank)
            .map(troop => ({
                ...troop,
                civilChoices: Object.values(troop.civilChoices)
                    .sort((a, b) => a.minRank - b.minRank)
                    .map(civil => ({
                        ...civil,
                        militaryRankings: civil.militaryRankings.sort((a, b) => a.rank - b.rank)
                    }))
            }));
    };

    // --- Print Komponenti ---
    const PrintContent = React.forwardRef(({ user, preferences }, ref) => {
        const grouped = groupPreferencesForPrint(preferences);

        // Çap olunduğu cari tarix və saat
        const printDate = new Date().toLocaleDateString("az-AZ");
        const printTime = new Date().toLocaleTimeString("az-AZ", {
            hour: '2-digit',
            minute: '2-digit'
        });

        return (
            <div ref={ref} style={{ display: 'none' }}>
                <div id="printable-content" style={{
                    padding: '10px',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '8pt',
                    lineHeight: '1.1'
                }}>
                    <h1 style={{
                        textAlign: 'center',
                        fontSize: '12pt',
                        fontWeight: 'bold',
                        marginBottom: '8px',
                        marginTop: '0'
                    }}>
                        KURSANTIN İXTİSAS SEÇİM VƏRƏQİ
                    </h1>

                    {/* Kursant Məlumatları - Çap tarixi ilə */}
                    <div style={{
                        border: '1px solid #000',
                        padding: '6px',
                        marginBottom: '8px',
                        fontSize: '8pt',
                        position: 'relative'
                    }}>
                        <p style={{ fontWeight: 'bold', margin: '0 0 3px 0', fontSize: '9pt' }}>
                            Kursant:  {user.firstName} {user.lastName} {user.fatherName}
                        </p>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '7pt',
                            alignItems: 'flex-start'
                        }}>
                            <div style={{ flex: 1 }}>
                                <div>FİN Kod: {user.finCode}</div>
                                <div>Abituriyentin Abituriyentin iş nömrəsi: {user.pagonNo}</div>
                            </div>
                            <div style={{ flex: 1, textAlign: 'center' }}>
                                <div>Topladığı Yekun Bal: {formatScore(user.score)}</div>
                            </div>
                            <div style={{ flex: 1, textAlign: 'right' }}>
                                <div>Sənədin Çap Tarixi: {printDate} {printTime}</div>
                            </div>
                        </div>

                        {/* Kursant imza xətti - AYRI BLOK kimi */}
                        <div style={{
                            textAlign: 'right',
                            marginTop: '15px',
                            paddingTop: '10px',
                            borderTop: '1px solid #000',
                            width: '200px',
                            marginLeft: 'auto',
                            fontSize: '8pt'
                        }}>
                            Kursantın İmzası
                        </div>
                    </div>

                    {grouped.length === 0 ? (
                        <p style={{ textAlign: 'center', padding: '10px 0', fontSize: '8pt' }}>
                            Kursant heç bir seçim etməyib.
                        </p>
                    ) : (
                        <table style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            border: '1px solid #000',
                            fontSize: '7pt',
                            lineHeight: '1.0',
                            marginBottom: '15px'
                        }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f0f0f0' }}>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'center',
                                        width: '30px',
                                        fontWeight: 'bold'
                                    }}> Qoşun növlərinin seçim sırası	</th>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'left',
                                        width: '90px',
                                        fontWeight: 'bold'
                                    }}>QOŞUN NÖVÜ</th>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'center',
                                        width: '30px',
                                        fontWeight: 'bold'
                                    }}>Orta ixtisas təhsili üzrə ixtisası üzrə seçim sırası	</th>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'left',
                                        width: '120px',
                                        fontWeight: 'bold'
                                    }}>Orta ixtisas təhsili üzrə ixtisasları</th>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'center',
                                        width: '30px',
                                        fontWeight: 'bold'
                                    }}>Hərbi Uçot ixtisaslar üzrə seçim sırası	</th>
                                    <th style={{
                                        border: '1px solid #000',
                                        padding: '3px 2px',
                                        textAlign: 'left',
                                        fontWeight: 'bold'
                                    }}>HƏRBİ İXTİSAS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {grouped.map((troop, tIdx) => {
                                    const troopRowSpan = troop.civilChoices.reduce(
                                        (sum, civil) => sum + civil.militaryRankings.length,
                                        0
                                    );
                                    let troopRowCounter = 0;

                                    return troop.civilChoices
                                        .map((civil, cIdx) => {
                                            const civilRowSpan = civil.militaryRankings.length;
                                            let civilRowCounter = 0;

                                            return civil.militaryRankings.map((military, mIdx) => {
                                                const isFirstRowOfTroop = troopRowCounter === 0;
                                                const isFirstRowOfCivil = civilRowCounter === 0;

                                                troopRowCounter++;
                                                civilRowCounter++;

                                                return (
                                                    <tr key={`${troop.id}-${civil.id}-${military.rank}`}>
                                                        {isFirstRowOfTroop && (
                                                            <>
                                                                <td
                                                                    rowSpan={troopRowSpan}
                                                                    style={{
                                                                        border: '1px solid #000',
                                                                        padding: '3px 2px',
                                                                        textAlign: 'center',
                                                                        fontWeight: 'bold',
                                                                        backgroundColor: '#f8f8f8',
                                                                        verticalAlign: 'top'
                                                                    }}
                                                                >
                                                                    {tIdx + 1}
                                                                </td>
                                                                <td
                                                                    rowSpan={troopRowSpan}
                                                                    style={{
                                                                        border: '1px solid #000',
                                                                        padding: '3px 2px',
                                                                        fontWeight: 'bold',
                                                                        backgroundColor: '#f8f8f8',
                                                                        verticalAlign: 'top'
                                                                    }}
                                                                >
                                                                    {troop.name}
                                                                </td>
                                                            </>
                                                        )}

                                                        {isFirstRowOfCivil && (
                                                            <>
                                                                <td
                                                                    rowSpan={civilRowSpan}
                                                                    style={{
                                                                        border: '1px solid #000',
                                                                        padding: '3px 2px',
                                                                        textAlign: 'center',
                                                                        fontWeight: 'bold',
                                                                        verticalAlign: 'top'
                                                                    }}
                                                                >
                                                                    {cIdx + 1}
                                                                </td>
                                                                <td
                                                                    rowSpan={civilRowSpan}
                                                                    style={{
                                                                        border: '1px solid #000',
                                                                        padding: '3px 2px',
                                                                        verticalAlign: 'top'
                                                                    }}
                                                                >
                                                                    {civil.name}
                                                                </td>
                                                            </>
                                                        )}

                                                        <td style={{
                                                            border: '1px solid #000',
                                                            padding: '3px 2px',
                                                            textAlign: 'center',
                                                            fontWeight: 'bold'
                                                        }}>
                                                            {mIdx + 1}
                                                        </td>
                                                        <td style={{
                                                            border: '1px solid #000',
                                                            padding: '3px 2px'
                                                        }}>
                                                            {military.name}
                                                        </td>
                                                    </tr>
                                                );
                                            });
                                        })
                                        .flat();
                                })}
                            </tbody>
                        </table>
                    )}

                    {/* İmza hissəsi - YENİLƏNİB */}
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-end',
                        marginTop: '30px',
                        pageBreakInside: 'avoid'
                    }}>
                        {/* Sol tərəf - Kursant imzası */}
                        <div style={{
                            width: '45%',
                            textAlign: 'center'
                        }}>
                            <div style={{
                                borderTop: '1px solid #000',
                                width: '650px',
                                margin: '0 auto',
                                paddingTop: '4px',
                                marginBottom: '5px'
                            }}></div>
                            <div style={{
                                fontSize: '8pt',
                                fontWeight: 'bold'
                            }}>
                                Yuxarıdakı seçimlərin mənə aid olduğunu öz imzamla  təsdiq edirəm.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    });

    // --- Print Handler ---
    const handlePrint = async () => {
        if (!printRef.current) {
            toast.error('Çap üçün məzmun tapılmadı');
            return;
        }

        if (!selectedUser) {
            toast.error('İstifadəçi məlumatları tapılmadı');
            return;
        }

        const printContent = printRef.current.innerHTML;
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            toast.error('Popup bloklanıb. Zəhmət olmasa popup-lara icazə verin.');
            return;
        }

        printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Kursant İxtisas Seçimi - ${selectedUser?.finCode || ''}</title>
            <style>
                @page {
                    size: A4 landscape;
                    margin: 8mm 5mm;
                    /* Browser default header və footer-ləri gizlət */
                    @top-left { content: none; }
                    @top-center { content: none; }
                    @top-right { content: none; }
                    @bottom-left { content: none; }
                    @bottom-center { content: none; }
                    @bottom-right { content: none; }
                }
                
                /* Print zamanı browser default məlumatları gizlət */
                @media print {
                    @page {
                        margin: 8mm 5mm !important;
                    }
                    
                    /* Browser default headers və footers üçün */
                    html, body {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                }
                body {
                    margin: 0;
                    padding: 5px 8px;
                    font-family: Arial, sans-serif;
                    font-size: 8pt;
                    line-height: 1.1;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                    height: 100%;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 5px 0 10px 0;
                    font-size: 7pt;
                    line-height: 1.0;
                }
                th, td {
                    border: 1px solid #000;
                    padding: 2px 3px;
                    text-align: left;
                }
                th {
                    background-color: #f0f0f0;
                    font-weight: bold;
                    padding: 3px 2px;
                }
                #printable-content {
                    page-break-inside: avoid;
                    break-inside: avoid;
                }
                table {
                    page-break-inside: avoid;
                    break-inside: avoid;
                }
                
                /* Sütun enləri */
                th:nth-child(1), td:nth-child(1) { 
                    width: 30px; 
                    text-align: center;
                }
                th:nth-child(2), td:nth-child(2) { 
                    width: 90px; 
                }
                th:nth-child(3), td:nth-child(3) { 
                    width: 30px; 
                    text-align: center;
                }
                th:nth-child(4), td:nth-child(4) { 
                    width: 120px; 
                }
                th:nth-child(5), td:nth-child(5) { 
                    width: 30px; 
                    text-align: center;
                }
                th:nth-child(6), td:nth-child(6) { 
                    /* Qalan bütün yer */
                }
            </style>
        </head>
        <body>
            ${printContent}
        </body>
        </html>
    `);

        printWindow.document.close();

        setTimeout(() => {
            printWindow.print();
            
            // Çap etdikdən sonra statusu yenilə
            setTimeout(async () => {
                try {
                    console.log('Marking material as printed for user:', selectedUser.id);
                    const response = await adminAPI.markMaterialPrinted(selectedUser.id);
                    console.log('Mark material printed response:', response.data);
                    
                    toast.success('Material çap statusu yeniləndi');
                    
                    // İstifadəçilər siyahısını yenilə
                    console.log('Reloading users...');
                    loadUsers();
                } catch (error) {
                    console.error('Error marking material as printed:', error);
                    toast.error('Çap statusu yenilənərkən xəta baş verdi');
                }
                
                printWindow.close();
            }, 1000);
        }, 500);
    };
    // Boş template yükləmə funksiyası
// Frontend-də boş template yükləmə funksiyasını yeniləyin
const downloadEmptyTemplate = () => {
    const templateData = [
        {
            'FİN Kod': '7MB4XY1',
            'Abituriyentin iş nömrəsi': '123456',
            'Ad': 'Əli',
            'Soyad': 'Hüseynov',
            'Atasının adı': 'Vəli',
            'Kollec': 'Hərbi Kollec',
            'Topladığı Bal': '85.5',
            'Riyaziyyat Balı': '90.0',
            'İngilis Dili Balı': '78.0',
            'Azərbaycan Dili Balı': '82.5',
            'Qoşun növü': 'Quru Qoşunları'
        },
        {
            'FİN Kod': '8NC5YZ2', 
            'Abituriyentin iş nömrəsi': '654321',
            'Ad': 'Aygün',
            'Soyad': 'Məmmədova',
            'Atasının adı': 'Rəşid',
            'Kollec': 'Hərbi Kollec',
            'Topladığı Bal': '92.0',
            'Riyaziyyat Balı': '88.5',
            'İngilis Dili Balı': '80.0',
            'Azərbaycan Dili Balı': '85.0',
            'Qoşun növü': 'Hərbi Hava Qüvvələri'
        }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'İstifadəçi Şablon');

    // Column widths
    ws['!cols'] = [
        { width: 15 }, // FİN Kod
        { width: 15 }, // Abituriyentin iş nömrəsi
        { width: 15 }, // Ad
        { width: 15 }, // Soyad
        { width: 15 }, // Atasının adı
        { width: 20 }, // Kollec
        { width: 12 }, // Topladığı Bal
        { width: 12 }, // Riyaziyyat Balı
        { width: 12 }, // İngilis Dili Balı
        { width: 12 }, // Azərbaycan Dili Balı
        { width: 25 }  // Qoşun növü
    ];

    XLSX.writeFile(wb, `Istifadeci_Import_Shablon_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('İmport şablonu yükləndi');
};

    // Bütün istifadəçi məlumatlarını silmək funksiyası
    const handleDeleteAllUsers = async () => {
        if (!deleteAllPassword) {
            toast.error('Zəhmət olmasa parolu daxil edin');
            return;
        }

        const confirmed = await confirmDialog(
            'Bu əməliyyat BÜTÜN istifadəçi məlumatlarını, seçimlərini və təyinatlarını siləcək və geri qaytarıla bilməyəcək! Davam etmək üçün Admin parolunuzu yoxlayın.'
        );

        if (!confirmed) return;

        try {
            setDeleteAllLoading(true);
            // KÖHNƏ: const response = await adminAPI.deleteAllUsers(); 

            // YENİ: Parolu göndəririk
            const response = await adminAPI.verifyAndDeleteAllUsers(deleteAllPassword);

            if (response.data?.success) {
                toast.success('Bütün istifadəçi məlumatları uğurla silindi');
                setShowDeleteAllModal(false);
                setDeleteAllPassword('');
                loadUsers(); // Listi yenilə
            } else {
                toast.error(response.data?.message || 'Silinmə əməliyyatı uğursuz');
            }
        } catch (error) {
            console.error('Delete all users error:', error);
            // Əgər 401 (Unauthorized) xətası gəlirsə, bu o deməkdir ki, parol yanlışdır
            const errorMessage = error.response?.data?.message === 'Yanlış parol. Əməliyyatı yerinə yetirmək üçün admin parolu tələb olunur.'
                ? 'Yanlış Admin Parolu! Əməliyyat ləğv edildi.'
                : error.response?.data?.message || 'Silinmə zamanı xəta baş verdi';

            toast.error(errorMessage);
        } finally {
            setDeleteAllLoading(false);
        }
    };

    useEffect(() => {
        loadSpecialties();
        loadTroopTypes(); // Yeni funksiyanı çağırın
        const handleClickOutside = (event) => {
            if (exportRef.current && !exportRef.current.contains(event.target)) {
                setShowExportOptions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        loadUsers();
    }, [currentPage, searchTerm]);

    const handleResetAllPreferences = async () => {
        const confirmed = await confirmDialog('Bütün istifadəçilərin seçimlərini sıfırlamaq istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.');
        if (!confirmed) return;
        try {
            const response = await adminAPI.resetAllPreferences();
            if (response.data.success) {
                toast.success('Bütün seçimlər uğurla sıfırlandı.');
                loadUsers(); // İstifadəçi siyahısını yeniləyin
            }
        } catch (error) {
            console.error('Error resetting all preferences:', error);
            toast.error(error.response?.data?.message || 'Bütün seçimlər sıfırlanarkən xəta baş verdi');
        }
    };

    const getDecisionReason = (status) => {
        switch (status) {
            case 'SUCCESS':
                return 'Uğurlu (Kvotalar mövcud idi)';
            case 'FAIL_TROOP_QUOTA':
                return 'Uğursuz: Qoşun Növü Kvotası Dolu idi';
            case 'FAIL_CIVIL_QUOTA':
                return 'Uğursuz: Orta ixtisas təhsili üzrə ixtisası kvotası dolu idi';
            case 'FAIL_MILITARY_QUOTA':
                return 'Uğursuz: Hərbi Uçot ixtisası Kvotası Dolu idi';
            default:
                return status;
        }
    };

    const handleViewUserLogs = async (userId) => {
        setDecisionLogs([]);
        setLogsLoading(true);
        try {
            const response = await adminAPI.getUserDecisionLogs(userId);
            if (response.data.success) {
                setDecisionLogs(response.data.data);
                toast.success("Qərar qeydləri uğurla yükləndi.");
            } else {
                toast.error("Qərar qeydləri tapılmadı.");
            }
        } catch (error) {
            console.error('Error fetching decision logs:', error);
            toast.error("Qərar qeydləri yüklənərkən xəta baş verdi.");
        } finally {
            setLogsLoading(false);
        }
    };

    const loadUsers = async () => {
        try {
            setLoading(true);
            const response = await adminAPI.getForms({ page: currentPage, limit: 10, search: searchTerm });
            if (response.data.success) {
                console.log('API Response full:', response.data);

                // Backend-də artıq düzgün sıralanır, frontend-də əlavə sıralama lazım deyil
                const sortedUsers = response.data.data.users;

                // Debug: İlk istifadəçinin ID-lərini yoxlayaq
                if (sortedUsers.length > 0) {
                    console.log('First user IDs:', {
                        assignedTroopTypeId: sortedUsers[0].assignedTroopTypeId,
                        assignedMilitarySpecialtyId: sortedUsers[0].assignedMilitarySpecialtyId,
                        assignedCivilSpecialtyId: sortedUsers[0].assignedCivilSpecialtyId,
                        troopType: sortedUsers[0].troopType,
                        troopTypeName: sortedUsers[0].troopTypeName
                    });
                }

                // Debug: İlk istifadəçinin məlumatlarını yoxla
                if (sortedUsers.length > 0) {
                    console.log('First user debug:', {
                        id: sortedUsers[0].id,
                        name: sortedUsers[0].firstName,
                        assignedTroopTypeId: sortedUsers[0].assignedTroopTypeId,
                        troopType: sortedUsers[0].troopType,
                        assignedTroopTypeName: sortedUsers[0].assignedTroopTypeName,
                        troopTypeName: sortedUsers[0].troopTypeName,
                        allFields: Object.keys(sortedUsers[0])
                    });
                }

                setUsers(sortedUsers);
                setPagination(response.data.data.pagination);
                setTotalPages(response.data.data.pagination.pages);
                setUnsubmittedCount(response.data.data.unsubmittedCount);
            }
        } catch (error) {
            console.error('Error loading users:', error);
            toast.error('İstifadəçilər yüklənərkən xəta baş verdi');
        } finally {
            setLoading(false);
        }
    };

    const loadSpecialties = async () => {
        try {
            const [militaryResponse, civilResponse] = await Promise.all([
                adminAPI.getMilitarySpecialties(),
                adminAPI.getCivilSpecialties()
            ]);
            if (militaryResponse.data.success) setMilitarySpecialties(militaryResponse.data.data);
            if (civilResponse.data.success) setCivilSpecialties(civilResponse.data.data);
        } catch (error) {
            console.error('Error loading specialties:', error);
        }
    };
    const loadTroopTypes = async () => {
        try {
            const response = await adminAPI.getTroopTypes();
            if (response.data.success) setTroopTypes(response.data.data);
        } catch (error) {
            console.error('Error loading troop types:', error);
        }
    };
    const formatDate = (dateString) => {
        if (!dateString) return 'Təyin edilməyib';
        return new Intl.DateTimeFormat('az-AZ', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit'
        }).format(new Date(dateString));
    };

    const handleExportExcel = async (type) => {
        try {
            setExportLoading(true);
            setShowExportOptions(false);

            let allUsers = [];
            let filteredUsers = [];
            let response;
            let specialtyName = '';

            if (type === 'all_detailed') {
                response = await adminAPI.exportAllUsers();
                if (!response.data.success || !response.data.data.length) {
                    toast.error('Export ediləcək məlumat yoxdur');
                    return;
                }
                allUsers = response.data.data;
                filteredUsers = allUsers;
            } else if (type === 'troop' && selectedTroopType) {
                response = await adminAPI.getUsersByTroopType(parseInt(selectedTroopType));
                if (response.data.success) filteredUsers = response.data.data;
                specialtyName = troopTypes.find(t => t.id === parseInt(selectedTroopType))?.name;
            } else if (type === 'military' && selectedMilitarySpecialty) {
                response = await adminAPI.getUsersByMilitarySpecialty(parseInt(selectedMilitarySpecialty)); // Artıq endpoint mövcuddur
                if (response.data.success) filteredUsers = response.data.data;
                specialtyName = militarySpecialties.find(s => s.id === parseInt(selectedMilitarySpecialty))?.name;
            } else if (type === 'civil' && selectedCivilSpecialty) {
                response = await adminAPI.getUsersByCivilSpecialty(parseInt(selectedCivilSpecialty), { troopTypeId: selectedTroopType });
                if (response.data.success) filteredUsers = response.data.data;
                specialtyName = civilSpecialties.find(s => s.id === parseInt(selectedCivilSpecialty))?.name;
            } else {
                toast.info('Zəhmət olmasa ixtisas seçin.');
                return;
            }

            if (!filteredUsers.length) {
                toast.error('Export ediləcək məlumat yoxdur');
                return;
            }

            // Filtrlənmiş exportlar üçün əsas məlumatları yükləyib, filtrləyirik
            if (type !== 'all_detailed') {
                const fullResponse = await adminAPI.exportAllUsers();
                if (fullResponse.data.success) {
                    allUsers = fullResponse.data.data;
                } else {
                    toast.error('Export üçün əsas məlumatlar yüklənərkən xəta baş verdi.');
                    return;
                }

                const filteredUserIds = new Set(filteredUsers.map(u => u.id));
                filteredUsers = allUsers.filter(u => filteredUserIds.has(u.id));
            }

            // Kursant seçimlərini qruplaşdırma və formatlama (bütün export tipləri üçün)
            const excelData = filteredUsers.map((user, index) => {
                const formattedScore = formatScore(user.score);
                const formattedMathScore = formatScore(user.mathScore);

                const groupedPreferences = user.preferences.reduce((acc, pref) => {
                    const key = `${pref.troopTypeId}-${pref.civilSpecialtyId}`;
                    if (!acc[key]) {
                        acc[key] = {
                            troopTypeName: pref.troopTypeName,
                            civilSpecialtyName: pref.civilSpecialtyName,
                            preferences: [],
                            minRank: pref.preferenceRank
                        };
                    }
                    acc[key].preferences.push(pref);
                    acc[key].minRank = Math.min(acc[key].minRank, pref.preferenceRank);
                    return acc;
                }, {});

                let preferenceString = '';
                const orderedGroups = Object.values(groupedPreferences)
                    .sort((a, b) => a.minRank - b.minRank);

                let mainGroupIndex = 0;

                orderedGroups.forEach((group) => {
                    mainGroupIndex++;
                    group.preferences.sort((a, b) => a.preferenceRank - b.preferenceRank);

                    group.preferences.forEach((pref, subIndex) => {
                        const subGroupIndex = subIndex + 1;
                        const line = `${pref.preferenceRank}. ${pref.troopTypeName} → ${pref.civilSpecialtyName} → ${pref.militarySpecialtyName}`;
                        preferenceString += (preferenceString ? '\n' : '') + line;
                    });
                });

                const assignedTroopName = getTroopTypeName(user.assignedTroopTypeId) || user.assignedTroopTypeName || user.troopTypeName || 'Təyin edilməyib';
                const assignedCivilName = getCivilSpecialtyName(user.assignedCivilSpecialtyId) || user.assignedCivilSpecialtyName || user.civilSpecialtyName || 'Təyin edilməyib';
                const assignedMilitaryName = getMilitarySpecialtyName(user.assignedMilitarySpecialtyId) || user.assignedMilitarySpecialtyName || user.militarySpecialtyName || 'Təyin edilməyib';

                return ({
                    'Sıra №': index + 1, 'Soyadı': user.lastName, 'Adı': user.firstName,
                    'Atasının adı': user.fatherName, 'FİN Kod': user.finCode, 'Abituriyentin iş nömrəsi': user.pagonNo,
                    'Topladığı Bal': formattedScore,
                    'Riyaziyyat Balı': formattedMathScore,
                    'İngilis Dili Balı': formatScore(user.englishScore) || '0.00',
                    'Azərbaycan Dili Balı': formatScore(user.azerbaijaniScore) || '0.00',
                    'TƏYİN EDİLDİYİ ORTA İXTİSAS TƏHSİLİ': assignedCivilName,
                    'TƏYİN EDİLDİYİ HƏRBİ UÇOT İXTİSASI': assignedMilitaryName,
                    'KURSANTIN SEÇİMLƏRİ (prioritetlə)': preferenceString,
                    'Qeydiyyat Tarixi': formatDate(user.createdAt),
                });
            });

            // Excel faylını yaratma
            const workbook = XLSX.utils.book_new();
            const worksheet = XLSX.utils.json_to_sheet(excelData);

            worksheet['!cols'] = [
                { wch: 5 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 10 }, { wch: 10 },
                { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 25 }, { wch: 25 },
                { wch: 50 }, { wch: 20 }
            ];

            Object.keys(worksheet).forEach(cell => {
                if (cell.startsWith('N')) {
                    if (worksheet[cell].v) worksheet[cell].s = { alignment: { wrapText: true } };
                }
            });

            // XƏTANIN HƏLLİ: Sheet adını qısaltmaq
            const maxNameLength = 15;
            const safeSpecialtyName = specialtyName
                ? specialtyName.substring(0, maxNameLength).trim()
                : type;

            const fileNameSuffix = type === 'all_detailed' ? 'detalli' : `${safeSpecialtyName}_filter`;

            let sheetName = `Kursantlar ${fileNameSuffix}`;
            // 31 simvol limitini aşarsa, qısalt
            if (sheetName.length > 31) {
                sheetName = sheetName.substring(0, 31);
            }

            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
            XLSX.writeFile(workbook, `kursantlar_${fileNameSuffix}_${new Date().toISOString().split('T')[0]}.xlsx`);

            toast.success(`${filteredUsers.length} kursantın detallı məlumatı export edildi`);
            setSelectedMilitarySpecialty('');
            setSelectedCivilSpecialty('');

        } catch (error) {
            console.error('Error exporting data:', error);
            // Əgər AxiosError xətası hələ də davam edirsə, server tərəfdə daha dərin bir problem ola bilər.
            toast.error(error.response?.data?.message || 'Export zamanı xəta baş verdi. (Axios xətası ehtimalı)');
        } finally {
            setExportLoading(false);
        }
    };

    const handleViewUser = async (userId) => {
        try {
            setShowUserModal(true);
            setModalLoading(true);
            setDecisionLogs([]); // Qeydləri təmizlə
            const response = await adminAPI.getUserDetails(userId);
            if (response.data.success) {
                setSelectedUser(response.data.data);
            } else {
                toast.error('İstifadəçi məlumatları tapılmadı.');
                setShowUserModal(false);
            }
        } catch (error) {
            console.error('Error fetching user details:', error);
            toast.error('Məlumatlar yüklənərkən xəta baş verdi.');
            setShowUserModal(false);
        } finally {
            setModalLoading(false);
        }
    };

    const handleDeleteUser = async (userId) => {
        const confirmed = await confirmDialog('Bu istifadəçini silmək istədiyinizdən əminsiniz?');
        if (!confirmed) return;
        try {
            const response = await adminAPI.deleteUser(userId);
            if (response.data.success) {
                toast.success('İstifadəçi uğurla silindi');
                loadUsers();
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            toast.error(error.response?.data?.message || 'İstifadəçi silinərkən xəta baş verdi');
        }
    };
    const handleDeleteUserPreferences = async (userId) => {
        const confirmed = await confirmDialog('Bu istifadəçinin seçimlərini sıfırlamaq istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.');
        if (!confirmed) return;
        try {
            // Backend'deki yeni API rotasını çağır
            const response = await adminAPI.resetUserPreferences(userId);
            if (response.data.success) {
                toast.success('İstifadəçinin seçimləri uğurla sıfırlandı');
                setShowUserModal(false); // Modalı kapat
                loadUsers(); // Kullanıcı listesini yenile
            }
        } catch (error) {
            console.error('Error resetting user preferences:', error);
            toast.error(error.response?.data?.message || 'Seçimlər sıfırlanarkən xəta baş verdi');
        }
    };
    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1);
    };

    // ID-ni ada çevirən funksiyalar
    const getTroopTypeName = (assignedTroopTypeId) => {
        if (!assignedTroopTypeId) return null;
        const troopType = troopTypes.find(t => t.id === assignedTroopTypeId);
        return troopType?.name || null;
    };

    const getMilitarySpecialtyName = (assignedMilitarySpecialtyId) => {
        if (!assignedMilitarySpecialtyId) return null;
        const specialty = militarySpecialties.find(s => s.id === assignedMilitarySpecialtyId);
        return specialty?.name || null;
    };

    const getCivilSpecialtyName = (assignedCivilSpecialtyId) => {
        if (!assignedCivilSpecialtyId) return null;
        const specialty = civilSpecialties.find(s => s.id === assignedCivilSpecialtyId);
        return specialty?.name || null;
    };

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const renderPagination = () => {
        const pages = [];
        const maxVisiblePages = 7; // Göstəriləcək maksimum səhifə sayı
        const halfVisible = Math.floor(maxVisiblePages / 2);

        let startPage = Math.max(1, currentPage - halfVisible);
        let endPage = Math.min(totalPages, currentPage + halfVisible);

        // Əgər sağda az yer qalıbsa, soldan əlavə et
        if (endPage - startPage < maxVisiblePages - 1) {
            if (startPage === 1) {
                endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
            } else if (endPage === totalPages) {
                startPage = Math.max(1, endPage - maxVisiblePages + 1);
            }
        }

        // İlk səhifə
        if (startPage > 1) {
            pages.push(
                <button
                    key={1}
                    onClick={() => handlePageChange(1)}
                    className="px-3 py-1 mx-1 rounded bg-gray-200 text-gray-700 hover:bg-gray-300"
                >
                    1
                </button>
            );

            if (startPage > 2) {
                pages.push(
                    <span key="start-ellipsis" className="px-3 py-1 mx-1 text-gray-500">
                        ...
                    </span>
                );
            }
        }

        // Orta səhifələr
        for (let i = startPage; i <= endPage; i++) {
            pages.push(
                <button
                    key={i}
                    onClick={() => handlePageChange(i)}
                    className={`px-3 py-1 mx-1 rounded ${
                        currentPage === i 
                            ? 'bg-blue-600 text-white' 
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                >
                    {i}
                </button>
            );
        }

        // Son səhifə
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                pages.push(
                    <span key="end-ellipsis" className="px-3 py-1 mx-1 text-gray-500">
                        ...
                    </span>
                );
            }

            pages.push(
                <button
                    key={totalPages}
                    onClick={() => handlePageChange(totalPages)}
                    className="px-3 py-1 mx-1 rounded bg-gray-200 text-gray-700 hover:bg-gray-300"
                >
                    {totalPages}
                </button>
            );
        }

        return pages;
    };

    const InfoField = ({ icon, label, value }) => (
        <div>
            <label className="flex items-center text-xs font-semibold text-gray-500 uppercase">
                {React.createElement(icon, { className: "h-4 w-4 mr-2" })}
                {label}
            </label>
            <p className="mt-1 text-sm font-medium text-gray-900">{value || 'Təyin edilməyib'}</p>
        </div>
    );

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center space-x-3">
                        <Users className="h-8 w-8 text-blue-600" />
                        <h1 className="text-3xl font-bold text-gray-900">İstifadəçi İdarəsi</h1>
                    </div>
                    <div className="flex items-center gap-4">
                        {!isViewer && has('users.update') && (
                        <button
                            onClick={handleResetAllPreferences}
                            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                            title="Bütün istifadəçilərin seçimlərini sıfırla"
                        >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Bütün Seçimləri Sıfırla
                        </button>) }
                        {!isViewer && has('users.delete') && (
                        <button
                            onClick={() => setShowDeleteAllModal(true)}
                            className="flex items-center px-4 py-2 bg-red-800 text-white rounded-lg hover:bg-red-900 transition-colors"
                            title="Bütün istifadəçi məlumatlarını sil"
                        >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Bütün Məlumatları Sil
                        </button>) }
                        <div className="relative" ref={exportRef}>
                            <button
                                onClick={() => setShowExportOptions(!showExportOptions)}
                                disabled={exportLoading}
                                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                            >
                                {exportLoading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div> : <FileSpreadsheet className="h-4 w-4 mr-2" />}
                                Excel Export
                                <ChevronDown className="h-4 w-4 ml-2" />
                            </button>
                            {showExportOptions && (
                                <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                                    <div className="p-4">
                                        <h3 className="text-sm font-semibold text-gray-900 mb-3">Export Seçimləri</h3>
                                        <button
                                            onClick={() => handleExportExcel('all_detailed')}
                                            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md mb-2 font-semibold"
                                        >
                                            Bütün kursantları (detallı) export et
                                        </button>
                                        <div className="border-t my-2"></div>
                                        <div className="mb-3">
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Qoşun Növünə görə:</label>
                                            <select
                                                value={selectedTroopType}
                                                onChange={(e) => {
                                                    setSelectedTroopType(e.target.value);
                                                    setSelectedCivilSpecialty('');
                                                }}
                                                className="w-full text-sm border border-gray-300 rounded-md px-2 py-1"
                                            >
                                                <option value="">Hamısı</option>
                                                {troopTypes.map((t) => (
                                                    <option key={t.id} value={t.id}>{t.name}</option>
                                                ))}
                                            </select>
                                            {selectedTroopType && (
                                                <button onClick={() => handleExportExcel('troop')} className="w-full mt-1 text-left px-2 py-1 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md">
                                                    Bu qoşun növünü export et
                                                </button>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Orta ixtisas təhsili üzrə ixtisasına görə:</label>
                                            <select
                                                value={selectedCivilSpecialty}
                                                onChange={(e) => setSelectedCivilSpecialty(e.target.value)}
                                                className="w-full text-sm border border-gray-300 rounded-md px-2 py-1"
                                            >
                                                <option value="">Seçin...</option>
                                                {civilSpecialties.map((specialty) => (<option key={specialty.id} value={specialty.id}>{specialty.name}</option>))}
                                            </select>
                                            {selectedCivilSpecialty && <button onClick={() => handleExportExcel('civil')} className="w-full mt-1 text-left px-2 py-1 text-xs bg-green-50 text-green-700 hover:bg-green-100 rounded-md">Bu ixtisası export et</button>}
                                        </div>
                                        <div className="mb-3">
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Hərbi Uçot İxtisasa görə:</label>
                                            <select
                                                value={selectedMilitarySpecialty}
                                                onChange={(e) => setSelectedMilitarySpecialty(e.target.value)}
                                                className="w-full text-sm border border-gray-300 rounded-md px-2 py-1"
                                            >
                                                <option value="">Seçin...</option>
                                                {militarySpecialties.map((specialty) => (<option key={specialty.id} value={specialty.id}>{specialty.name}</option>))}
                                            </select>
                                            {selectedMilitarySpecialty && <button onClick={() => handleExportExcel('military')} className="w-full mt-1 text-left px-2 py-1 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md">Bu ixtisası export et</button>}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                {!isViewer && has('users.import') && (
                <div className="bg-white rounded-lg shadow-sm border p-4 mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">Kursant Məlumatlarını Daxil Et</h2>
                    <div className="flex items-center justify-between mb-3">
                        <p className="text-sm text-gray-600">
                            Excel və ya CSV fayl yükləyin. Boş şablon yükləmək üçün aşağıdakı düyməni istifadə edin.
                        </p>
                        <button
                            onClick={downloadEmptyTemplate}
                            className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                        >
                            <FileSpreadsheet className="h-4 w-4 inline mr-1" />
                            Boş Şablon
                        </button>
                    </div>
                    <div className="flex items-center gap-3">
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => setImportFile(e.target.files?.[0] || null)} className="block w-full text-sm text-gray-700" />
                        <button
                            onClick={async () => {
                                if (!importFile) { toast.error('Zəhmət olmasa fayl seçin'); return; }
                                try {
                                    setImportLoading(true);
                                    const fd = new FormData();
                                    fd.append('file', importFile);
                                    const res = await adminAPI.importUsers(fd);
                                    if (res.data.success) {
                                        toast.success(res.data.message || 'İmport uğurla tamamlandı');
                                        setImportFile(null);
                                        loadUsers();
                                    } else {
                                        toast.error(res.data.message || 'İmport zamanı xəta');
                                    }
                                } catch (err) {
                                    console.error('Import error:', err);
                                    toast.error(err.response?.data?.message || 'İmport zamanı xəta baş verdi');
                                } finally {
                                    setImportLoading(false);
                                }
                            }}
                            disabled={importLoading}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                            {importLoading ? 'Yüklənir...' : ' Yüklə'}
                        </button>
                    </div>
                </div>) }
                <div className="mb-6">
                    <div className="relative max-w-md">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="İstifadəçi axtar..."
                            value={searchTerm}
                            onChange={handleSearch}
                            className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                </div>

                {pagination.total && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                        <div className="bg-white p-4 rounded-lg shadow-sm border">
                            <div className="flex items-center">
                                <Users className="h-8 w-8 text-blue-600" />
                                <div className="ml-3">
                                    <p className="text-sm font-medium text-gray-500">Ümumi Kursant Sayı</p>
                                    <p className="text-2xl font-semibold text-gray-900">{pagination.total}</p>
                                </div>
                            </div>
                        </div>
                        <div className={`bg-white p-4 rounded-lg shadow-sm border ${unsubmittedCount > 0 ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                            <div className="flex items-center">
                                <Users className={`h-8 w-8 ${unsubmittedCount > 0 ? 'text-red-600' : 'text-green-600'}`} />
                                <div className="ml-3">
                                    <p className={`text-sm font-medium ${unsubmittedCount > 0 ? 'text-red-700' : 'text-gray-500'}`}>
                                        Seçim Etməmiş Kursant Sayı
                                    </p>
                                    <p className={`text-2xl font-semibold ${unsubmittedCount > 0 ? 'text-red-800 animate-pulse' : 'text-green-600'}`}>
                                        {unsubmittedCount}
                                        {unsubmittedCount > 0 && <span className="ml-2 text-sm">⚠</span>}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <span className="ml-2 text-gray-600">Yüklənir...</span>
                        </div>
                    ) : users.length === 0 ? (
                        <div className="text-center py-12">
                            <Users className="mx-auto h-12 w-12 text-gray-400" />
                            <h3 className="mt-2 text-sm font-medium text-gray-900">İstifadəçi tapılmadı</h3>
                            <p className="mt-1 text-sm text-gray-500">{searchTerm ? 'Axtarış kriteriyalarına uyğun istifadəçi yoxdur.' : 'Hələ heç bir istifadəçi yoxdur.'}</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İstifadəçi</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Abituriyentin iş nömrəsi</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fin</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Təhsil Müəssisəsi</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İmtahan Nəticəsi</th>
                                            {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Riyaziyyat Balı</th> */}
                                            {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">İngilis Dili</th> */}
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seçim Statusu</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Çap Statusu</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Yerləşdiyi İxtisas</th>
                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Əməliyyatlar</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {users.map((user) => (
                                            <tr key={user.id} className={`hover:bg-gray-50 ${!user.hasSubmittedPreferences ? 'bg-red-50 border-l-4 border-red-400' : ''}`}>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 h-10 w-10">
                                                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center"><User className="h-5 w-5 text-gray-500" /></div>
                                                        </div>
                                                        <div className="ml-4">
                                                            <div className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</div>
                                                            <div className="text-sm text-gray-500">{user.fatherName}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap"><span className="text-sm font-mono text-mmu-dark">{user.pagonNo}</span></td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.finCode}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.college || 'Məlum deyil'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                                        {formatScore(user.score) || '0.00'}
                                                    </span>
                                                </td>
                                                {/* <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                                        {formatScore(user.mathScore) || '0.00'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                                        {formatScore(user.englishScore) || '0.00'}
                                                    </span>
                                                </td> */}
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${user.hasSubmittedPreferences
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-red-100 text-red-800 animate-pulse'
                                                        }`}>
                                                        {user.hasSubmittedPreferences ? '✓ Seçim edib' : '⚠ Seçim gözləyir'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${user.isPrinted
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-orange-100 text-orange-800'
                                                        }`}>
                                                        {user.isPrinted ? '✓ Çap edilib' : '⚠ Çap edilməyib'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {user.assignedTroopTypeId ? (
                                                        <>
                                                            <span className='font-semibold text-mmu-dark'>{getTroopTypeName(user.assignedTroopTypeId) || user.troopTypeName}</span>
                                                            <ArrowRight className="h-3 w-3 inline mx-1 text-gray-400" />
                                                            <span className='font-medium text-green-700'>{getCivilSpecialtyName(user.assignedCivilSpecialtyId) || user.civilSpecialtyName}</span>
                                                            <ArrowRight className="h-3 w-3 inline mx-1 text-gray-400" />
                                                            <span className='font-medium text-blue-700'>{getMilitarySpecialtyName(user.assignedMilitarySpecialtyId) || user.militarySpecialtyName}</span>
                                                        </>
                                                    ) : (
                                                        <span className='text-gray-400'>Yerləşdirilməyib</span>
                                                    )}
                                                </td>

                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex items-center justify-end space-x-2">
                                                        <button onClick={() => handleViewUser(user.id)} className="p-1 rounded text-blue-600 hover:text-blue-900" title="Ətraflı bax"><Eye className="h-4 w-4" /></button>
                                                        {!isViewer && has('users.delete') && (
                                                        <button onClick={() => handleDeleteUser(user.id)} className="p-1 rounded text-red-600 hover:text-red-900" title="Sil"><Trash2 className="h-4 w-4" /></button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {totalPages > 1 && (
                                <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                                    <div className="flex items-center justify-between">
                                        <div className=" items-center">
                                            <p className="text-sm text-gray-700">Göstərilir <span className="font-medium">{(currentPage - 1) * 10 + 1}</span> - <span className="font-medium">{Math.min(currentPage * 10, pagination.total)}</span> ədəd, ümumi <span className="font-medium">{pagination.total}</span> ədəddən</p>
                                        </div>
                                        <div className="flex items-center space-x-1">
                                            {currentPage > 1 && <button onClick={() => handlePageChange(currentPage - 1)} className="px-3 py-1 mx-1 text-gray-500 bg-gray-200 rounded hover:bg-gray-300">Əvvəlki</button>}
                                            {renderPagination()}
                                            {currentPage < totalPages && <button onClick={() => handlePageChange(currentPage + 1)} className="px-3 py-1 mx-1 text-gray-500 bg-gray-200 rounded hover:bg-gray-300">Sonrakı</button>}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
                {showUserModal && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-75 z-50 flex items-start justify-center overflow-y-auto">
                        <div className="relative mx-auto my-8 p-0 border w-full max-w-4xl shadow-lg rounded-md bg-white max-h-[90vh] overflow-hidden flex flex-col">
                            {/* Fixed Header */}
                            <div className="flex items-center justify-between p-6 pb-4 border-b bg-white">
                                <h3 className="text-xl font-bold text-gray-900 flex items-center">
                                    <User className="h-6 w-6 mr-3 text-blue-600" />
                                    Kursant Məlumatları
                                </h3>
                                <div className="flex items-center gap-2">
                                    {selectedUser?.hasSubmittedPreferences && (
                                        <button
                                            onClick={handlePrint}
                                            disabled={printLoading}
                                            className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
                                            title="Çap et"
                                        >
                                            {printLoading ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                            ) : (
                                                <FileSpreadsheet className="h-4 w-4 mr-2" />
                                            )}
                                            {printLoading ? 'Çap edilir...' : 'Çap Et'}
                                        </button>
                                    )}
                                    <button onClick={() => setShowUserModal(false)} className="p-1 rounded-full hover:bg-gray-200">
                                        <X className="h-5 w-5 text-gray-500" />
                                    </button>
                                </div>
                            </div>

                            {/* Scrollable Content */}
                            <div className="flex-1 overflow-y-auto px-6">
                                {modalLoading ? (
                                    <div className="flex justify-center items-center h-64">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                    </div>
                                ) : selectedUser && (
                                    <div className="space-y-6 py-6">
                                        {/* Print Content-i buraya əlavə edin */}
                                        <PrintContent
                                            ref={printRef}
                                            user={selectedUser}
                                            preferences={selectedUser?.preferences || []}
                                        />

                                        {!isViewer && has('users.update') && (
                                        <div className="flex items-center justify-between p-4 bg-red-100 rounded-lg border border-red-200">
                                            <span className="text-sm font-semibold text-red-700">
                                                Seçimləri sıfırlamaq, kursantın təkrar seçim etməsinə imkan yaradır.
                                            </span>
                                            <button
                                                onClick={() => handleDeleteUserPreferences(selectedUser.id)}
                                                className="text-red-600 border border-red-600 hover:bg-red-600 hover:text-white px-4 py-2 rounded-lg transition-colors"
                                            >
                                                Seçimləri Sıfırla
                                            </button>
                                        </div>) }

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            <InfoField icon={User} label="Soyad, Ata adı" value={`${selectedUser.firstName} ${selectedUser.lastName} ${selectedUser.fatherName}`} />
                                            <InfoField icon={Info} label="FİN" value={selectedUser.finCode} />
                                            <InfoField icon={Info} label="Abituriyentin iş nömrəsi" value={selectedUser.pagonNo} />
                                            <InfoField icon={Building} label="Təhsil Müəssisəsi" value={selectedUser.college} />
                                            <InfoField icon={Award} label="İmtahan Nəticəsi" value={formatScore(selectedUser.score) || '0.00'} />
                                            <InfoField
                                                icon={Award}
                                                label="Riyaziyyat Balı"
                                                value={formatScore(selectedUser.mathScore) || '0.00'}
                                            />
                                            <InfoField
                                                icon={Award}
                                                label="İngilis Dili Balı"
                                                value={formatScore(selectedUser.englishScore) || '0.00'}
                                            />
                                            <InfoField
                                                icon={Award}
                                                label="Azərbaycan Dili Balı"
                                                value={formatScore(selectedUser.azerbaijaniScore) || '0.00'}
                                            />
                                            <InfoField icon={Calendar} label="Qeydiyyat" value={formatDate(selectedUser.createdAt)} />
                                        </div>

                                        <div>
                                            <h4 className="text-md font-semibold text-gray-800 mb-3 border-b pb-2">Yerləşdirmə Nəticəsi</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-gray-50 p-4 rounded-lg">
                                                <InfoField icon={Shield} label="Qoşun Növü" value={getTroopTypeName(selectedUser.assignedTroopTypeId) || selectedUser.troopType?.name || selectedUser.assignedTroopTypeName || selectedUser.troopTypeName} />
                                                <InfoField icon={GraduationCap} label="Orta ixtisas təhsili üzrə ixtisas" value={getCivilSpecialtyName(selectedUser.assignedCivilSpecialtyId) || selectedUser.assignedCivilSpecialty?.name || selectedUser.assignedCivilSpecialtyName || selectedUser.civilSpecialtyName} />
                                                <InfoField icon={Shield} label="Hərbi Uçot İxtisası" value={getMilitarySpecialtyName(selectedUser.assignedMilitarySpecialtyId) || selectedUser.assignedMilitarySpecialty?.name || selectedUser.assignedMilitarySpecialtyName || selectedUser.militarySpecialtyName} />
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-md font-semibold text-gray-800 mb-3 border-b pb-2">Kursantın Seçimləri</h4>
                                            {selectedUser.preferences && selectedUser.preferences.length > 0 ? (
                                                <div className="overflow-x-auto max-h-60 border rounded-lg">
                                                    <table className="min-w-full">
                                                        <thead className="bg-gray-100 sticky top-0">
                                                            <tr>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Prioritet</th>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Qoşun Növü</th>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Orta İxtisas Təhsili Üzrə İxtisası</th>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Hərbi Uçot İxtisası</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="bg-white divide-y divide-gray-200">
                                                            {selectedUser.preferences
                                                                .sort((a, b) => a.preferenceRank - b.preferenceRank)
                                                                .map(p => (
                                                                    <tr key={p.preferenceRank}>
                                                                        <td className="px-4 py-2 text-sm font-bold text-center w-16">
                                                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{p.preferenceRank}</span>
                                                                        </td>
                                                                        <td className="px-4 py-2 text-sm text-gray-700">{p.troopTypeName}</td>
                                                                        <td className="px-4 py-2 text-sm text-gray-700">{p.civilSpecialtyName}</td>
                                                                        <td className="px-4 py-2 text-sm text-gray-700">{p.militarySpecialtyName}</td>
                                                                    </tr>
                                                                ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : <p className="text-sm text-gray-500 text-center py-4">Kursant heç bir seçim etməyib.</p>}
                                        </div>

                                        <div>
                                            <h4 className="text-md font-semibold text-gray-800 mb-3 border-b pb-2">Apellyasiya (Etiraz üçün)</h4>
                                            {selectedUser.hasSubmittedPreferences ? (
                                                <div className="flex justify-center mb-4">
                                                    <button onClick={() => handleViewUserLogs(selectedUser.id)} className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors">
                                                        {logsLoading ? 'Yüklənir...' : 'Apellyasiya Qeydlərini Görüntülə'}
                                                    </button>
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-500 text-center py-4">Kursant seçim etmədiyi üçün qeyd yoxdur.</p>
                                            )}

                                            {logsLoading ? (
                                                <div className="flex justify-center items-center py-8">
                                                    <Loader2 className="animate-spin h-6 w-6 text-yellow-600" />
                                                </div>
                                            ) : decisionLogs.length > 0 ? (
                                                <div className="overflow-x-auto max-h-60 border rounded-lg">
                                                    <table className="min-w-full">
                                                        <thead className="bg-gray-100 sticky top-0">
                                                            <tr>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Prioritet</th>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase">Seçim</th>
                                                                <th className="px-4 py-2 text-left text-xs font-bold text-gray-600 uppercase min-w-[150px]">Status / Səbəb</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="bg-white divide-y divide-gray-200">
                                                            {decisionLogs.map(log => (
                                                                <tr key={log.preferenceRank}>
                                                                    <td className="px-4 py-2 text-sm font-bold text-center w-16">
                                                                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{log.preferenceRank}</span>
                                                                    </td>
                                                                    <td className="px-4 py-2 text-sm text-gray-700">
                                                                        {log.troopTypeName} → {log.civilSpecialtyName} → {log.militarySpecialtyName}
                                                                    </td>
                                                                    <td className="px-4 py-2 text-sm">
                                                                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${log.status === 'SUCCESS'
                                                                            ? 'bg-green-100 text-green-800'
                                                                            : 'bg-red-100 text-red-800'
                                                                            }`}>
                                                                            {getDecisionReason(log.status)}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : (
                                                <p className="text-sm text-gray-500 text-center py-4">Bu kursant üçün apellyasiya qeydləri tapılmadı.</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Bütün məlumatları sil modal */}
                {showDeleteAllModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
                            <div className="p-6">
                                <div className="flex items-center mb-4">
                                    <div className="p-2 rounded-lg mr-3 bg-red-100 text-red-600">
                                        <Trash2 className="h-6 w-6" />
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-900">Bütün Məlumatları Sil</h3>
                                </div>

                                <div className="mb-6">
                                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                                        <p className="text-red-800 text-sm font-medium mb-2">
                                            ⚠️ Diqqət!
                                        </p>
                                        <p className="text-red-700 text-sm">
                                            Bu əməliyyat verilənlər bazasındakı <strong>bütün istifadəçi məlumatlarını </strong>
                                             silə bilər və bu dəyişiklik geri qaytarıla bilməz.
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Təsdiq üçün admin şifrənizi daxil edin:
                                        </label>
                                        <input
                                            type="password"
                                            value={deleteAllPassword}
                                            onChange={(e) => setDeleteAllPassword(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                            placeholder="Admin Şifrəsi" // Placeholder dəyişdirildi
                                            disabled={deleteAllLoading}
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            Bu, giriş etdiyiniz cari admin hesabının şifrəsidir.
                                        </p>
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-3">
                                    <button
                                        onClick={() => {
                                            setShowDeleteAllModal(false);
                                            setDeleteAllPassword('');
                                        }}
                                        className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                                        disabled={deleteAllLoading}
                                    >
                                        Ləğv Et
                                    </button>
                                    <button
                                        onClick={handleDeleteAllUsers}
                                        disabled={deleteAllLoading || !deleteAllPassword}
                                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center disabled:opacity-50"
                                    >
                                        {deleteAllLoading ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                Silinir...
                                            </>
                                        ) : (
                                            <>
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                Məlumatları Sil
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminUsers;