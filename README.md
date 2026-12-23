# BustaPaga Control 3.0

Web app PWA per analizzare cedolini paga in locale, con dashboard mobile, confronto dei netti, malattia, ferie, PAR/ROL, calendario e verifiche aritmetiche.

## Funzioni
- Importazione di PDF testuali e archiviazione locale nel browser (IndexedDB).
- Riepiloghi annuali e mensili, grafici e controllo quadrature.
- Calendario con date esplicite da cedolino o confermate manualmente.
- Sezione **Assistente**: risposte locali predefinite sui dati estratti, senza API AI esterne.
- Esportazione CSV, report annuale stampabile in PDF, backup JSON e backup cifrato AES-GCM.
- Ripristino dei backup JSON e cifrati (.bpc).

## Privacy
**Non caricare buste paga, dati bancari o informazioni personali nel repository pubblico.** I dati dell'app restano nell'archivio locale del browser. Il backup JSON non è cifrato; preferire il backup .bpc con password forte. La password del backup non è recuperabile.

L'app usa una libreria PDF caricata da CDN; richiede una connessione Internet almeno al primo utilizzo. Non invia i PDF a GitHub né a un servizio di analisi.

## Installazione
GitHub Pages: https://marconeri70.github.io/BustaPaga-Control/

Aprire in Chrome su Android, menu ⋮, **Installa app** / **Aggiungi alla schermata Home**. Evitare di cancellare i dati del sito prima di esportare un backup.

## Limiti
I PDF scansiti senza testo selezionabile non sono supportati (OCR non incluso). La lettura delle voci può richiedere verifica e correzione manuale. I controlli non certificano la correttezza giuridica, fiscale o previdenziale. L'assistente è un motore di risposte locali, non un modello AI generativo.

## Collaudo
Sintassi JavaScript verificata, controlli dei riferimenti HTML effettuati. Resta necessario un collaudo funzionale sul browser Android e con i PDF reali dopo ogni aggiornamento.
