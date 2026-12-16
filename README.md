# Aujou

Binaural Beats & Journal. Meditations- und Journaling-App für iOS und Android, gebaut mit Expo (React Native, TypeScript).

## Was drin ist

| Bereich | Stand |
| --- | --- |
| **Klang** | Echtzeit-Tonerzeugung (keine Audiodateien) mit `react-native-audio-api`: binaural (links/rechts getrennt) und isochron (ein pulsierender Ton, läuft über den Handylautsprecher). Beide Modi laufen parallel und werden weich übergeblendet, wenn Kopfhörer ein- oder ausgesteckt werden. Modus im Player jederzeit manuell wählbar (Auto, Binaural, Isochron); Automatik in den Einstellungen abschaltbar. |
| **Programme** | 13 Themen-Programme aus dem Konzept (Deep Sleep, Sleep Meditation, 3rd Eye, Love, Abundance, Happiness, Anxiety Release, Self-Love, Lucid Dreaming, Focus Flow, Gamma Clarity, Chakra Reset, Theta Drift) inkl. Beat-Gleiten und Solfeggio-Stufen. Definiert in `src/audio/programs.ts`. |
| **Mischpult** | Delta bis Gamma stufenlos, Solfeggio-Töne (bis 3), 12 Hintergründe (Rauschen, Regen, Meer, Wald, Klangschalen, Pad …), Timer 5–60 Min. oder endlos, Mixe speichern. |
| **Player** | Pulsierender Orb, Lautstärke je Ebene, Atem-Begleitung 4-7-8, Gong am Ende, Hintergrundwiedergabe, Sperrbildschirm-/Benachrichtigungs-Steuerung. |
| **Vibe Check** | Stimmung 1–5, Gefühle, Energie/Schlaf/Stress, Einflussfaktoren, optional Journal-Text. Schnell-Check-in direkt auf Home. |
| **Journal** | Tagesfrage (31 pro Sprache), Einträge schreiben, bearbeiten, löschen, durchsuchen. Optional Sperre per Face ID / Fingerabdruck. |
| **Insights** | Woche/Monat/Jahr: Stimmungskurve, Minuten, Serie, Ø-Stimmung, „an Tagen mit Session lag deine Stimmung bei …“, häufigste Gefühle. |
| **Benachrichtigungen** | Tägliche Erinnerung (Uhrzeit wählbar), Wochen- und Monatsrückblick, Streak-Hinweis. Jede einzeln schaltbar, alles lokal geplant. |
| **Sprachen** | Englisch (Hauptsprache), Deutsch, Spanisch, Italienisch, Französisch. Folgt der Systemsprache, in den Einstellungen umstellbar. |
| **Datenschutz** | Alles lokal in SQLite, verschlüsselt mit SQLCipher; Schlüssel im iOS-Keychain / Android-Keystore. Kein Konto, kein Server, kein Tracking. „Alle Daten löschen“ in den Einstellungen. |
| **Preis** | Kostenlos, keine Käufe, keine Abos, keine Werbung. |

## Noch offen (nächste Schritte)

- **Homescreen-Widgets** (iOS: SwiftUI über `@bacons/apple-targets`, Android: `react-native-android-widget`).
- **Apple-Watch- und Wear-OS-App** (nativ in Swift bzw. Kotlin).
- **Apple Health / Health Connect** (Achtsamkeitsminuten).
- **Backup-Export/-Import** als verschlüsselte Datei.
- Klang auf echten Geräten testen (Knackser, Kopfhörer-Erkennung, Sperrbildschirm). Die Kopfhörer-Erkennung (`src/audio/output.ts`) wertet die Gerätetypen aus, die das System meldet; das muss auf iPhone und Android geprüft werden.

## Entwickeln

```bash
npm install
npx expo start            # Dev-Server
npx tsc --noEmit          # Typecheck
npx expo lint             # Lint
```

Die App nutzt native Module (Audio-Engine, SQLCipher), läuft also **nicht in Expo Go**, sondern als Development Build:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform ios      # oder android
```

Die Web-Version (`npx expo start --web`) dient nur zur schnellen Vorschau der Screens.

## Store-Builds

```bash
npx eas-cli@latest build --profile production --platform all
npx eas-cli@latest submit --platform ios
npx eas-cli@latest submit --platform android
```

Bundle-ID / Package: `com.ardev.aujou` (in `app.json`, vor dem ersten Store-Upload festlegen; danach nicht mehr änderbar).

## Aufbau

```
src/app/            Screens (Expo Router): Tabs Home, Sound, Journal, Insights, Du; Player, Vibe Check, Journal-Editor, Sicherheitshinweis
src/audio/          engine.ts (Tonerzeugung), player.tsx (Session-Steuerung), programs.ts (Programme), output.ts (Kopfhörer)
src/db/             verschlüsselte SQLite-Datenbank und Abfragen
src/i18n/           Übersetzungen EN, DE, ES, IT, FR
src/notifications/  lokale Benachrichtigungen
src/lib/            Statistik, Einstellungen, Datum, Haptik, Journal-Sperre
src/theme/          Farben und Schriften aus dem Design
```
