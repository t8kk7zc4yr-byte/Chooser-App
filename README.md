# Chooser 🎯

Eine iPhone-Web-App, die zufällig auslost, wer dran ist – zum Beispiel, wer die nächste Runde zahlt. Sie hat sieben Modi:

| Modus | So funktioniert's |
|---|---|
| ☝️ **Finger** | Alle legen gleichzeitig einen Finger aufs Display. Die Kreise blinken, dann bleibt nur der Kreis des Verlierers übrig. Umschaltbar auf **Teams** (2–4) oder **Reihenfolge**. |
| 👆 **Antippen** | Wie „Finger“, aber jede Person tippt nacheinander. So können bis zu 8 Personen mitmachen (das iPhone erkennt nur etwa 5 Finger gleichzeitig). |
| 💣 **Bombe** | Start drücken und das Handy weiterreichen. Es tickt immer schneller und explodiert zu einem geheimen Zeitpunkt. Wer es dann hält, verliert. |
| 🍾 **Flaschendrehen** | Das Handy liegt in der Tischmitte. Die Flasche anschubsen: Auf wen der Hals zeigt, der verliert. Jede Runde kommt eine andere von 7 Flaschen. |
| 🔥 **Hölzchen ziehen** | Das Handy geht reihum, jede Person zieht ein Hölzchen. Wer ein kurzes zieht, verliert. |
| 🎡 **Glücksrad** | Namen eintragen und das Rad drehen. Namenslisten lassen sich als **Vorlagen** speichern (z. B. „WG“, „Stammtisch“) und später mit einem Tipp laden. |
| 🔢 **Zufallszahl** | Eine Zufallszahl zwischen zwei frei wählbaren Grenzen, z. B. 0–10 oder 10–50. Beide Grenzen sind möglich. |

Die App braucht keinen Server, kein Konto und keine Datenbank, und sie verschickt keine Daten. Die Auslosung nutzt den sicheren Zufallsgenerator des iPhones, deshalb hat jede Person die gleiche Chance.

---

## Anleitung: So kommt die App auf dein iPhone

Du brauchst dafür etwa 15 Minuten. Am Ende hast du ein App-Icon auf dem Home-Bildschirm, das kostenlos ist und dauerhaft funktioniert.

### Schritt 1: Den Code zu GitHub hochladen (mit GitHub Desktop)

GitHub Desktop ist auf deinem Mac bereits installiert.

1. Öffne **GitHub Desktop**. Wenn du noch nicht angemeldet bist, gehst du auf *GitHub Desktop → Settings → Accounts → Sign in* und meldest dich mit deinem GitHub-Konto an.
2. Wähle im Menü **File → Add Local Repository…**
3. Klicke auf **Choose…** und wähle den Ordner
   `Dokumente › Claude Apps › Chooser`. Dann klickst du auf **Add Repository**.
4. Oben erscheint jetzt der Knopf **Publish repository**. Klick darauf.
   - Name: `Chooser-App` (oder ein Name deiner Wahl, ohne Leerzeichen)
   - ⚠️ Entferne den Haken bei **„Keep this code private“**. Die kostenlose Veröffentlichung über GitHub Pages funktioniert nur mit öffentlichen Projekten.
   - Klicke auf **Publish Repository**.

> Die beiden Screenshots `Orientierung_*.png` werden absichtlich **nicht** hochgeladen. Sie zeigen fremde Apps und sollen nicht öffentlich werden.

### Schritt 2: Die Web-Adresse einschalten (GitHub Pages)

1. Wähle in GitHub Desktop **Repository → View on GitHub**. Dein Projekt öffnet sich im Browser.
2. Klicke oben auf **Settings** (Zahnrad) und links auf **Pages**.
3. Unter **Build and deployment** stellst du ein:
   - Source: **Deploy from a branch**
   - Branch: **main** und Ordner **/ (root)**, dann **Save**
4. Warte 1–2 Minuten und lade die Seite neu. Oben steht dann:
   *„Your site is live at `https://DEIN-NAME.github.io/Chooser-App/`“*.
   Diese Adresse brauchst du gleich auf dem iPhone.

### Schritt 3: Auf dem iPhone installieren

1. Öffne **Safari** auf dem iPhone und gib die Adresse aus Schritt 2 ein.
2. Tippe unten auf das **Teilen-Symbol** (□ mit Pfeil nach oben).
3. Scrolle nach unten und wähle **„Zum Home-Bildschirm“**.
   Falls ein Schalter **„Als Web-App öffnen“** erscheint, lass ihn eingeschaltet.
4. Tippe auf **Hinzufügen**. Auf deinem Home-Bildschirm erscheint jetzt das Icon **Chooser** 🎉

Ab jetzt öffnest du die App immer über dieses Icon. Sie startet dann im Vollbild ohne Safari-Leisten und funktioniert nach dem ersten Öffnen auch ohne Internet.

### Gut zu wissen

- **Kein Ton?** Ist der Lautlos-Schalter am iPhone an, bleibt auch die App stumm.
- **Vibration** funktioniert in Web-Apps auf dem iPhone erst ab iOS 18 und nur eingeschränkt. Du kannst sie in den Einstellungen (⚙︎ im Hauptmenü) ausschalten.
- **Mehr als 5 Personen?** Nimm den Modus **Antippen**. Das iPhone erkennt nur etwa 5 Finger gleichzeitig.
- Der Bildschirm bleibt an, solange die App offen ist. Das ist wichtig für die Bombe.

---

## Mit Freunden teilen

Schick einfach die Adresse aus Schritt 2 weiter. Jede Person öffnet sie in Safari und fügt sie wie in Schritt 3 zum Home-Bildschirm hinzu. Auf Android geht das genauso über das Chrome-Menü → „Zum Startbildschirm hinzufügen“.
Namen, Vorlagen und Einstellungen bleiben auf dem jeweiligen Handy, es wird nichts geteilt.

## Später etwas ändern

1. Ändere die Dateien, zum Beispiel mit Claude.
2. Erhöhe in `sw.js` ganz oben die Versionsnummer, z. B. `chooser-v2` → `chooser-v3`. Nur dann merkt das iPhone, dass es eine neue Version gibt.
3. In GitHub Desktop: Gib unten links eine kurze Beschreibung ein, klicke auf **Commit to main** und dann oben auf **Push origin**. Wenn der Commit schon existiert (z. B. weil Claude ihn angelegt hat), reicht **Push origin**.
4. Nach 1–2 Minuten ist die neue Version online. Beim nächsten Öffnen lädt die App das Update und startet einmal kurz neu. Das passiert nur im Hauptmenü, nie mitten in einer Runde. Wenn nichts passiert: App im App-Umschalter ganz schließen (nach oben wischen) und neu öffnen.

**Ausnahme Name und Icon auf dem Home-Bildschirm:** Diese übernimmt iOS nur beim Hinzufügen. Wenn sich Name oder Icon ändern, musst du das Icon löschen und die App neu hinzufügen. Achtung: Dabei gehen gespeicherte Namen und Vorlagen auf diesem Gerät verloren.

## Lokal testen (auf dem Mac)

```bash
python3 -m http.server 8765
```

Öffne danach im Browser die Adresse `http://localhost:8765`.

## Aufbau

```
index.html            Einstiegsseite
manifest.webmanifest  App-Name, Icon, Vollbild
sw.js                 Offline-Speicher (Versionsnummer!)
css/style.css         Aussehen
js/app.js             Hauptmenü, Einstellungen, Navigation
js/fx.js              Zufall, Töne, Vibration
js/ui.js              Bausteine (Knöpfe, Zähler)
js/modes/*.js         Die sieben Modi
tools/make_icons.py   Erzeugt die Icons neu: python3 tools/make_icons.py
```
