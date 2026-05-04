🎉 **Problem Həll Olundu!** 🎉

## Problemin təhlili:
- **Simptom**: Simulyasiya işləyir, amma real yerləşdirmə `civilSpecialtyId cannot be null` xətası verir
- **Səbəb**: `allocation_decision_logs` cədvəlində `civilSpecialtyId` və `militarySpecialtyId` sütunları NULL dəyərə icazə vermirdi

## Həll:
```sql
ALTER TABLE allocation_decision_logs MODIFY COLUMN civilSpecialtyId int NULL;
ALTER TABLE allocation_decision_logs MODIFY COLUMN militarySpecialtyId int NULL;
```

## Nəticə:
İndi real yerləşdirmə işləməlidir! 

Sistem qoşun növü mərhələsində `FAIL_TROOP_QUOTA` qeydləşdirərkən `civilSpecialtyId` və `militarySpecialtyId` sütunlarına NULL dəyər yaza bilər.