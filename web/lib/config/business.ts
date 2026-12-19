// Hypothèses commerciales, pas des données Brévane
// minutes : temps de travail humain qu'une action préparée par un agent évite (hypothèse affichée sur /impact)
export const business={target:1000000,setup:4900,monthly:19,share:.1,hosting:50,report:.04,reminder:.01,
minutes:{facturation:4,garanties:20,relances:3,avoirs:10,fgas:10,devis:15,renouvellements:10,radar:10,service_client:5,pieces:10,kit_camion:15,pannes_repetees:15,bon_vocal:8} as Record<string,number>,
hoursPerDay:7,capture:[30,50,70]}
// Page Impact : équipe humaine servie par chaque agent
export const teams:[string,string[]][]=[['Technicien',['bon_vocal','pieces','kit_camion','pannes_repetees']],['Facturation',['facturation','avoirs']],['Recouvrement',['relances']],['Garanties',['garanties','fgas']],['Commercial',['devis','radar','renouvellements','service_client']]]
export const gwp:Record<string,number>={R404A:3922,R134a:1430,R452A:2140,R449A:1397,R290:3,R744:1}
