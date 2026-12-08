# Dienstplan Rettungswache – Demo

Klickbarer Prototyp einer Dienstplan-Web-App für eine Rettungswache. **Nur erfundene Daten, kein Backend**: alles liegt im `localStorage` des Browsers, „Demo zurücksetzen“ erzeugt die Fake-Daten neu.

**Live:** https://quama48.github.io/dienstplan-demo/

## Funktionen

- **Rollen-Umschalter** oben (kein Login): Mitarbeiter (Person wählbar) oder Wachenleitung
- **Mitarbeiter:** Meine Dienste (Liste/Monat), Wachenplan (Tagesansicht je Fahrzeug oder Raster), Wünsche für den Folgemonat (Frei-Wunsch / Wunschdienst), Tauschbörse (eigene Dienste anbieten, Angebote annehmen, optional mit Gegendienst)
- **Wachenleitung:** Monatsraster Mitarbeiter × Tage, Dienste per Klick setzen, Wünsche markiert, Warnungen, „Lücken automatisch füllen“, Tauschanfragen genehmigen/ablehnen, Excel-Export/-Import
- **Prüfregeln (Warnung, kein Blockieren):** Qualifikation passt zur Rolle, Fahrzeug unterbesetzt, Doppelbelegung, < 11 h Ruhezeit, Dienst am falschen Wochentag; beim Tausch Qualifikation beider Seiten
- **Krankmeldungen** (KS/KO/KK): nur die Wachenleitung sieht den Grund, alle anderen sehen „abwesend“
- **Excel:** Export als .xlsx (Blätter Dienstplan, Besetzung, Legende), Import im gleichen Format mit Vorschau
- **Verantwortliche:** Liste der Funktionen (Wachenleitung, Datenschutz, Apotheke, Wäsche …); die Wachenleitung bearbeitet Name, Mitarbeiternummer und Dienst-E-Mail frei
- **Nachrichten:** Mitarbeiter schreiben Verantwortlichen direkt; sichtbar nur für Absender und Inhaber der Funktion (auch die Wachenleitung sieht nur ihre eigenen)
- **Support:** Formular für Supportanfragen (Attrappe, verschickt nichts)
- **PWA:** installierbar, funktioniert offline

## Fake-Daten

60 Mitarbeiter mit 4-stelliger Nummer: 21 NFS, 19 RS, 10 RH, 7 Azubis NotSan, 3 Praktikanten (ca. 20 % Teilzeit). Der Monatsplan für den aktuellen Monat wird automatisch erzeugt und hält alle Prüfregeln ein (inkl. Urlaub, Krankheit, Fortbildung, Berufsschule, Klinik).

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:5173/dienstplan-demo/
npm run build
```

Deploy: Push auf `main` → GitHub Actions baut und veröffentlicht auf GitHub Pages.

Struktur: `src/data` (Typen, Dienstarten-Legende, Generator, Prüfregeln, Excel, Store), `src/views` (Ansichten), `src/components` (Raster, Kalender, UI).
