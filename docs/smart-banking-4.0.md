# Smart Banking 4.0
Questa versione è guidata, non dispone bonifici. Fineco richiede un intermediario autorizzato per utilizzare le API PSD2; non sono presenti un connettore PISP, credenziali bancarie o backend che movimentano denaro. Fonti ufficiali: https://devportal.finecobank.com/faq e https://devportal.finecobank.com/getting-started .
## Uso
1. Salvare un backup cifrato prima dell'aggiornamento. La PWA usa gli stessi database e la stessa chiave locale delle versioni precedenti.
2. Associare il conto Fineco al Libretto Smart nell'app Poste Italiane. Verificare le coordinate presso Poste.
3. Importare il cedolino e aprire Risparmio → Smart Banking → Usa ultimo cedolino. Impostare la percentuale (10% di default), verificare il netto e preparare una disposizione.
4. Copiare l'importo, la causale univoca e le coordinate del beneficiario; autorizzare il bonifico esclusivamente in Fineco. Il beneficiario è facoltativo e cifrato con password locale. Evitare di condividere file o appunti.
5. Segnare l'invio, quindi importare le ricevute o inserire una notifica pertinente. Una ricevuta Fineco in uscita non dimostra l'accredito su Poste. Verificare il movimento effettivo sul Libretto Smart per riconciliare l'accredito. Il registro viene aggiornato senza un secondo versamento.
6. In caso di bonifico rifiutato, controllare che non verrà eseguito prima di chiudere la disposizione locale.
## Android
Il progetto Android è un'anteprima tecnica separata; richiede una compilazione e un collaudo su dispositivo prima di usarlo con dati reali. Vedi android/README.md. Le notifiche non sono garantite: i formati e la disponibilità dipendono dalle app ufficiali e dal telefono.
## Dati
Nessun dato personale è incorporato nei sorgenti. I dati elaborati restano nel browser o nello spazio privato dell'app Android. Il beneficiario e il backup cifrato sono protetti a livello applicativo; l'intero database web non è cifrato. Non caricare i propri backup su GitHub.
