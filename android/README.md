# BustaPaga Control 4.0 per Android – sorgenti di collaudo
- Android 11 o successivo; archivio separato dalla PWA. Prima di migrare, esportare un backup cifrato nella PWA e importarlo nell'app. Conservare il backup e non cancellare la PWA.
- Nessun accesso PSD2 né invio di bonifici. Il pulsante apre l'app ufficiale; la verifica e l'autorizzazione restano dell'utente.
- Blocco schermo / biometria Android richiesti. Il beneficiario è cifrato con password locale. L'archivio WebView usa la protezione del dispositivo, non una cifratura applicativa integrale.
- Accesso notifiche facoltativo, gestito dal sistema. Il filtro considera solamente gli ID ufficiali Fineco e Poste, scarta codici e testi non riconosciuti, conserva fino a 80 notifiche minimizzate cifrate con Android Keystore. Il riconoscimento è prudenziale, non garantito per tutti i formati: l'accredito non viene registrato senza conferma esplicita sul Libretto Smart.
- La WebView carica soltanto asset inclusi nell'APK, non dispone di permesso INTERNET; i link ufficiali sono aperti esternamente. PDF.js è incluso al momento della compilazione.
- L'APK debug è unicamente per collaudo. Per distribuzione reale serve una firma di rilascio controllata e mantenuta in sicurezza. Non includere chiavi di firma, dati bancari o backup nel repository.
## Build
Con JDK 17, Android SDK 35, Gradle 8.9, Node/npm:
```sh
bash android/prepare-assets.sh
gradle -p android :app:assembleDebug
```
Il risultato è android/app/build/outputs/apk/debug/app-debug.apk.
Prima di utilizzare dati personali, provare su un dispositivo Android con dati fittizi: avvio, blocco e sblocco, import PDF/backup, export, permesso notifiche, riapertura app bancaria e riconciliazione.
