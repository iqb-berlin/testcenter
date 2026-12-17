# next

## Fehlerbehebungen

- Läuft eine Blockzeit ab, während eine Aufgabe in einem verschachtelten Unterblock geöffnet ist, wird der gesamte zeitbegrenzte Block gesperrt. Bisher waren danach nur die Aufgaben des Unterblocks gesperrt, obwohl dieser kein eigenes Zeitlimit hat. Die übrigen Aufgaben des Blocks blieben erreichbar und die Zeit begann beim Betreten von vorn. Dasselbe gilt, wenn der Block vorzeitig verlassen wird. (#1723)
- Läuft eine Blockzeit ab und ist danach keine Aufgabe mehr erreichbar, etwa weil das Zeitlimit für das gesamte Booklet gilt, wird der Test beendet. Mit `lock_test_on_termination=ON` wird er dabei gesperrt. Bisher blieb die Testperson auf der gesperrten Aufgabe und erhielt die Meldung „Navigation zu Aufgabe NaN nicht möglich“. (#1723)
- Blockzeiten mit Sekundenanteil (etwa `<TimeMax minutes="2.5"/>`) laufen nach dem Neuladen der Seite mit der verbleibenden Zeit weiter, die Warnungen aus `unit_time_left_warnings` erscheinen, und die Anzeige zeigt keine Werte wie `0:60`. Die Zeit wird dabei auf ganze Sekunden gerundet. Bisher begann die Zeit nach dem Neuladen wieder von vorn, weil sie nur beim Start gespeichert wurde. (#1705)
- Die Sprechblase für falsche Codes hat einen durchgehend weißen Hintergrund und einen 3 px breiten Rand. (#1547)
- Die StarS-Codeeingabe zentriert die Symbole in den Tasten und in den Feldern für den eingegebenen Code. (#1494)
- Mit `restore_current_page_on_return=ON` öffnet sich bei der Rückkehr zu einer Aufgabe die zuletzt angezeigte Seite. Bisher erhielt der Player die Position der Seite statt ihrer ID, sodass eine falsche Seite erschien oder in den Seitenmodi `concat-scroll` und `concat-scroll-snap` „Fehler beim Abspielen der Aufgabe“. (#1734)
- Kommentare zu einer Seite im Review-Modus speichern die Nummer der Seite, auch für die erste Seite. Bisher fehlte die Nummer bei der ersten Seite, bei allen anderen war sie um eins zu niedrig.
- In der Testleitungskonsole zeigt das Seitensymbol bei der aktuellen Aufgabe die Nummer der angezeigten Seite und die Anzahl der Seiten, etwa `2/3`. Der Tooltip des Symbols nennt die Seiten-ID aus der Aufgabe. Bisher zeigte das Symbol die Seiten-ID ohne Seitenanzahl und der Tooltip die Position der Seite ab 0.

## Betrieb & Schnittstellen

- Updates auf diese Version sind nur von 19.2.x aus möglich. Ältere Installationen müssen zuerst auf eine 19.2.x-Version aktualisiert werden. Andernfalls bricht `make testcenter-init` mit einem entsprechenden Hinweis ab und lässt die Datenbank unverändert.
- Die Datenbank speichert ihren Schemastand als fortlaufende Patch-Nummer in `meta.schemaPatch`. Bisher stand dort die Versionsnummer in `meta.dbSchemaVersion`. `make testcenter-init` stellt bestehende Datenbanken automatisch um.
- API: `GET /system/config` liefert `baseUrl` nicht mehr. Der Wert wurde aus den Headern der Anfrage gebildet, enthielt den Pfad `/api` nicht und wurde vom Frontend nicht verwendet.
- Response bei der Übersicht enthält mit `loginMode` den Anmeldemodus. Bei Admin-Sitzungen ist der Wert `null`.
- Die Unit-Logs `CURRENT_PAGE_ID` und `CURRENT_PAGE_NR` enthalten die vom Player gemeldete Seiten-ID und die Seitennummer ab 1. Bisher waren die Werte vertauscht, und `CURRENT_PAGE_ID` enthielt die Position ab 0.
- Das Frontend-Image liefert die Web-App komprimiert aus: Es enthält beim Bauen erzeugte gzip-Kopien der Dateien, die nginx mit `gzip_static` ausliefert. Die Skripte sind dadurch zusammen etwa 0,9 MB statt 3,4 MB groß. Bisher kam die Web-App unkomprimiert an.
- Das Frontend erlaubt 4096 statt 1024 Verbindungen je Worker, damit auch mehrere tausend Testpersonen gleichzeitig eine WebSocket-Verbindung erhalten.
- Die Umgebungsvariable für die Domain, unter der das Testcenter erreichbar ist, heißt `DOMAIN` statt `HOSTNAME`. Das Update-Skript benennt sie in `.env.prod` um. Eigene Compose-Overrides und Skripte, die `HOSTNAME` verwenden, müssen angepasst werden, ebenso `.env.dev` in Entwicklungsumgebungen. Bisher überschrieb ein vom Betriebssystem exportiertes `HOSTNAME`, etwa auf RHEL-basierten Systemen oder in Containern, bei direkten Aufrufen von `docker compose` den Wert aus der Env-Datei. Das Helm-Chart setzt `HOSTNAME` im Backend nicht mehr, da der Wert dort nicht verwendet wurde. (#1628)

# 19.2.0

## Testleitungskonsole (Gruppen-Monitor)

Die Testleitungskonsole zeigt den Bearbeitungsstand der Teilnehmenden und steuert laufende Tests. In 19.2 lassen sich Teilnehmende gezielter finden und die Schaltflächen für die Teststeuerung pro Monitor-Profil anpassen.

- Das Monitor-Profil kann einzelne Schaltflächen ausblenden, damit sie nicht versehentlich benutzt werden. Das Attribut `hiddenControls` enthält eine durch Leerzeichen getrennte Liste. Mögliche Werte sind `resume` (weiter), `pause`, `goto` (Springe zu), `unlock` (Test entsperren) und `finish` (Testung beenden). Ohne Profil oder ohne das Attribut zeigt die Konsole alle Schaltflächen. Bei einer Anmeldung mit Profil erscheinen die Schaltflächen erst, sobald das Profil geladen ist. (#1468)

  In der Testtakers-XML steht die Profildefinition unter `<Profiles>`. Der Monitor-Login verweist mit derselben Profil-ID darauf. Der Ausschnitt zeigt beide Stellen.

  ```xml
  <Profiles>
    <GroupMonitor>
      <Profile id="aufsicht" label="Aufsicht" hiddenControls="goto unlock finish"/>
    </GroupMonitor>
  </Profiles>

  <!-- Innerhalb der Gruppe (<Group>) -->
  <Login mode="monitor-group" name="aufsicht-login">
    <Profile id="aufsicht"/>
  </Login>
  ```

- „Login“, „Code“ und „Suffix“ ersetzen die Spalte „Teilnehmer“. Das Suffix ist die zufällig erzeugte Kennung. Fehlt der Code, bleibt die Zelle leer. Die Tabelle sortiert standardmäßig aufsteigend nach Login. Ein Klick auf „Login“ kehrt die Reihenfolge der Login-Gruppen um. Innerhalb jeder Gruppe bleiben Codes und bei gleichem Code die Suffixe in aufsteigender Textreihenfolge, etwa `A10` vor `A2`. (#1101)
- Das Suchfeld „Teilnehmende suchen“ ist dauerhaft oben links über der Sitzungstabelle sichtbar. Der Custom-Text `gm_search_testtaker` ändert den Platzhalter und die Beschriftung für Screenreader.
- Benutzerdefinierte Filter unterstützen jetzt „Login“ und „Code“ als eigene Ziele. Die Kombination aus Login, Code und Suffix steht unter „Teilnehmer (Login/Code/Suffix)“ zur Auswahl. Die Spaltenüberschriften „Code“ und „Suffix“ lassen sich über `gm_col_code` und `gm_col_nameSuffix` anpassen. Für die Filterziele „Login“ und „Teilnehmer (Login/Code/Suffix)“ gibt es `gm_filter_target_loginName` und `gm_filter_target_personLabel`.
- Wer mit einem `monitor-group`-Login ein Testheft öffnet, kann über „Bearbeitungsstand“ zu jeder Aufgabe wechseln. Die Schaltfläche entspricht der im Review-Modus. (#1257)
- Bei wenig Platz in der Werkzeugleiste stehen „weiter“ und „pause“ untereinander. Die Schaltfläche „Testung beenden“ bleibt auch in einer niedrigen Ansicht durch Scrollen erreichbar. Die Zeilen der Sitzungstabelle sind an den Spaltenüberschriften ausgerichtet.
- Die Standardtexte zum Entsperren lauten „Test entsperren“ (`gm_control_unlock`) und „Test freigeben“ (`gm_control_unlock_tooltip`).

### TLK: Fehlerbehebungen

- „Testdurchführung beenden“ beendet laufende Tests auch dann in den Browsern der Teilnehmenden, wenn die Konsole den Sperrstatus sofort anzeigt. (#1056)
- Die Konsole zeigt den aktuellen Status sofort nach dem Sperren oder Entsperren eines Tests an. Der Hinweis zum Neustart entfällt zusammen mit dem Custom-Text `gm_control_unlock_success_warning`. (#1056)
- Die Konsole aktualisiert den Sitzungsstatus in der Live-Ansicht, wenn die Verbindung einer Testperson abbricht.
- Der Tooltip zur Blockzeit erscheint beim Hovern der gesamten Uhranzeige, wie beim Schloss. Er bleibt beim Starten, Pausieren und Ablaufen der Zeit sichtbar, solange der Mauszeiger über der Anzeige bleibt. (#829)
- In der Testtakers-XML definierte Aktivitätsfilter mit `type="equal"` lassen sich bearbeiten. Bisher brach der Dialog bei einem einzelnen Zustandswert mit „Value must be an array in multiple-selection mode“ ab. (#1107)
- Wenn die Bearbeitung eines Filters abgebrochen wird, bleibt der ursprüngliche Filter unverändert. Bisher übernahm die Konsole Änderungen bereits vor dem Speichern.
- Die Bestätigung nach „Springe zu“ nennt den angesprungenen Block auch dann, wenn die Konsole die Blockauswahl anschließend leert oder den nächsten Block auswählt.
- Nach dem erfolgreichen Start eines Abschnitts leert die Konsole die Blockauswahl, wenn das Profil `autoselectNextBlock="no"` setzt. Das verhindert, dass der gerade gestartete Abschnitt für einen erneuten Start ausgewählt bleibt. Bei aktivierter automatischer Auswahl wählt die Konsole den nächsten Block. (#1100)
- Bei adaptiven Tests zeigt „Nur Blöcke“ dieselben Blöcke wie die vollständige Ansicht. Trifft eine `<Show>`-Bedingung für eine Testperson nicht zu, erscheint der Block für sie in keiner der beiden Ansichten als Ziel für „Springe zu“. (#1256)

## Änderungen

- Der Text im Fehlerdialog richtet sich nach dem Login: Testpersonen sehen überall den Custom-Text `booklet_errormessage`, bei ungültiger Sitzung den neuen Custom-Text `booklet_sessionerrormessage`. Alle anderen sehen einen allgemeinen Text oder den Hinweis, dass die Sitzung ungültig ist und das Schließen abmeldet. Bisher erschien `booklet_errormessage` nur im Test, dort auch bei ungültiger Sitzung, obwohl das Schließen abmeldet; außerhalb des Tests wählte der Dialog einen von vier Texten nach Fehlertyp, teils irreführend, etwa „Programmfehler“ bei einem gesperrten Test. (#1700)
- In den Fehlerdetails entfallen die Zeilen „Booklet“ und „Mode“ sowie die Liste weiterer Fehler; Fehler nach dem ersten erscheinen nur noch in der Browser-Konsole. (#1700)

## Fehlerbehebungen

- Screenreader erkennen den Seitenkopf und den Hauptbereich der Anmeldung. In Safari lässt sich der Begrüßungstext auf der Anmeldeseite mit der Tastatur scrollen.
- Bei einer Helm-Installation mit S3 lädt der Teststart wieder Player und Aufgaben. Bisher lieferte der File-Server dafür HTTP 404. (#1720)
- Wer ohne Neuladen der Seite zu einem anderen Login wechselt, etwa über einen Direkt-Link wie `…/#/login-name`, sieht dessen Theme und die ihm zugewiesenen Bilder. Bisher blieben Theme und Bilder des vorherigen Logins bis zum Neuladen erhalten. Logins ohne eigenes Theme erhalten das in den Systemeinstellungen gewählte. (#1677)
- Scheitert schon das Laden eines Tests, erscheint eine Fehlermeldung, etwa wenn die Adresse eines Tests aufgerufen wird, der zu einer früheren Anmeldung gehört. Ist die Sitzung ungültig, führt das Schließen der Meldung zur Anmeldung. Bisher blieb die Seite ohne Meldung halb aufgebaut.
- Es erscheint höchstens ein Fehlerdialog. Bisher öffnete außerhalb eines Tests jeder weitere Fehler einen weiteren Dialog. (#1700)
- Ressourcen-Pakete mit groß geschriebener Endung (z. B. `geogebra.ITCR.ZIP`) können von Units genutzt werden. Bisher scheiterte das Hochladen mit „Could not extract package“.
- Ein Ressourcen-Paket und eine Ressource mit dem Namen des Pakets ohne Endung (`geogebra.itcr.zip` und `geogebra`) werden beim Hochladen abgelehnt, wenn das jeweils andere schon vorhanden ist. Bisher brach das Hochladen der Ressource mit einem Serverfehler ab, und ein so hochgeladenes Paket wurde gespeichert, ließ sich aber nicht nutzen.

## Betrieb & Schnittstellen

- Das Attribut `hiddenControls` am Profil der Testleitungskonsole setzt Testtakers-XSD 18.3 voraus. `GET /monitor/profile/{profile_id}` liefert unter `settings` zusätzlich `hiddenControls`. (#1468)
- Filter im Monitor-Profil der Testtakers-XML unterstützen die Ziele `loginName` und `code`.
- `GET /monitor/test-sessions` und `GET /monitor/group/{group_name}/test-sessions` liefern zusätzlich `loginName`, `code` und `nameSuffix`. `nameSuffix` enthält die zufällig erzeugte Kennung. Fehlt der Code oder die Kennung, entfällt das jeweilige Feld. Sitzungsdaten im WebSocket-Kanal `test-sessions` enthalten dieselben Felder. (#1101)
- S3: Das Backend kann die Dateien der Arbeitsbereiche in einem S3-kompatiblen Bucket ablegen statt im Dateisystem, etwa bei AWS, STACKIT oder SeaweedFS; die Browser der Testpersonen laden die Dateien der Tests dann direkt aus dem Bucket. Eingeschaltet wird es mit `STORAGE_DRIVER=s3` (Docker Compose) bzw. `objectStore.enabled` (Helm), nur bei neuen Installationen. Einstellungen, Anforderungen an den Bucket und Folgen beschreibt die Seite [S3 storage](https://pages.cms.hu-berlin.de/iqb/testcenter/19.2/pages/storage-s3.html).
- Mit S3 enthalten Sicherungen von `make testcenter-backup` die Dateien der Arbeitsbereiche nicht; `make testcenter-backup` und `make testcenter-restore` weisen darauf hin. Der Bucket ist mit den Werkzeugen des Anbieters zu sichern, etwa über Versionierung.
- Das Backend startet nur, wenn es in den Speicher schreiben kann: Beim Start legt es eine Prüfdatei an und löscht sie wieder, ein Fehler nennt Bucket und Endpunkt bzw. das Verzeichnis. Das gilt auch für das Dateisystem; dort fielen fehlende Schreibrechte bisher erst beim ersten Hochladen auf.
- Neue Abhängigkeit des Backends: `async-aws/s3`.
- Die undokumentierte Umgebungsvariable `OVERRIDE_CONFIG` wird nicht mehr ausgewertet; das Backend wird nur noch über die einzeln benannten Umgebungsvariablen konfiguriert. Bisher konnte sie als INI-Text beliebige Einstellungen des Backends überschreiben, wurde vom Testcenter selbst seit 19.0.0 nicht mehr verwendet.
- Datenbank: Neue Spalte `workspaces.locked_at`. Während eines Uploads oder Löschvorgangs sperrt sie den Arbeitsbereich für weitere solche Aktionen. Bisher übernahm das eine Datei `.lock` im Workspace-Ordner, die mehrere Backend-Container ohne gemeinsames Laufwerk nicht teilen können.
- Helm: Der File-Server liefert die vom Superadmin hochgeladenen Bilder (Logo, Illustrationen) aus. Bisher fehlte dafür ein Eintrag in seiner nginx-Konfiguration, und die Bilder erschienen nicht.
- Ohne File-Server (`FILE_SERVER_ENABLED=false`) lädt das Frontend die vom Superadmin hochgeladenen Bilder vom Backend. Bisher fragte es dafür immer den File-Server, und die Bilder erschienen nicht.
- API: `DELETE /workspace/{ws_id}/files` löscht nur Dateien aus der Dateiliste des Arbeitsbereichs; andere Pfade erscheinen in der Antwort unter `did_not_exist`. Bisher löschte der Aufruf jede Datei im Speicher des Arbeitsbereichs, auch einzelne Dateien entpackter Ressourcen-Pakete und Anhänge, ohne zu prüfen, ob sie verwendet werden.
- API: `POST /asset-assignments` antwortet mit `400` und speichert nichts, wenn `assignments` fehlt oder ein Eintrag kein `slotName` (1–100 Zeichen) und kein `assetID` (Zahl oder `null`) hat oder ein `assetID` zu keinem hochgeladenen Bild gehört; kommt ein Slot mehrfach vor, gilt der letzte Eintrag. Bisher antwortete der Aufruf ohne `assignments` mit Erfolg, ohne etwas zu tun, und fehlerhafte, doppelte oder unbekannte Einträge endeten in Serverfehlern, wobei die im selben Aufruf geleerten Slots trotzdem geleert blieben.
- Die API-Dokumentation enthält die Routen für Anhänge (`/attachment…`, `/attachments…`) und Booklets (`/booklet/…`). Bisher fehlten sie, weil beim Zusammenführen der Spec-Dateien ein leerer Eintrag sie überschrieb.
- API: `GET /asset-assignments` antwortet ohne zugewiesene Slots mit `{}`. Bisher kam dann `[]`, ein Array statt eines Objekts.
- API: Die Routen für die vom Superadmin hochgeladenen Bilder (`/assets`, `/asset-assignments`, `/public/uploaded_assets/{name}`) sind in der API-Dokumentation beschrieben.
- (potenziell breaking) API: Die Route `POST /clear-cache` entfällt. Sie war nicht dokumentiert und damit nicht Teil der öffentlichen Schnittstelle. Sie sollte über den Header `Clear-Site-Data` den Browser-Cache leeren, wenn nach einem Fehler oder über den Knopf „Neu laden“ die Seite neu geladen wird. Nach einem Fehler wurde sie aber nie aufgerufen, und für den Knopf fehlten im Header die vom Standard verlangten Anführungszeichen.
- Helm: Das Chart lässt sich in jeden Namespace installieren. Bisher waren die Traefik-Ressourcen und die Redis-Adresse des File-Servers auf den Namespace `tc` festgelegt, und in einem anderen Namespace fehlten dem File-Server die Verbindung zu Redis und den Routen das Ziel.
- `make test-system-headed` führt alle konfigurierten Cypress-Specs nacheinander in einem sichtbaren Chromium-Fenster gegen die laufende Entwicklungsumgebung aus. Im Verzeichnis `e2e` startet `npm run test-system-headed` denselben Testlauf.

# 19.1.0

## Widgets

Widgets sind kleine Werkzeuge nach der Verona-Spezifikation, etwa ein Taschenrechner, ein Periodensystem oder ein Molekül-Editor. Das Testcenter öffnet sie auf zwei Wegen: auf Anforderung eines Players oder über einen Knopf in der Werkzeugleiste, den das Booklet anbietet. Widgets erscheinen in einem verschiebbaren Fenster, das die Unit nicht sperrt.

- Widgets für Player: Fordert ein Player ein Widget an, etwa der Aspect-Player ein Periodensystem oder einen Molekül-Editor, öffnet das Testcenter es mit den Parametern und dem Zustand vom Player und gibt das Ergebnis an den Player zurück. Schließt die Testperson das Fenster ohne Übernahme, erhält der Player nichts.
- Widgets in der Werkzeugleiste: Booklets ab Booklet-XSD 18.1 konfigurieren ein Widget einmal unter `<Widgets>` und bieten es über das Attribut `widgets` an `<Units>`, `<Testlet>` oder `<Unit>` an. Es gilt für alle Units darin, bis ein inneres Element selbst `widgets` setzt; `widgets=""` bietet keines an. Mehrere Widgets werden durch Leerzeichen getrennt, pro Modell höchstens eines. Die Parameter gehen unverändert an das Widget.
  ```xml
  <Widgets>
    <Widget id="calc" model="CALCULATOR">
      <Parameter key="JOURNAL_LINES">2</Parameter>
    </Widget>
    <Widget id="calcNoJournal" model="CALCULATOR">
      <Parameter key="JOURNAL_LINES">0</Parameter>
    </Widget>
  </Widgets>
  <Units widgets="calc">
    <Unit id="aufgabe1" label="Aufgabe 1"/>                            <!-- calc -->
    <Testlet id="teil2" widgets="calcNoJournal">
      <Unit id="aufgabe2" label="Aufgabe 2"/>                          <!-- calcNoJournal -->
      <Unit id="aufgabe3" label="Aufgabe 3" widgets="calc"/>           <!-- calc -->
    </Testlet>
    <Testlet id="ohneHilfsmittel" widgets="">
      <Unit id="aufgabe4" label="Aufgabe 4"/>                          <!-- keines -->
    </Testlet>
  </Units>
  ```
- Der Zustand eines Werkzeugleisten-Widgets, beim Taschenrechner die letzten Rechnungen, bleibt pro Unit erhalten, bis die Seite neu geladen wird.
- Schließt die Testperson den Taschenrechner aus der Werkzeugleiste, zeigt eine kleine, verschiebbare Anzeige oben rechts seine letzte Rechnung als Bild. Sie verschwindet, wenn die Testperson sie schließt, den Taschenrechner wieder öffnet oder die Unit wechselt, und wenn der Test pausiert oder endet. Ohne Journal (`JOURNAL_LINES` = 0) gibt es keine Anzeige.
- Widgets werden wie andere Ressourcen in den Arbeitsbereich hochgeladen. Pro Modell (z. B. `CALCULATOR`) ist nur ein Widget erlaubt; ein anderes Widget mit demselben Modell, etwa ein Taschenrechner eines anderen Anbieters, wird beim Hochladen abgelehnt. Neue Versionen desselben Widgets lassen sich dagegen neben den alten hochladen (z. B. `iqb-widget-calc-1.1.html` neben `iqb-widget-calc-1.0.html`); verwendet wird die höchste.
- Die Nutzung von Widgets in der Werkzeugleiste wird in den Logs festgehalten, beim Taschenrechner auch jede einzelne Rechnung (`WIDGET_OPENED`, `WIDGET_CLOSED`, `CALCULATOR_CALCULATION`).
- Neue Custom-Texts:
  - `booklet_widgetTitleCalculator`, `booklet_widgetTitlePeriodicTable`, `booklet_widgetTitleMoleculeEditor`: Fenstertitel und Beschriftung in der Werkzeugleiste („Taschenrechner“, „Periodensystem“, „Molekül-Editor“); andere Widgets tragen ihren Namen aus den Metadaten
  - `booklet_widgetClose`: Beschriftung des Schließen-Knopfs für Screenreader („Widget schließen“)
  - `booklet_widgetLoading`, `booklet_widgetStarting`: Anzeige, während das Widget lädt bzw. startet
  - `booklet_widgetUnavailable`: Anzeige, wenn das angeforderte Widget im Arbeitsbereich fehlt („Das Widget ist nicht verfügbar.“)
  - `booklet_widgetError`: Anzeige, wenn das Widget fehlschlägt („Im Widget ist ein Fehler aufgetreten.“)
  - `booklet_calculatorPeekTitle`: Titel der Anzeige der letzten Rechnung („Letzte Rechnung“)
  - `booklet_calculatorPeekClose`: Beschriftung des Knopfs zum Schließen der Anzeige der letzten Rechnung für Screenreader („Letzte Rechnung schließen“)

## Neue Funktionen
- Der Kurztitel einer Unit (Attribut `labelshort` im Booklet) lässt sich während des Tests anzeigen: im Kopfbereich über `header_content` = `UNIT_LABEL_SHORT`, auf der Navigationsleiste über `navbar_unit_label` = `LABEL_SHORT` und auf der Werkzeugleiste über den neuen Booklet-Parameter `toolbar_unit_label` = `LABEL_SHORT`. Fehlt der Kurztitel, wird der Titel der Unit angezeigt. `toolbar_unit_label` ersetzt `toolbar_show_unit_title`, das weiterhin ausgewertet wird, aber als veraltet gilt. Bisher wurde `labelshort` nur im Gruppen-Monitor angezeigt.
- Die Dialogboxen zum Beenden des Tests und zum Abmelden sowie die Begrüßung auf der Starter-Seite lassen sich über neue Custom-Texts anpassen, etwa um in Befragungen eine andere Anrede als „du“ oder eine andere Bezeichnung als „Test“ zu verwenden. Bisher waren diese Texte fest vorgegeben. (#1633)
  - `booklet_warningEndTestTitle`: Titel der Dialogbox zum Beenden des Tests („Sicher, dass du den Test beenden möchtest?“)
  - `booklet_stayButtonLabel`: Schalter „Hier bleiben“ in den Dialogboxen zum Verlassen eines Bereichs, zum Beenden des Tests und zum Abmelden
  - `booklet_warningLeaveCancelButtonLabel`: Schalter „Trotzdem weiter“ in den Dialogboxen zum Verlassen eines Bereichs und zum Beenden des Tests
  - `login_logoutDialogTitle`: Titel der Dialogbox zum Abmelden („Sicher, dass du dich abmelden möchtest?“)
  - `login_logoutDialogText`: Text der Dialogbox zum Abmelden; Zeilenumbrüche werden übernommen
  - `login_logoutDialogConfirmButtonLabel`: Schalter „Abmelden“ in der Dialogbox zum Abmelden
  - `login_starterGreeting`: Begrüßung auf der Starter-Seite („Schön, dass du da bist!“)
  - `login_starterPrompt`: Aufforderung unter der Begrüßung („Komm, wir legen los. Wähle einen Teil aus.“)
- Die Bibliotheken für automatische Kodierung sind auf Responses 5.4.0 und Coding-Scheme 3.5.0 aktualisiert. Damit werden die optionalen Partial-Credit-Einstellungen neuer Kodierschemata unterstützt.

## Änderungen
- Der Bestätigungsknopf im Bereich "Dateien" eines Workspace befindet sich nun oben und nicht mehr potentiell weit unten, nach der Liste der hochgeladenen Dateien.

## Fehlerbehebungen
- Verona-Module mit Metadaten im Format 3 (z. B. der Aspect-Player 3.1) werden beim Hochladen erkannt. Bisher wurden ihre Metadaten mit der Warnung „Wrong metadata-schema“ verworfen, Version und ID aus dem Dateinamen geraten und die Verona-Version der Player nicht geprüft.
- Geänderte gemeinsame Player-Parameter (`sharedParameters`) werden jetzt gespeichert. Bisher galt nach dem Neuladen oder Fortsetzen eines Tests wieder der zuerst gesetzte Wert. Außerdem lassen sich Parameter auf eine leere Zeichenfolge setzen; bisher wurde dieser Wert ignoriert.
- „Test beenden“ im Unit-Menü und die Aufforderung einer Unit, den Test zu beenden, fragen jetzt nach, wie bereits das Logo. Mit `silent_mode` entfällt die Nachfrage auf allen drei Wegen, außer der Test oder ein Block wird dabei gesperrt. Bisher fragten Unit-Menü und Unit nicht nach, das Logo dagegen auch mit `silent_mode`. (#1651)
- Ist der Brute-Force-Schutz (`BRUTE_FORCE_PROTECTION`) für eine Anmeldeart eingeschaltet, die Seite aber nicht über HTTPS aufgerufen, zeigt die Anmeldeseite einen entsprechenden Hinweis und sperrt die betroffene Anmeldung. Bisher blieb der Anmelde-Knopf nach dem ersten Versuch dauerhaft deaktiviert, weil Browser die für den Schutz nötige Verschlüsselungsfunktion nur über HTTPS bereitstellen.
- Bei der Anmeldung mit Kennwort, als Administrator:in und mit Code bleibt die Anmeldeschaltfläche während der gesamten ALTCHA-Prüfung deaktiviert, bis der Server die Prüfung abgeschlossen hat. Mehrfaches Absenden während der Prüfung wird verhindert.
- Wird eine hochgeladene Datei abgelehnt, weil eine gleichnamige Datei mit anderer ID, anderem Verona-Modul oder inkompatibler Version existiert, bleibt auch der Eintrag in der Datenbank unverändert. Bisher wurde er trotz der Fehlermeldung mit den Daten der abgelehnten Datei überschrieben, bis der Arbeitsbereich neu eingelesen wurde.
- Eine Ressource, deren ID bereits vergeben ist, wird beim Hochladen auch dann abgelehnt, wenn sie zusammen mit Units hochgeladen wird (etwa in einem ZIP-Archiv). Bisher wurde sie in diesem Fall nicht gegen die vorhandenen Ressourcen geprüft und gespeichert.
- Schnelles, mehrfaches Neuladen der Seite meldet nicht mehr ab. Schlägt das Laden der Systemkonfiguration fehl, erscheint die Fehlermeldung und die Anmeldung bleibt erhalten. Bisher wurde in diesem Fall abgemeldet und auf die Anmeldeseite weitergeleitet, auch wenn der Browser die Anfrage nur wegen des Neuladens abbrach. (#1591)

## Betrieb & Schnittstellen
- Konfiguration: Das Backend startet nicht mehr, wenn eine der Pflicht-Umgebungsvariablen (`DB_DATABASE`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `PASSWORD_SALT`, `PASSWORD_MIN_LENGTH`, `PASSWORD_PATTERN`, `ADMIN_INIT_PASSWORD`, `SERVER_KEY`, `BRUTE_FORCE_PROTECTION`) nicht gesetzt ist, sondern meldet die fehlende Variable. Bisher wurde sie stillschweigend als leerer Wert übernommen. Eine leer gesetzte Variable ist weiterhin erlaubt; mit den mitgelieferten Compose-Dateien ändert sich nichts.
- Datenbank: Der Typ `verona_module_type` kennt zusätzlich den Wert `widget`. Das Update leert außerdem die Prüfsummen aller Arbeitsbereiche (`workspaces.workspace_hash`), damit bereits hochgeladene Module mit Metadaten im Format 3 neu eingelesen werden; der erste Start nach dem Update liest deshalb alle Arbeitsbereiche neu ein und dauert bei großen Installationen länger.
- Update: `make testcenter-update` endet, wenn man nach einem fehlgeschlagenen Daten-Backup oder nach übersprungenen Migrationsskripten das Fortfahren ablehnt. Bisher meldete das Skript zwar „update script finished“, spielte die neue Version aber trotzdem ein.
- Konfiguration: Die Umgebungsvariable `DOCKER_DAEMON_MTU` entfällt; das Update-Skript entfernt sie aus der `.env.prod`. Die MTU des Docker-Netzwerks wird nicht mehr in den Compose-Dateien gesetzt, sondern folgt der Voreinstellung des Docker-Daemons des Hosts.
- Konfiguration: Die Datei `config/traefik/tls-options.yml` entfällt; Traefik verwendet seine eigenen TLS-Voreinstellungen. Bei Installationen via docker-compose wurde die Datei nie geladen, dort ändert sich nichts. Neue Installationen über Helm setzen keine eigene Liste von Cipher-Suites mehr.
- Konfiguration: Der Brute-Force-Schutz (`BRUTE_FORCE_PROTECTION` in `.env.prod-template`) ist bei Neuinstallationen via docker-compose ausgeschaltet.
- Datenbank und API: Die Tabelle `files` hat die neue Spalte `verona_model` mit dem Modell aus den Verona-Metadaten 3.1, bei Widgets z. B. `PERIODIC_TABLE`, bei Playern der unterstützte Definitionstyp. Die Dateiliste eines Arbeitsbereichs (`GET /workspace/{ws_id}/files`) liefert es als `info.veronaModel` (siehe Widgets).
- API: `GET /test/{test_id}` liefert zusätzlich `widgets`: für jedes Widget-Modell des Arbeitsbereichs Pfad und Name des Widgets mit der höchsten gültigen Version (siehe Widgets).
- API: Berichte (`GET /workspace/{ws_id}/report/{type}`) ohne den optionalen Parameter `dataIds` umfassen alle Gruppen bzw. alle System-Checks des Arbeitsbereichs. Bisher brachen Log-, Antwort- und Review-Berichte mit einem SQL-Fehler ab, und der System-Check-Bericht war leer. (#1614)

# 19.0.0

## Umstieg von MySQL auf PostgreSQL

Testcenter verwendet PostgreSQL 18.4 statt MySQL. Das Update überträgt die vorhandenen MySQL-Daten **nicht**: Die
Anwendung startet mit einer leeren PostgreSQL-Datenbank im neuen Volume `postgres_vol`, das alte Volume `db_vol`
bleibt unverändert liegen. Workspaces, ihre Dateien und die Logins aus den Testtaker-Dateien entstehen beim ersten
Start automatisch neu; Testergebnisse, Logs, Reviews und alle Admin-Konten gehen verloren. Danach existiert nur das
Konto `super` mit dem Passwort aus `ADMIN_INIT_PASSWORD`, das sofort geändert werden sollte. Wer aktualisiert,
sollte vorher die noch benötigten Ergebnisse exportieren.

Vorbereitung, Ablauf, Zugriff auf die alten Daten und Rollback beschreibt
[Transition from MySQL to PostgreSQL](https://github.com/iqb-berlin/testcenter/blob/master/docs/transition-to-postgres.md). Dort stehen auch die Einzelheiten zu den
folgenden Punkten:

- Die Variablen für Datenbankverbindungen heißen jetzt neutral `DB_*`. Es gibt keinen Rückfall auf alte
  `MYSQL_*`-Namen oder alternative `POSTGRES_*`-Namen. `make testcenter-update` passt `.env.prod` automatisch an.
- Das Helm-Chart verwendet PostgreSQL auf Port 5432; Werte und Secret-Schlüssel ändern sich.
- Eigene Backend-Images brauchen die PHP-Erweiterung `pdo_pgsql`. Die Erweiterung `pdo_mysql` ist nicht mehr nötig.
- Zeitstempel, die die API unverändert aus der Datenbank ausliefert (`reviewtime` und `createdAt`), tragen jetzt
  einen UTC-Offset und gegebenenfalls Nachkommastellen. Clients müssen den Offset auswerten.

## Neue Funktionen
- Beim Ändern des eigenen Kennworts muss nun zusätzlich das aktuelle Kennwort eingegeben werden, um die Änderung zu bestätigen. Dies betrifft nicht das Zurücksetzen eines fremden Kennworts durch Super-Admins.
- Super-Admin: Beim Löschen von Administrator:innen muss nun zusätzlich das eigene Kennwort eingegeben werden, um die Löschung zu bestätigen.
- Super-Admin: Beim Löschen von Arbeitsbereichen muss nun zusätzlich das eigene Kennwort eingegeben werden, um die Löschung zu bestätigen.
- Anmeldungen ohne Kennwort lassen sich für eine Installation vollständig abschalten (`REQUIRE_LOGIN_PASSWORD`, siehe Technisches). Ist das eingeschaltet, werden Logins ohne Kennwort abgewiesen und Testtakers-Dateien mit solchen Logins als fehlerhaft gemeldet; ausgenommen sind Logins im Modus `sys-check-login`.

## Änderungen
- Codes werden nun unabhängig von Groß- und Kleinschreibung akzeptiert. Das betrifft sowohl den Login-Code (z. B. für Testhefte, die über einen Code ausgewählt werden) als auch das Freigabewort für gesperrte Testheft-Bereiche (`CodeToEnter`).
- Hochgeladene XML-Dateien werden wieder gegen ihr XSD-Schema geprüft; Verstöße gegen das Schema verhindern den Upload.
- (breaking) XML-Dateien werden nur noch akzeptiert, wenn sie eine unterstützte Schema-Version angeben; welche das sind, zeigt die Dateiansicht des Arbeitsbereichs.
- Die Dokumentation der Login-Modi gibt an, dass Anmeldungen in `monitor-group` und `monitor-study` nach 5 fehlgeschlagenen Anmeldeversuchen gesperrt werden, bis 30 Minuten seit dem letzten Fehlversuch vergangen sind.

## Fehlerbehebungen
- (breaking) Die Beschriftungen im Systemcheck und in den CSV Reports verwenden die korrekte Schreibweise „Betriebssystem“, „Betriebssystemversion“, „Fenstergröße“, „Browserversion“, „Browsersprache“, „Bildschirmauflösung“ und „Eingabeelementen“.
- (breaking) Die Zeiteinheit für Millisekunden wird in der Booklet-Konfiguration, im Systemcheck und in neuen CSV-Exporten von Systemcheck-Berichten korrekt als `ms` statt `Ms` geschrieben.
- Nach einer erfolgreichen Anmeldung wird der Zähler für fehlgeschlagene Anmeldeversuche zurückgesetzt. Damit führt die vorherige Prüfung eines kennwortgeschützten Login-Namens nicht mehr schrittweise zu einer späteren Sperre.
- In der Gruppenüberwachung sind „Weiter“, „Pause“, „Springe zu“ und „Test entsperren“ deaktiviert, solange kein Test ausgewählt ist. Bisher ließen sie sich anklicken und meldeten lediglich „Keine Tests betroffen“ – etwa direkt nach dem Öffnen einer Gruppe, solange die Liste der Sitzungen noch nicht geladen war.
- In der Gruppenüberwachung zeigen die Zustände „Test noch nicht gestartet“, „Seite wurde verlassen oder Browserfenster geschlossen“, „Test ist 5 Minuten oder länger inaktiv“ und „Test läuft“ (Polling-Verbindung) wieder ein Symbol; seit Version 18.2.0 blieb es leer. Live- und Polling-Verbindung haben zudem wieder unterschiedliche Symbole (gefüllt bzw. umrandet), seit 18.0.0 sahen sie gleich aus.
- „Verbleibende Zeit“ wird im Review-Modus nicht länger angezeigt, wenn keine Zeitbeschränkung gesetzt ist.
- Interne Endpunkte des Broadcast-Service erfordern nun eine Anmeldung und sind nicht mehr öffentlich erreichbar; die Zugangstoken für dessen WebSocket-Verbindungen werden nun zufällig vergeben.
- Beim Herunterladen von Arbeitsbereichs- und Testressourcen wird der angeforderte Dateipfad nun strikt auf den jeweiligen Arbeitsbereich begrenzt.
- Ein bereits vergebener Name beim Anlegen oder Umbenennen eines Workspaces und beim Anlegen eines Benutzers wird als „Konflikt mit vorhandenen Daten“ gemeldet. Bisher erschien „Fehlerhafte Daten“, was einen doppelten Namen nicht von einer unvollständigen Eingabe unterschied.
- Meldet ein Player beim Start keine Verona-Version (weder `apiVersion` noch `metadata.specVersion`), erscheint die Fehlermeldung „Unbekannte Verona-Version“. Bisher brach der Start mit einem unverständlichen Programmfehler ab.
- Sicherheitsproblem behoben: Angemeldete Personen können nur noch Antworten, Unit-Zustände und Kommandos ihrer eigenen Tests abrufen. Bisher ließen sich über die Test-ID auch die Antworten anderer Testtakers im selben Arbeitsbereich lesen und deren Kommandos als ausgeführt markieren.
- Reviews können nur noch in den Modi `run-review` und `run-trial` angelegt, geändert und gelöscht werden; in anderen Modi antworten die Review-Endpunkte unter `/test/{test_id}` mit `403`.
- Bricht die Verbindung eines Testtakers unbemerkt ab (z. B. durch einen Netzwerkausfall), zeigt die Gruppenüberwachung sie nach spätestens einer Minute als verloren an. Bisher blieb der Test weiter als verbunden angezeigt.
- Die Dokumentation der Login-Modi weist für `run-demo` und `sys-check-login` korrekt aus, dass bei jedem Einloggen ein neuer Teilnehmer angelegt wird. Bisher war das dort nur für `run-hot-restart` angegeben, obwohl sich die beiden anderen Modi bereits so verhielten.
- (breaking) Die CSV-Exporte schließen jede Zelle einschließlich der Kopfzeile in Anführungszeichen ein, sodass Semikolons, Anführungszeichen und Zeilenumbrüche in einem Wert in ihrer Zelle bleiben. Bisher war die Spalte `logentry` im Log-Export nicht eingeschlossen, sodass solche Log-Einträge beim Öffnen in Excel auf zusätzliche Spalten oder Zeilen verteilt wurden; sie enthält jetzt den gespeicherten Eintrag unverändert (`\"` statt `""`). Außer beim Systemcheck-Export war die Kopfzeile bisher nicht eingeschlossen, und der Systemcheck-Export ersetzte Anführungszeichen in Werten durch `` ` ``.

## Technisches
- Beim Löschen einer Anhang-Datei wird die zugehörige Datei nun auch von der Festplatte entfernt. Bisher blieb sie liegen, sodass gelöschte Anhänge weiter Speicherplatz belegten und nicht tatsächlich entfernt wurden.
- Der Testmodus des Backends (Umschaltung per `TestMode`-Header, nur für die API- und E2E-Tests gedacht) muss nun ausdrücklich mit der neuen Umgebungsvariable `ALLOW_TEST_MODE=true` erlaubt werden; ohne sie wird der Header ignoriert. Die Entwicklungsumgebung (`docker-compose.dev.yml`) setzt sie; in Produktivinstallationen darf sie nicht gesetzt werden.
- Das Backend beschränkt PHP-Dateizugriffe per `open_basedir` auf `/var/www/testcenter/` und `/tmp/`. Deployments, die Anwendungs- oder Datenverzeichnisse außerhalb dieser Pfade ablegen, müssen den Wert in `backend/config/local.php.ini` anpassen.

### Schnittstellenänderungen (breaking)
- Schema-Verweise in XML-Dateien (`xsi:noNamespaceSchemaLocation`) werden nur noch als Permalink der Form `https://w3id.org/iqb/spec/<repo>/<version>` erkannt. Die alten GitHub-URLs der Form `…/testcenter/<version>/definitions/vo_<Typ>.xsd` werden abgelehnt.
- `PATCH /user/{user_id}/password` verlangt bei einer Selbstbedienungs-Kennwortänderung (also wenn `user_id` der ID des anfragenden Nutzers entspricht) zusätzlich das Feld `oldPassword` im Request-Body; es wird gegen das aktuelle Kennwort des anfragenden Nutzers geprüft. Clients, die diesen Endpunkt zur eigenen Kennwortänderung nutzen und `oldPassword` nicht mitsenden, erhalten `400`. Beim Zurücksetzen eines fremden Kennworts durch Super-Admins ändert sich nichts, `oldPassword` bleibt dort unbenutzt.
- `DELETE /users` verlangt zusätzlich das Feld `p` (Passwort des anfragenden Nutzers) im Request-Body; es wird gegen das aktuelle Kennwort des anfragenden Super-Admins geprüft. Clients, die diesen Endpunkt nutzen und `p` nicht mitsenden, erhalten `400`.
- `DELETE /workspaces` verlangt ebenfalls zusätzlich das Feld `p` (Passwort des anfragenden Nutzers) im Request-Body, aus demselben Grund und mit denselben Auswirkungen wie bei `DELETE /users`.
- `PUT /workspace`, `PATCH /workspace/{ws_id}` und `PUT /user` antworten auf einen bereits vergebenen Namen mit `409`. Bisher war es `400`, das damit sowohl den Namenskonflikt als auch einen unvollständigen oder ungültigen Request-Body meldete; für letztere bleibt es bei `400`. Clients, die den Konflikt an `400` erkennen, müssen angepasst werden.
- Der File-Server antwortet mit `403`, wenn ihm der Zugriff auf eine vorhandene Datei verwehrt ist, und mit `500` bei einem internen Fehler. Bisher meldete er in beiden Fällen `404`, sodass sich eine fehlende Berechtigung und ein Serverfehler nicht von einer fehlenden Datei unterscheiden ließen; die API-Dokumentation führte beide Codes bereits auf.

### API-Verhalten
- `GET /test/{test_id}/unit/{unit_name}`, `GET /test/{test_id}/commands` und `PATCH /test/{test_id}/command/{command_id}/executed` antworten mit `403`, wenn der Test nicht zur anfragenden Person gehört, wie die übrigen Endpunkte unter `/test/{test_id}`.
- `GET /system/config` liefert im neuen Feld `xmlSchemaVersions` je Dateityp das Schema-Repository sowie die niedrigste und höchste unterstützte Hauptversion.
- `GET /test/{test_id}/commands` mit `lastCommandId` liefert die Kommandos des angefragten Tests, statt mit einem Serverfehler abzubrechen. Bisher suchte der Endpunkt den Zeitstempel allein über die ID; da ein an mehrere Tests geschicktes Kommando dieselbe ID auf mehreren Zeilen trägt, brach die Abfrage ab. Die Testanwendung selbst sendet `lastCommandId` nicht; betroffen waren nur Anwendungen, die die API direkt nutzen.
- `GET /workspace/{ws_id}/report/{type}` und `GET /reviews/export` werten den `Accept`-Header jetzt gleich aus: Media-Type-Parameter wie in `text/csv;charset=utf-8` werden ignoriert, aus einer Liste gewinnt der erste lieferbare Typ. Bisher verlangte der Report-Endpunkt exakt `text/csv` und lieferte sonst kommentarlos JSON – auch bei `text/csv;charset=utf-8`, also genau dem Wert, den die Spezifikation als Antwort-Media-Type ausweist. Die Vorgabe bei fehlender oder nicht erfüllbarer Angabe bleibt unverändert (JSON für die Report-Endpunkte, CSV für `GET /reviews/export`).
- Die Endpunkte unter `/assets` liefern Fehler nun wie alle anderen Endpunkte als Text über den zentralen ErrorHandler, also mit `Error-ID`-Header. Bisher lieferten sie stattdessen ein JSON-Objekt der Form `{"error": "..."}` ohne `Error-ID` und waren damit der letzte verbliebene Sonderfall im Backend.
- Anfragen an nicht existierende Routen werden wie jeder andere Fehler über den zentralen ErrorHandler behandelt und liefern einen Text im Body. Bisher lieferten sie einen `404` ohne Body-Text und waren damit die einzige Fehlerantwort des Backends ohne Text.
- Bei internen Serverfehlern (Status `5xx`) enthält der Antwort-Body keine internen Fehlerdetails mehr, sondern einen allgemeinen Text; die vollständige Meldung steht wie bisher im Server-Log und ist über den `Error-ID`-Header auffindbar. Die für Clients gedachten `4xx`-Meldungen bleiben unverändert.
- Der File-Server schickt bei `403` und `500` einen `Error-ID`-Header (`fs-` gefolgt von der nginx-Request-ID) und schreibt dieselbe ID in sein Log.
- Antworten mit Datei-Inhalten (Downloads von Arbeitsbereichs- und Testressourcen über das Backend sowie Auslieferungen des File-Servers) senden `Cache-Control: private`, damit geteilte Caches wie ein CDN diese authentifizierten Antworten nicht speichern und ohne erneute Prüfung ausliefern; der private Browser-Cache bleibt möglich.
- Das Feld `laststate` in `GET /workspace/{ws_id}/report/response` ist anders formatiert: ein Leerzeichen nach den Doppelpunkten, eine andere Reihenfolge der Schlüssel und `\uXXXX`-Escapes als das Zeichen, für das sie stehen. Der Inhalt ist unverändert, wer den Wert als JSON einliest, ist nicht betroffen.

### API-Dokumentation
- Die API-Dokumentation von `GET /workspace/{ws_id}/report/log` deklariert `timestamp` als Zahl und führt das Feld `originalUnitId` auf. Bisher war `timestamp` als `string` deklariert, obwohl der Endpunkt immer eine Zahl geliefert hat, und `originalUnitId` fehlte ganz, obwohl es in beiden Formaten enthalten ist.
- Die Zeitstempel-Felder `reviewtime`, `date` in `SysCheckReport` und `latest_modification_ts` sind in der API-Dokumentation mit ihrem tatsächlichen Format deklariert. Bisher stand dort `format: date-time` (RFC 3339, also `2021-07-29T10:00:00Z`), ein Format, das kein Feld jemals geliefert hat; aus der Spezifikation generierte Clients konnten diese Werte nicht einlesen.
- Das Feld `responses` im Schema `ResponseReport` (`docs/api/components.spec.yml`, Endpunkt `GET /workspace/{ws_id}/report/response`) ist als Array von Response-Teil-Objekten (`id`, `content`, `ts`, `responseType`) deklariert. Bisher stand dort `type: string`, obwohl die Antwort schon immer ein solches Array enthielt und das zugehörige Beispiel es bereits korrekt darstellte.
- Die API-Dokumentation führt die Fehlerantworten `400` und `409` von `PUT /workspace`, `PATCH /workspace/{ws_id}`, `PUT /user` und `PATCH /user/{user_id}/password` jetzt auf, samt der Ursachen, die zu ihnen führen. Bisher waren sie dort nicht dokumentiert.
- Der `Accept`-Header ist in der API-Dokumentation der Endpunkte `GET /workspace/{ws_id}/report/log`, `.../report/response` und `.../report/sys-check` jetzt als Parameter aufgeführt. Bisher war er dort nicht dokumentiert, obwohl alle drei Endpunkte wahlweise CSV oder JSON liefern; die Beschreibungen aller Report-Endpunkte nennen zudem den jeweiligen Standardwert.
- Für alle Fehlerantworten (4xx/5xx) ist in der API-Dokumentation (`docs/api/*.spec.yml`) nun dokumentiert, dass sie einen Body-Text enthalten.

### Betrieb und Installation
- Neue Umgebungsvariable `REQUIRE_LOGIN_PASSWORD` (Standard `false`, Helm: `config.backend.requireLoginPassword`). Mit `true` verweigert das Backend jede Anmeldung ohne Kennwort außer im Modus `sys-check-login`, und die Dateiprüfung meldet Testtakers-Dateien mit solchen Logins als fehlerhaft. Da die Arbeitsbereichsdateien beim Start neu eingelesen werden, sind nach dem Einschalten und einem Neustart alle Testtakers-Dateien mit mindestens einem Login ohne Kennwort samt all ihrer Logins nicht mehr nutzbar, bis jeder Login ein Kennwort hat.
- nginx im Frontend-Container und die Traefik-Route im Helm-Chart leiten nur noch `/bs/public/ws` an den Broadcast-Service weiter statt aller Pfade unter `/bs/public/`. Wer einen eigenen Reverse-Proxy vor den Broadcast-Service schaltet, muss dessen Weiterleitung ebenso auf diesen einen Pfad beschränken; das Backend erreicht die übrigen Endpunkte weiterhin intern über `http://broadcaster:3000`.
- Installer und `make testcenter-update` setzen einen zufälligen `SERVER_KEY`, wo noch der Standardwert `Secret` steht. (breaking) Im Helm-Chart ist `secret.backend.serverKey` jetzt ein Pflichtwert ohne Standard, bisher `Secret`.
- Neue Umgebungsvariable `XML_SCHEMA_VALIDATION` (Standard: `true`) schaltet die Prüfung hochgeladener XML-Dateien gegen ihr XSD-Schema ein oder aus.
- Der erste System-Administrator wird jetzt unabhängig von `NO_SAMPLE_DATA` angelegt. Bisher unterdrückte `NO_SAMPLE_DATA=yes` neben den Beispieldaten auch seine Anlage: Eine so aufgesetzte Neuinstallation hatte überhaupt kein Konto, und niemand konnte sich anmelden.
- Der Standardwert für `BRUTE_FORCE_PROTECTION` in `.env.prod-template` ist in Anführungszeichen gesetzt. Bisher führte er beim Einlesen der Datei zum Fehler `login: Cannot possibly work without effective root`. Installationen, die bereits über Version 18.2.0 aktualisiert wurden, sollten die Zeile in ihrer `.env.prod` manuell auf `BRUTE_FORCE_PROTECTION='admin login person'` setzen.
- Die neuen Kommandos `make testcenter-backup` und `make testcenter-restore BACKUP=<verzeichnis>` sichern Datenbank und Backend-Dateien gemeinsam und stellen sie gemeinsam wieder her. Ein Backup ist ein Verzeichnis unter `backup/` mit UTC-Zeitstempel. Was ein Set enthält, was separat gesichert werden muss und welche Werte aus `.env.prod` zu einem Set passen müssen, beschreibt [Installation and Update](https://pages.cms.hu-berlin.de/iqb/testcenter/pages/installation-prod.html).
- Das Backup, das `make testcenter-update` vor der Aktualisierung anlegt, ist nun ein solches Backup-Set und lässt sich mit `make testcenter-restore` wiederherstellen.
- `install.sh` und `update.sh` sind nun schlanke, versionsunabhängige Bootstrap-Skripte: Sie ermitteln nur noch die gewünschte Release-Version und laden anschließend die eigentliche Installations- bzw. Update-Logik der passenden Release-Version nach (`scripts/installer.sh` bzw. `scripts/updater.sh`). Der bisherige Mechanismus, bei dem `install.sh`/`update.sh` sich selbst mit der Zielversion verglichen und sich bei Abweichung durch sich selbst ersetzten, entfällt damit.
  - Bei `update.sh` wird `scripts/updater.sh` dabei zweimal geladen: einmal aus der aktuell installierten Version (für Backup und Migrationsskripte, deren Logik zur tatsächlich laufenden Installation passen muss) und einmal aus der Zielversion (für Datei-Updates, Einstellungen und Neustart).
- Der Backend-Container fährt beim Stoppen geordnet herunter und endet mit Exit-Code 0. Bisher reagierte er nicht auf das Stopp-Signal, wurde nach 10 Sekunden per SIGKILL beendet (Exit-Code 137) und brach dabei laufende Anfragen ab. Stoppen, Neustarten und Aktualisieren dauern entsprechend 10 Sekunden kürzer.
- Die neue Umgebungsvariable `COMPOSE_PROJECT_NAME` benennt Container, Volumes und das Docker-Netzwerk, sodass etwa eine Dev- und eine Produktivinstallation auf demselben Host parallel laufen können. Das Netzwerk heißt nun wie das Compose-Projekt statt fest `testcenter`; ohne die Variable ist das wie bisher der Name des Installationsverzeichnisses.
- Das Einlesen der Arbeitsbereichsdateien beim Start ist etwa dreimal schneller als vorher und geschieht je Arbeitsbereich nun vollständig oder gar nicht; bisher blieben bei einem Abbruch die bis dahin gelesenen Dateien in der Datenbank zurück.

# 18.3.0

## Änderungen
- Ein Klick auf das Logo während eines laufenden Tests führt nicht mehr auf eine Zwischenseite mit Statusinformationen.
- Navigationsknöpfe sind nicht mehr deaktiviert, wenn nicht weiternavigiert werden kann. Somit haben Testlinge die Möglichkeiten den Knopf zu benutzen und über die erscheinende Meldung zu erfahren, warum es nicht weitergeht.
- Freigabewörter werden in den entsprechenden Modi nicht mehr voreingetragen. Hier war eine Änderung nötig, da das alte
  Verfahren nicht für die neue Codeeingabe über Symbole funktioniert. Stattdessen wird das Freigabewort nun angezeigt
  und muss abgeschrieben werden.
- Kurzmeldungen (Snackbar), die kurz nacheinander ausgelöst werden, werden nun gestapelt angezeigt, statt dass eine neue Meldung die vorherige sofort ersetzt.
- Der Dialog zur Fehlerbehandlung wurde visuell und inhaltlich überarbeitet.
  - Fehler werden nun in einem Dialog angezeigt, statt auf eine eigene Statusseite zu navigieren.
  - Es gibt nun keine Möglichkeit mehr, Fehlerberichte automatisch auf GitHub hochzuladen oder als Datei herunterzuladen. Diese Funktionen wurden in der Vergangenheit selten bis nie benutzt. Das betrifft auch die zugehörigen Konfigurationsmöglichkeiten für Super-Admins.
  - Es gibt kein automatisches Neuladen der Anwendung mehr. Erst wenn der Dialog geschlossen wird, wird die Anwendung neu geladen.
  - Der Stacktrace eines Fehlers wird nun auch in den Fehlerdetails (nicht mehr nur in der Browser-Konsole) angezeigt. Dies soll dabei helfen, selten und scheinbar zufällig auftretende Fehler anhand eines gemeldeten Fehlers genauer nachvollziehen zu können.
- Die Standardtexte folgender custom-texts wurden angepasst: `booklet_warningLeaveTimerBlockTextPrompt`,
  `booklet_warningLeaveTextPrompt-testlet`, `booklet_warningLeaveTextPrompt-unit`. Die abschließende Frage
  "Trotzdem weiterblättern?" wurde entfernt, da diese Entscheidung bereits eindeutig durch die Beschriftung der
  Dialog-Knöpfe ("Hier bleiben" / "Trotzdem weiter") abgebildet wird.
  - **Hinweis für Testheft-Ersteller:innen:** Wurde für eines dieser drei custom-texts ein eigener Text hinterlegt,
    sollte dieser geprüft und ggf. entsprechend gekürzt werden, damit er nicht weiterhin redundant nach dem
    Weiterblättern fragt.
- Der custom-text `booklet_codeToEnterWarning` wurde entfernt.
- Alle Vorkommen von "System-Check" wurden durch die einheitliche Schreibweise "Systemcheck" ersetzt. Das betrifft
  Seitentitel, Menüeinträge und Schaltflächen sowie die Beschriftungen und Standardtexte der custom-texts
  `syscheck_intro` und `syscheck_report_aboutPassword`.
- Auf der Startseite des Systemchecks wird nicht mehr auf den "grünen Schalter" verwiesen, da die entsprechende
  Schaltfläche nicht mehr grün ist.

## Fehlerbehebungen
- Testheft-Anzeige: Beim (Neu-)Start eines Tests gab es bisher eine sichtbare Unterbrechung zwischen zwei unterschiedlichen Ladeanzeigen (erst ein einfacher Text ohne Fortschrittsanzeige, kurz danach ein Fortschrittsbalken, mit einer kurzen leeren Lücke dazwischen) und die Adresse im Browser wechselte sichtbar, bevor die erste Aufgabe tatsächlich bereit war. Es wird nun durchgehend dieselbe Fortschrittsanimation angezeigt, und es wird erst dann zur ersten Aufgabe gewechselt, wenn diese vollständig geladen ist.
  - Dabei wurde außerdem ein Fehler behoben, durch den beim Wechsel in einen noch nicht fertig geladenen Aufgabenblock (z.B. bei aktiviertem "lazy loading") unter Umständen kurzzeitig eine leere/weiße Fläche statt der Ladeanimation angezeigt wurde.
- Die automatisierten Systemtests für Hot-Restart und Hot-Return wählen beim Ergebnisdownload nun die vorgesehene
  Login-Gruppe unabhängig von der Reihenfolge der Ergebniszeilen aus.
- Workspace-Admin:
  - In der Dateien-Ansicht wird der Tooltip mit Information bzw. Warnungen zu einer Datei nicht mehr abgeschnitten.
- Testheft-Anzeige: Beim Verlassen einer Aufgabe zurück ins Startmenü erschienen bisher unter Umständen zwei Bestätigungsdialoge nacheinander (etwa bei einem zeitbeschränkten Block oder einer Bereichssperre). Es erscheint nun nur noch ein einziger, zusammengeführter Dialog.
- In den Review-Modi wird die Aufgaben-Übersicht nun angezeigt, auch wenn die Booklet-Konfiguration
  (`toolbar_show_unit_list`) dies nicht vorsieht.
- Beim Beenden eines Tests wird dieser nun zuverlässig gesperrt, sofern über `lock_test_on_termination` konfiguriert.
  Bisher wurde die Sperre erst nach dem Wechsel ins Startmenü angefordert und daher unter Umständen nicht mehr
  ausgeführt.
- Der Hinweisdialog, der bei unterbundener Navigation erscheint, zeigte immer die Überschrift "Anleitung" anstelle der
  jeweils vorgesehenen.
- Nach einem Sitzungsfehler wird die Anwendung beim Schließen des Fehlerdialogs nun korrekt neu geladen und die
  gespeicherten Anmeldedaten werden verworfen.
- Ist beim Verlassen einer Aufgabe kein Testheft vorhanden, wird nun ein Fehler angezeigt. Bisher wurde auf eine
  Statusseite umgeleitet, von der aus der Test nur beendet werden konnte, ohne die Ursache beheben zu können.
- Super-Admin: Wird beim Setzen/Entziehen des Super-Admin-Status ein falsches (eigenes) Kennwort eingegeben, erscheint die Meldung nun direkt im Dialog und der Dialog bleibt für einen erneuten Versuch geöffnet. Bisher erschien stattdessen der allgemeine, technische Fehlerdialog, und der Passwort-Dialog hatte sich bereits geschlossen, sodass der gesamte Vorgang (Auswahl, Aktion) wiederholt werden musste.
- Auf der Codeeingabemaske im Testablauf wird nun korrekt der custom-text `booklet_codeToEnterPrompt` unter der
  Überschrift angezeigt.

## Technisches
- Die App-Einstellungen `bugReportTarget` und `bugReportAuth` (Ziel-Repository und GitHub-Token für automatische
  Fehlerberichte) werden nicht mehr verwendet und sind aus dem Super-Admin-Bereich entfernt. Ein dort hinterlegtes
  Token hat keine Funktion mehr und sollte ggf. widerrufen werden.
- Alle Logs, die in die Log-Datei des Adminbereichs geschrieben werden, sind nun dokumentiert:
  `docs/pages/logging.md`.

# 18.2
## Neue Funktionen
- Bei der Installation können Mindestlänge und Muster für Superadmin-Passwörter gesetzt werden. Diese werden im Adminbereich validiert und etwaige Probleme angezeigt.
  - Bei der Gelegenheit wurden die entsprechenden Dialoge etwas verbessert.

## Änderungen
- Der custom-text "booklet_console_warning" wurde entfernt.
- Kommentare:
  - Die Überschrift der Kommentarliste im Kommentar-Panel wurde von „alle Kommentare zu diesem Testheft“ zu „Kommentare zum gesamten Testheft“ geändert, um den Inhalt besser zu beschreiben.
  - Visuelle Verbesserungen im Kommentar-Panel: mehr Abstand zwischen Einträgen, Einträge auf 2 Zeilen begrenzt, Panel mit maximaler Breite versehen, damit der Hauptbereich immer sichtbar bleibt.

## Fehlerbehebungen
- Der Hinweistext bei Navigation aus einer Aufgabe im Review-Modus, die ein vollständiges Ansehen oder Beantworten erzwingt (force_presentation/reponse_complete), wurde korrigiert.
- Die Knöpfe `navbar_forward_button` und `navbar_backward_button` werden nur noch bei gültigen Konfigurationswerten angezeigt (bisher erschienen sie bei jedem Wert außer `HIDDEN`).
- Seitennavigation über `navbar_forward_button`/`navbar_backward_button`, die den Anfang bzw. das Ende überschreiten werden nun verhindert; stattdessen erscheint ein entsprechender Hinweis.
- Klick auf das Logo überspringt nun nicht mehr Dialoge in beschränkten Blöcken; z.B. war es vorher möglich das Dialogfenster von zeitbeschränkten Blöcken zu überspringen.

## Technisches
- Das Kennwort des automatisch angelegten superadmin kann nun via Umgebungsvariable `ADMIN_INIT_PASSWORD` gesetzt werden.
  - Das hierbei verwendete Kennwort wird nicht mehr in den Logs angezeigt.
- Neue Umgebungsvariable `HSTS_ENABLED`: Damit kann der Strict-Transport-Security-Header abgeschaltet werden.
- Neue Umgebungsvariable `SERVER_KEY` zur zentralen Konfiguration des Server-Schlüssels.
- Neue Umgebungsvariable `PASSWORD_MIN_LENGTH`
- Neue Umgebungsvariable `PASSWORD_PATTERN`
- Brute-Force-Schutz für Anmeldungen:
  - Wenn aktiv, muss der eigene Browser bei der Anmeldung als Admin, Login und bei Codeeingabe eine sogenannte Challenge errechnen. Dies verlangsamt den Anmeldeprozess ein wenig, schützt aber den Testcenter Server vor Bot-Angriffen.
  - Aktivierbar über die neue Umgebungsvariable `BRUTE_FORCE_PROTECTION` in `.env.prod`.
- Die Backend-Konfigurationsdatei `config/config.ini` wurde entfernt. Das Backend schreibt nicht länger die Werte der Umgebungsvariablen in die Datei, sondern nutzt diese direkt. Alle anderen Werte in dieser Datei haben definierte Standardwerte direkt im Code.
- Die Bibliothek zur automatischen Kodierung wurde auf `@iqb/responses` 5.2.2 aktualisiert.

# 18.1.1
## Änderungen
- Folgende custom-texts haben keine Funktion mehr und wurden entfernt:
  - booklet_loadingBlock
  - booklet_loadingUnit
  - booklet_unitLoadingUnknownProgress
  - booklet_unitLoadingPending
  - booklet_unitLoading

## Fehlerbehebungen
- In einigen Anwendungsbereichen erschien keine Scrollbar, wenn der Seiteninhalt den sichtbaren Bereich überragt. Das
  ist nun behoben. Es betrifft:
  - Informationsseiten auf der Fußzeile (Impressum, Datenschutz, Barrierefreiheit)
  - Superadmin-Einstellungen
  - Systemcheck
  - Dateiliste im Workspace-Admin-Bereich
- Bei dem Warndialog zum Verlassen ein zeitbeschränkten Blocks gilt ein Klicken neben den Dialog als Abbruch und führt zum Verbleiben im Block.

# 18.1.0
## Neue Funktionen
- Der Header kann während des Testablaufs ausgeblendet werden. Das Logo bleibt sichtbar und kann weiterhin zur Navigation zum hauptmenü verwendet werden. Es ist zu beachten, dass das Logo den Bereicht der Testinhalte überragt und ggf. teilweise verdeckt.
  - Hierzu wurde ein neuer Booklet-Parameter hinzugefügt: *header_hidden*. Details zur Benutzung kann, wie immer, in der entsprechenden Dokumentation eingesehen werden.

## Änderungen
- Der Begleiter mit der Fehlermeldung erscheint nun in allen varianten der Codeingabe erst nach Falscheingabe.
  - Der Text in der Sprechblase kann via custom-text angepasst werden. Die neuen Parameter heißen:
    - login_codeInputErrorTitle
    - login_codeInputErrorBody
- Der globale Warnhinweis bei veraltetem Browser, der auf allen Seiten erschien wurde abgeschafft. Es gibt nun nur noch
  den Warnhinweis auf Anmeldeseite.
  - Da es nun nur noch 1 Art der Warnung gibt, entfällt ein custom-text.
    - *login_unsupportedBrowser* übernimmt den Inhalt von *login_unsupportedBrowserBanner*
    - login_unsupportedBrowserBanner wurde entfernt
- Folgende custom-texts wurden durch feste Textbausteine ersetzt und stehen nicht mehr zur Verfügung:
  - gm_booklet_error_general
  - gm_booklet_error_missing_file
  - gm_booklet_error_missing_id
  - gm_booklet_error_xml

## Fehlerbehebungen
- Navigationsleite verschwindet komplett, wenn alle angezeigten Elemente darauf wegkonfiguriert wurden.
- Knöpfe zur Aufgabennavigation deaktivieren sich, wenn nicht entsprechend navigiert werden kann.
- Hintergrundfarbe im Testablauf auf Weiß, entsprechend Design-Vorlage, korrigiert.
  - Ausnahme bildet die Codeeingabemaske, wenn die alternative Variante (keypad-symbols-alt) gewählt ist. Dann erscheint die Sekundärfarbe.
- Auf den SysCheck-Seiten kann nun ggf. gescrollt werden

## Technisches
- Compodoc-Dokumentation und Testabdeckungsberichte werden nicht mehr automatisch generiert und auch nicht mehr in der ReadMe verlinkt.
  - Diese Dokumente sind nur sehr selten nützlich und wenn dann eher als internes Echtwickungswerkzeug und nicht für Externe.

# 18.0.0
Diese Version beinhaltet eine komplette Überarbeitung der Benutzeroberfläche, einen neuen Theming-Mechanismus und das Austauschen von Bildern.

## Neue Funktionen
### Theming
  - Das Theme kann von Super-Admins sowohl global als auch individuell über die Testtaker-Definition festgelegt werden. Das Theme kann für einzelne Zugänge über *ViewSettings* angepasst werden.
    - Aktuell werden drei Themes mitgeliefert, die Farben und Bilder definieren:
      - "Primar"
      - "Sekundar"
      - "Erwachsene"
### ViewSettings
  - In der testtaker.xml-Datei können für einzelne Zugänge Anpassungen vorgenommen werden, die das Aussehen und Verhalten über das Theme hinaus beeinflussen. Das betrifft im Moment die Auswahl und Anpassung der Codeeingabe.
  - Anpassung auf Gruppenebene ist aktuell noch nicht möglich.
  - Die Einstellung zur Sichtbarkeit der Booklets in Gruppenmonitor-Zugängen ist jetzt ebenfalls hier angesiedelt.
  - Beispiel einer möglichen Konfiguration:
  ```
  <ViewSettings>
    <theme>Sekundar</theme>
    <codeInput>
      <type>keypad-symbols</type>
      <length>3</length>
    </codeInput>
  </ViewSettings>
  ```
  - Details können auf der entsprechenden Doku-Seite eingesehen werden.
### Codeingabe
  - Die Codeeingabe gibt es nun in mehreren Geschmacksrichtungen. Die alte Variante der Texteingabe bleibt erhalten. Hinzu kommen  Varianten, die ein Tastenfeld darstellen. Das Tastenfeld kann Symbole oder Ziffern enthalten.
  - Die gewählte Variante betrifft ggf. die Anmeldeseite und Blocksperren im Testablauf.
  - Folgende Ausprägungen sind verfügbar:
    - *text-field* - Eingabe via Eingabefeld, wie in vorherigen Versionen
    - *keypad-numbers* - Tastenfeld mit Ziffern
    - *keypad-symbols* - Tastenfeld mit Symbolen
    - *keypad-symbols-alt* - Tastenfeld mit alternativen Symbolen
      - Besonderheit dieser Variante ist die Beschränkung auf maximal 6 Felder.
  - Die Länge des Codes kann über die ViewSettings angepasst werden. Standardwert: 5
  - Die Varianten mit Symbolen bilden ebenfalls Ziffernwerte ab. Beginnend mit 1, oben links.
    - Es gilt zu beachten, dass bei der Verwendung von den Tastenfeld-Varianten keine Buchstaben im Freigabecode verwendet werden dürfen. Es gibt hier keinen Mechanismus, der das Benutzen von Buchstaben verhindert - es muss beim Anlegen der Testtaker-Dateien sichergestellt werden.
### Bildersetzungen
  - Analog zum Theming gibt es die Möglichkeit, Bildersetzungen vorzunehmen. Dies kann ebenfalls global sowie auf Gruppen- und Loginebene geschehen. Die zur Verfügung stehenden Bilder müssen durch einen Super-Admin hochgeladen werden. Die Namen der hochgeladenen Dateien können dann in Testtaker-Dateien verwendet werden.
  - Für jeden Slot gibt es einen Standardwert, es muss nichts manuell definiert werden. Wenn für einen Slot mehrere Belegungen existieren, so greift die spezifischste: Global -> Gruppe -> Login.
  - Aktuell gibt es folgende Slots:
    - logo - permanentes Logo oben rechts auf allen Seiten
    - loginIllustration - Illustration auf der Anmeldeseite
    - codeInputIllustration - Illustration auf der Codeeingabe-Seite
    - codeInputCompanion - Begleiter auf der Codeeingabe-Seite
    - starterCompanion - Begleiter auf der Testauswahl-Seite
    - starterCardDone - Begleiter auf Karte abgeschlossener Tests (erscheint nur, bei gesperrten Tests)
    - loadingProgress - Begleiter während der Ladeanimation
    - confirmDialog - Begleiter auf Dialogen
  - Hier beispielhaft eine Konfiguration:
    ```
    <AssetAssignments>
      <Asset slot="logo">logodatei-xy.png</Asset>
      <Asset slot="codeInputIllustration">tebea-wink.jpg</Asset>
    </AssetAssignments>
    ```
### Weiteres
  - Neue Links auf der Anmeldeseite. Die Inhalte können von Super-Admins festgelegt werden.
    - Impressum
    - Datenschutz
    - Barrierefreiheit
  - Mechanismus zum Herstellen von Kompatibilität mit alten Booklet-Konfigurationen. Durch die Überarbeitung der Oberfläche sind einige Parameter geändert worden. Diese interne Funktion sorgt dafür dass alte Parameter weiter interpretiert werden können.
    - Die veralteten Parameter sind in der Dokumentation mit "abgekündigt" markiert. Sie werden in nach der Karenzzeit in einer der nächsten Versionen entfernt.
  - Neuer Booklet-Parameter: `browserBehaviour`
    - Die neue Option `preventNav` unterdrückt alle browsereigenen Navigationsfunktionen während des Testverlaufs. Damit sind vor allem die „Zurück“-Schaltfläche gemeint und assoziierte Gesten, wie das Wischen auf Tablets. Diese neue Funktion kann u.a. genutzt werden, um gewollte und ungewollte Navigation zu verhindern.
  - Das Testcenter unterstützt nun auch *SharedParameters* - Zustände und Variablen, die über mehrere Units hinweg Informationen tragen können. SharedParameters wurden mit Verona-Player v.6.1.0 eingeführt.

## Änderungen
### Booklet-Parameter
Durch die neue Oberfläche waren Änderungen an Booklet-Parametern nötig. Wir haben die Gelegenheit genutzt, um die Benennung von Parametern und Ausprägungen zu verbessern. Alte Parameter können ggf. vorerst weiter benutzt werden.

Ausprägungen und ihre Bedeutung können der entsprechenden [Dokumentation](https://pages.cms.hu-berlin.de/iqb/testcenter/pages/booklet-config.html) entnommen werden.

- Neue Parameter:
  - navbar_show_backward_button
  - navbar_show_forward_button
  - header_content
    - Ersetzt in Teilen den alten Parameter *unit_screenheader*
  - navbar_unit_label
    - Ersetzt z.T. *unit_navibuttons*
  - navbar_unit_controls_hidden
  - navbar_page_label
    - Ersetzt z.T. *page_navibuttons*
  - toolbar_show_unit_title
    - Ersetzt z.T. *unit_title*
  - toolbar_show_unit_list
    - Ersetzt z.T. *unit_menu*
  - toolbar_show_fullscreen_button
    * Ersetzt z.T. *show_fullscreen_button*
  - toolbar_show_reload_button
    * Ersetzt z.T. *show_reload_button*
  - toolbar_show_time_left
    * Ersetzt z.T. *unit_show_time_left*
  - silent_mode
    * Ersetzt *ui_mode*
- entfernte Bookletparameter:
  - controller_design
- Folgende Parameter wurden neben den genannten als veraltet markiert:
  - show_end_button_in_player
  - allow_player_to_terminate_test

### Validieren von XML Dateien deaktiviert + Schemata (XSDs) in neuem Repo
- Bisher wurden alle hochgeladenen XML-Dateien gegen das jeweils hinterlegte XSD-Schema geprüft und jegliche Verstöße gegen das Schema hatten einen Upload gestoppt - selbst für Bereiche der XML, die das Testcenter an sich nicht verarbeitet. Diese strikte Validierung ist nun deaktiviert. Hochgeladene XMLs werden nun nur noch auf für das Testcenter inhaltlich relevante Informationen hin geprüft. Fehler in anderen Bereichen der XML werden vom Testcenter ignoriert.
- Die XSD-Schemata für die verschiedenen XMLs können nun unter neuen Permalinks gefunden werden und sind nicht mehr Teil des Testcenter-Repositorys:
  - Booklet - z.B. https://w3id.org/iqb/spec/testcenter-booklet-xml/18.0
  - Testtakers - z.B. https://w3id.org/iqb/spec/testcenter-testtakers-xml/18.0
  - Unit - z.B. https://w3id.org/iqb/spec/testcenter-unit-xml/18.0
  - SysCheck - z.B. https://w3id.org/iqb/spec/testcenter-syscheck-xml/18.0

### Weitere Änderungen
- Neue Schriftart: Nunito Sans
- Neues Standardlogo und Favicon entsprechend dem aktuellen IQB-Corporate-Design
- Neue anpassbare Textbausteine (custom texts)
  - Details können der entsprechenden [Dokumentation](https://pages.cms.hu-berlin.de/iqb/testcenter/pages/custom-texts.html) entnommen werden.
  - booklet_starterStartTestButtonLabel
  - booklet_starterContinueTestButtonLabel
  - booklet_starterViewTestButtonLabel
  - booklet_starterLockedTestButtonLabel
  - login_sidepanel_title
  - login_sidepanel_subtitle
- Entfernt:
  - booketlet_continueButtonLockedUnit
    - Dieser Parameter wird im Programmcode aktuell nicht verwendet

## Technisches
* Schema-Dateien für Booklets werden in einem separaten Repo verwaltet.
* Neue Umgebungsvariable: MYSQL_BINLOG_EXPIRE_LOGS_SECONDS
  * Steuert die Vorhaltedauer der Änderungshistorie von Datenbankinhalten.
* CSP erweitert: "${CSP} connect-src 'self' data: https://api.github.com"
  * Erlaubt Player-Modulen das Nachladen von eingebetteten Inhalten vom Typ "data:application"
* Der API-Endpunkt `/session/login` liefert zusätzlich die Parameter `loginName` und `groupLabel`. Der Parameter `displayName` ist als deprecated ausgezeichnet und wird in zukünftigen Versionen nicht mehr verfügbar sein. Der Wert kann aber weiterhin aus den beiden neuen Feldern erstellt werden.
* Logs beim `make up` verbessert, indem tatsächlich angezeigt wird, wie viele Dateien gespeichert wurden.

# 17.6.0
## Neue Funktionen
* Testtakers-XML: `<Login>` akzeptiert nun ein optionales Kind-Element `<ViewSettings monitorBookletVisibility="visible|collapsed|hidden"/>` für `monitor-group`-Logins. Damit kann gesteuert werden, ob die Testheft-Liste im Startmenu sichtbar, eingeklappt oder nicht sichtbar angezeigt wird (Standard: `visible`).
* GET /workspace/{ws_id}/results
  * Dieser Endpunkt nimmt nun einen Parameter `?groups=`, der eine Komma-separierte Liste annimmt, mit Namen von TT-Gruppen (group_name), um die Results nur dieser Gruppen anzuzeigen, statt alle Gruppen gleichzeitig zu ziehen. Wird der Parameter ausgelassen, werden wie zuvor alle Gruppen gelistet (rückwärtskompatibel)

## Änderungen
* Testtakers.xml:
  * `<Login code="..." />` kann nun auch aus rein numerischen Werten bestehen.

## Fehlerbehebungen
* Testleitungskonsole:
  * Navigieren in einen derzeit geöffneten Block navigiert nun wieder erfolgreich in die erste Unit des Blocks.
  * Navigieren in einen zuvor gesperrten Block (Zeitsperre, LockAfterLeaving) nun in allen Fällen möglich.
  * "Zustände" Text im Unit-Menu (zB im Review Modus) wird nur noch angezeigt, wenn das Booklet adaptives Testen nutzt.

## Technisches
* GET /getResults
  * Das Löschen einzelner Testläufe über den Admin-Bereich führt nun zu einem aktualisierten timestamp in diesem Endpunkt.
* Zeiten der Healthchecks wurden angepasst. Die Docker Container sollten dadurch bei einem `make up` schneller hochfahren.

## 17.5.3
* Review-Modus:
  * Teilaufgaben-Feld wird nicht mehr automatisch befüllt, da diese nicht anhand der aktuellen Seite ablesbar ist.
  * Diverse UX Verbesserungen und kleine Bugfixes in der Bedienung.
  * CSV Output von Personen-abhängigen Kommentaren hat nun die selbe Spalten Struktur wie der Review-CSV des Admin Bereichs.
  * Responsive Design für die Komponente.
  * Das Herunterladen leerer CSVs geht nicht mehr. Stattdessen kommt ein Hinweis, dass keine Kommentare existieren.
  * Das Feld 'reviewtime' stellt nun verlässlich den Zeitpunkt der letzten Änderung eines Kommentars dar.

## 17.5.2
### Bugfix
* Review-Modus:
  * Kommentare zur richtigen Unit gespeichert.
  * Kommentarliste wird bei jedem öffnen neu geladen, man bekommt keine veralteten Zustand mehr.
  * 'Schließen' Button verursacht KEIN speichern mehr.
  * Es ist nicht mehr möglich einen bereits gelöschten Kommentar zu bearbeiten.
  * Teilaufgabe kann nun korrekterweise bearbeitet werden.
  * Useragent bleibt auch nach Bearbeiten erhalten.

## 17.5.1
### Bugfix
* Review-Modus: Bookletkommentare werden in der Listenansicht angezeigt.

## 17.5.0
### Neue Features
* Review-Modus:
  * Die Review-Oberfläche wurde komplett überarbeitet. Statt eines Dialogs öffnet sich nun ein Seitenbereich, der das gleichzeitige Betrachten der Aufgabe während des Kommentierens ermöglicht.
  * Neue Listenansicht zeigt alle bisher abgegebenen Kommentare der aktuellen Unit und Booklets unter dem eingeloggten Nutzer.
  * Kommentare können nun bearbeitet und gelöscht werden.
  * Ein Download-Button auf der Startseite ermöglicht das Herunterladen aller eigenen Kommentare als CSV-Datei.

### Verbesserungen
* API: Booklet- und Unitlabel werden nun in der Review-CSV Ausgabe angezeigt.
  * Die genannten Veränderungen in der Review-CSV gelten für Exporte der einzelnen Personon und "neues Format" des Admins.
    * GET `/workspace/{ws_id}/report/review`
    * GET `/reviews/export`

### Bugfix
  * Review-CSV-Export: Anführungszeichen in Kommentaren werden nun korrekt exportiert.
  * Seitennavigation innerhalb einer Aufgabe wurde repariert.

## 17.4.2
### Bugfix
* Wird während des Testladens das Fenster geschlossen, konnte es u.U. dazu kommen, dass die Testperson und die Testleiterkonsole der gesamten Gruppe ausgesperrt wurden. Dies ist nun behoben.

## 17.4.1
### Verbesserungen
* Update von internen Komponenten.

## 17.4.0
### Verbesserungen
* Aktualisierung des Frontends auf Angular 20, inkl. Material 3

## 17.3.0
### Verbesserungen
* Aktualisierung der Backend und Broadcaster Frameworks 'slim' und 'nest' sowie der 'tcpdf' PHP-Bibliothek
* Entkopplung des Broadcasters vom der Konfiguration des Edge-Routers 'traefik'
* Verbesserung und Vervollständigung der 'security contexts' für alle Testcenter Kubernetes Pods

## 17.2.0
### Neue Features
* Ein neuer Bookletparameter `ui_mode`. Ist dieser mit `NONE` aktiviert, so werden alle bisher verplichtenden Meldungen und andere interaktive UI Elemente unterdrückt.
  * Alle Snackbar Einblendungen werden unterdrückt.
  * Das Logo wird im laufenden Test ausgeblendet. Das Logo erscheint noch im Pause-Bildschirm, den man mit der Testleitungskonsole aktivieren kann. Damit wird auch bei Fehlen des Logos im Laufenden Betrieb sichergestellt, dass ein SuS auf den Startbildschirm zurückkehren kann.

## 17.1.1
### Bugfixes
* Testleitungskonsole: Bei 'Testung beenden' wird nun kein Fehler mehr verursacht. Dies hatte die Sperrung in einigen Fällen verhindert.
* Wird ein SuS, während es sich in einem zeitbeschränkten Block befindet, von der Testleitungskonsole gesperrt, wurde dies von einem Dialog verhindert. Dies ist gefixt.

## 17.1.0
### Neue Features
* Im Admin-Bereich kann man innerhalb eines Arbeitsplatzes unter einem neuen Tab bereits gestartete Tests einzeln löschen. Das erweitetert die bestehenede Möglichkeit die gesamte Testgruppe zu löschen. Zum Löschen der einzelnen Tests benötigt der Admin auch Schreibzugriff auf den Arbeitsbereich.
* Neuer API Endpoint `GET /workspace/{ws_id}/responeses/detailed` - Ermöglicht das Abrufen von einzelnen Test-Sessions mit nicht-leerem laststate für ein Workspace. Vereinfachte Version ohne Broadcasting-Overhead für delete-response Funktionalität.
* Neuer API Endpoint `DELETE /workspace/{ws_id}/responses/detailed` - Ermöglicht das granulare Löschen von Antworten für spezifische Person-Sessions (identifiziert durch Login-Name + Person-Code + Name-Suffix + BookletName Kombinationen).
* Beim (Neu-)Laden des Testcenters wird ein Banner angezeigt, der auf veraltete Versionen hinweist. Dieser soll die Testleitung im Fehlerfall bei der Kommunikation des Fehlers unterstützen.

### Verbesserungen
* Der API Call 'system-config' zeigt nun auch die Liste der unterstützten Browser an. Diese Information kann von Konsumenten genutzt werden, um ihre eigene Logik für veraltete Browser darzustellen.
* Admin: Bei Ergebnisse/Antworten wurde die Spalte 'Letzte Änderung' in 'Letzte Testzeit' geändert, um klarer zu machen, dass die Zeitangabe sich nur auf Änderungen bezieht, die in den Tests selbst entstanden sind. Das schließt explizit Änderungen durch den Adminbereich aus.

### Custom Texts
* neue Felder
  * `login_unsupportedBrowserBanner` -> Inhalt für den Browser-Banner

### Bugfix
* Wenn ein Booklet mit Adaptivität fortgesetzt wird (oder per Browser reloaded), dann wird LAZY-loading Bookletkonfiguration überschrieben. Grund ist, dass die Berechnung des adaptiven Zustands nur mit allen Ressourcen möglich ist. Beim erstmaligen Starten des adaptiven Booklets wird LAZY-loading weiterhin angewandt, da die erste Unit in keinem adaptiven Zweit sein sollte.

## 17.0.0
### :warning: Hinweis für Administratoren
* Beim `testcenter-update` auf die 17.0.0 wird beim Schritt [] das Skript einmalig abgebrochen -> man muss das Update mit `bash <project>/scripts/update_testcenter.sh -s <source> -t <target>` einmal manuell fortgesetzt werden. `<source>` stellt die Version dar, von der man gerade kommt, `<target>` die Zielversion also 17.0.0
* Das Update der Datenbankstruktur kann bei vielen vorhanden Daten *sehr* lange dauern. Es wird empfohlen, erst
  sämtliche Studien zu beenden und die Daten zu löschen bevor geupdatet wird.

### Breaking Changes
* API Endpoints des Backends werden nicht mehr mit <HOSTNAME>/api aufgerufen, sondern mit <HOSTNAME>/api/; <HOSTNAME>/api gibt von nun an ein 404 error zurück
* `.env.prod` Variablen wurden geändert:
  * `BROADCAST_SERVICE_ENABLED` -> `BROADCASTER_ENABLED`
  * `FILE_SERVICE_ENABLED` -> `FILE_SERVER_ENABLED`
  * `CACHE_SERVICE_RAM` -> `REDIS_MEMORY_MAX`
  * `CACHE_SERVICE_INCLUDE_FILES` -> `REDIS_CACHE_FILES`
  * `REDIS_PASSWORD` neu
* Images vom iqbberlin/... wurden im Namen geändert
  * iqbberlin/testcenter-file-service -> iqbberlin/file-server
  * iqbberlin/testcenter-broadcasting-service -> iqbberlin/testcenter-broadcaster
* Docker compose
  * Die Container-Namen und auch die Volume Namen werden nun dynamisch erzeugt, statt statische Namen zu verwenden, "testcenter-backend" wird zu "<project>-backend-<nummer>"
* Makefile
  * Umbenamung von make commands

### Bugfix
* Units konnten unter bestimmten Extrembedingungen doppelt angelegt werden, was zu doppelten Zeilen in den Ergebnisdaten
  führte.
* Beim Wegspeichern von Antworten und Unit-States wird der TimeStamp der Erhebung beachtet, nicht die Reihenfolge
  in der die Daten beim Server ankommen. Dies konnte bei verzögertem Netzwerk u. U. zu geringfügigen Datenverlust
  führen.
* Testleitungskonsole: Error beim Sperren/Fortsetzen behoben.

### Sicherheit
* Upgrade von MySQL 8.0 auf 8.4

### Verbesserungen
* Alle Container laufen mit einem nicht-root User - höhere Sicherheit
* Kubernetes:
  * Alle Deployments nehmen Konfigurationen aus der values.yaml, um deren Resource Management zu steuern.
  * Backend, Frontend und File Server lassen sich nun bedingungslos skalieren über die values.yaml
  * Pods starten schneller, da die Probes alle enger getaktet wurden, neue healthchecks wurden eingeführt
  * `values.yaml` ist ausführlicher dokumentiert
  * Topology spread constraints können in der values.yaml konfiguriert werden
  * Ressource management ist nun für jeden Service konfigurierbar

## 16.3.0
### neue Features
* Booklet-Xml: Neue Möglichkeit für `<TimeMax leave="allowed">` -"allowed" ermöglicht es einen zeitbeschränkten Block ohne Popups oder weitere Hinweise zu verlassen.

### Verbesserungen
* Das Backend nutzt opcache und macht das ganze Testcenter damit performanter.
* Frontend: Die Kommunikation zwischen Player und Host nutzt jetzt unitId (unitAlias) als sessionId. Dadurch werden Statusmeldungen (z.B. beim window:unload) immer eindeutig der richtigen Unit zugeordnet. Dies entspricht der vorgesehenen Nutzung laut Verona-Spezifikation für SessionIdString: "The session id helps to link the correct unit with the data of the message".

### Bugfixes
* Der Button für den globalen Systemcheck sollte nun ordnungsgemäß nur angezeigt werden, wenn es kein Login mit dem Modus `sys-check-login` gibt. Beim Löschen oder Hinzufügen einer neuen Testtakers.xml sollte dieser Zustand auch direkt ohne Neuladen der App angezeigt werden.

## 16.2.0
### neue Features
* Neue `<BookletConfig>` in der Booklet.xml:
  * `show_reload_button` - Man kann sich in der Applikation selbst einen Reload Button anzeigen lassen, der sich wie der normale Reload Button des Browsers verhält. Dies ist im Zusammenspiel mit dem Kiosk Modus nützlich, da hier die gesamte Browsernavigation ausgeschaltet ist, aber manchmal dennoch ein Reload gebraucht wird. Default: OFF

## 16.1.2
### Bugfixes
* Doppelte Einträge von Booklets (`tests`) werden im Migrationsskript für 16.1.0 nachträglich bereinigt. Die Abhängigkeiten `test_logs`,`test_reviews`, `units` werden auf dem Eintrag der `tests` Tabelle mit der niedrigsten ID vereinigt.
* Der Custom Text `gm_show_monitor` wird nun richtig angewandt

## 16.1.1
### Änderungen
* Akkordion Element im Testleitungskonsole ist standard expanded.

## 16.1.0
### Verbesserung
* Testleitungskonsole: Die Testhefte werden sind nun in einem Akkordion-Element positioniert und können nach einem extra Klick angezeigt werden. Das räumt visuell das Starter-Menü auf und rückt den Fokus auf die eigentliche Funktionalität der Testleitungkonsole zurück.
* Links zu externen Seiten wurden gelöscht, um das Navigieren auf fremde Seiten zu vermeiden, während man sich in der PWA befindet.

### Bugfix
* Werden in der Testtakers.xml die Werte für `validTo` geändert, dann wird dies nun sowohl auf der Login-Ebene, als auch auf der individuellen Session-Ebene angewandt. Es verhält sich nun wie erwartet.
* Die Häufigkeit mit der fälschlicherweise die gleichen Tests (Booklets) mehrmals pro Person angezeigt werden, ist minimiert worden.
* Auf der Starterseite wird nun immer der Text des customtext `login_subtitle` angezeigt. Vorher wurde immer der Subtitle der vorher besuchten Seite angezeigt.
* Modi mit dem Wert `forceTimeRestrictions=false` (RUN-DEMO, MONITOR-GROUP, MONITOR-STUDY, RUN-REVIEW, RUN-TRIAL, SYS-CHECK-LOGIN), sind nun korrekterweise nicht von Zeitbeschränkten Blöck in ihrer Navigation eingeschränkt.

## Custom Texts
* neue Felder
  * `gm_show_monitor` -> Titel für Monitorfunktion
  * `gm_show_test` -> Titel für Testüberprüfung
  * `login_subtitle` -> Titel für Starter-Seite

## 16.0.2
### Bugfixes
* Testleitungskonsole: Dialog für das Festlegene einer neuen Restzeit für einen zeitgesteuerten Block erlaubt jetzt die manuelle Eingabe, damit die Funktion auf allen Geräten genutzt werden kann. Eine nicht valide Zahl (kleiner als 0, größer als Maximalzeit, keine Zahl) resultiert in keinem Sprung.
* Content Security Policy (CSP) wurde angepasst, um die Verwendung des Webworkers auf allen Browsern zu ermöglichen.
* Eingabefeld für Code ist nicht mehr Autocapitalize. Dies sollte die Eingabe von Codes auf mobilen Geräten erleichtern.

## 16.0.1
### Verbesserungen
* Testleiterkonsole ist beim ersten Aufruf immer nach der Spalte "Teilnehmer" sortiert.
* Der ablaufende Timer wird nun mit einem Webworker im Browser umgesetzt. Sollte eine Testperson eine längere Zeit nicht den Fokus auf dem Testcenter-Tab haben, so läuft die Zeit nun unbeirrt weiter.
* Adminbereich: Die Gruppen im Tab "Ergebniss/Antworten" zeigen die einzigartige ID als Tooltip an, hilfreich wenn es das selbe Label mehrmals gibt
* Testleiterkonsole: Das Blocklabel zeigt nun die BlockId mit 'Block 1' an, statt nur '1' (wenn kein Label für den Block gesetzt wurde)
* Die Websocket Verbindung funktioniert nun auch weiterhin, nachdem der Broadcasting-Service neu gestartet wird.

## 16.0.0
### Kubernetes
* Die Helm Chart für das Deployment des Testcenters hat die Version 1.0.0 erreicht und stellt damit eine erste stabile Version des Deployments auf Kubernetes dar.

### Deployment-Hinweis
* Das Testcenter kann auf dem Hostsystem nur noch unter dem in der .env Datei angegebenen `HOSTNAME` und der subdomain www.`HOSTNAME` aufgerufen werden. Dies mach andere Subdomainen frei für das Hosten von zukünftigen Tools wie z.B. Grafana.

### Bugfix
* (Testleiterkonsole) Bei Öffnen eines zeitgesteuerten Blocks und Neuvergabe einer Zeit werden nun auch mehrstellige Zahlen richtigerweise erfasst.
* In einem Randfall flossen die Logs einer Unit in die der nächsten ein (rein additiv und nicht Datenzerstörend). Dies ist behoben.
* In der Testleitungskonsole wird beim Aktivieren des 'Alle-auswählen' Toggles nun auch immer ALLE (inkl. noch nicht angemeldete) Testpersonen ausgewählt, zu sehen an der farblichen Markierung.
* 'Test beenden' durch die Testleitungskonsole überstimmt die Booklet Einstellung `<TimeMax leave="forbidden">` und führt zum sofortigen Testabbruch.

### Verbesserungen
* Das Updateverhalten im Docker-Deployment wurde sowohl in den Logs als auch in der Arbeitsweise verbessert, was in Zukunft umfangreichere Migrationsskripte erlauben wird.
* Die Testleitungskonsole trackt zuverlässiger die aktuelle Unit der einzelnen Testpersonen.
* Befehle zum Test beenden

## 15.6.0
### Verbesserungen
* Unterschiedliche Custom Texts wurden aufeinander abgestimmt, sodass das Ändern eines Labels auch andere Stellen beeinflusst, die das gleiche Label tragen sollten
* Die e2e Tests laufen nun schneller und sind verständlicher geschrieben

### Bugfix
* `ARROWS_ONLY` innerhalb der Booklet Konfigurationen verhält sich nun wie erwartet
* Zeitgesteuerte Blöcke werden in Demo- und ähnlichen Modi wieder nicht mehr gesperrt, wie es sein soll.
* Navigation in der Verzweigung funktionierte nicht korrekt in Kombination mit der Freigabewort-Beschränkung, wenn das
  Freigabewort in einer höheren Schachtelungstiefe als den optionalen Testlets gesetzt wurde.
* Verzweigung funktioniert mit Codierschemata, auch wenn Variablen umbenannt worden sind.
* Text im Feld von `<codeToEnter>` (Booklet.XML) wird bei der Codeeingabe angezeigt, wenn gegeben.

## 15.5.0
### neue Features
* Unit.XML: <BaseVariables> -> <Variable> vom `type` 'json' und 'no-value' können beim Upload gelesen werden

### Verbesserungen
* Wenn die Testleiterkonsole ein SuS über die `Springe zu BLOCK` Funktion in einen zeitgesteuerten Block schiebt, der bereits geschlossen war, so wird dies in den Logs nun mit einem zusätzlichen Hinweis `(closed timeblock reopened)` versehen
* Beim Springen in einen zeitgesperrten Block muss nun auch die neue Restzeit festgelegt werden, die alle SuS bekommen. Der höchstmögliche Wert richtet sich dabei nach der höchsten eingestellten `timeMax` aller in der Selektion ausgesuchten SuS.
* Die Testleitungskonsole zeigt nun direkt beim betreten in einen zeitbeschränkten Block dessen aktiven Status an, statt erst nach 15 Sekunden
* Der Text im `Springe zu` Button in der Testleitungskonsole zeigt nun den Text an, der im Customtext `Spalte: Block (gm_col_blockLabel)` angelegt ist
* Änderungen an der Navigation in der Testleitungskonsole:
  * Mehrere Klicks auf denselben Block in der `Vollständig` und `Nur Blöcke` hat nun folgendes Verhalten
    * 1 Klick - Nur der Block wird ausgesucht
    * 2 Klicks - Alle Blöcke von derselben Art werden ausgesucht
    * 3 Klicks - Die bisherige Auswahl wird aufgehoben
  * Deselektierung aller Blöcke passiert nicht mehr mit einem Klick auf einen beliebigen Punkt in der angezeigten Tabelle
  * Das Auswählen aller Blöcke bei einem einmaligen Klick sollte nun viel weniger auftreten
* Die Buttons des Dialogfelds, das erscheint bevor man einen Block zu sperrenden Block verlässt, wurden farblich und textlich verändert, sodass der Default Button nun die Aktion 'Auf der Seite bleiben' darstellt.

### Bugfix
* Sobald ein Arbeitsplatz im Adminbereich mehr als 1000 Dateien beinhaltet, werden die kumulativen Dateigrößen nicht mehr berechnet, um das Einfrieren des Browsers zu verhindern. Ein Hinweis im Frontend weist darauf hin, dass die Berechnung nicht stattgefunden hat.

### Accessibility
* Die Buttons im Starter-Menü sind nun mit der Tab Taste navigierbar

## 16.0.0-alpha
### Kubernetes
* Erste kubernetes-Deployment via Helm möglich. Im Github Release kann das Installationsskript `helm-install-tc.sh` genutzt werden, um die Helm Charts im Kubernetes-Cluster zu installieren.
  * Vorasussetzungen:
    * Ein Kubernetes-Cluster
    * Zugriff via `kubectl` auf den Cluster
    * Helm 3

## 15.4.0
### neue Features
* Adaptive Testen, Bonusaufgaben und Filterführung
  * Verschiedenste Szenarien von Verzweigungen oder optionalen Aufgaben in Booklets sind nun möglich:
    Siehe: https://iqb-berlin.github.io/tba-info/Testcenter/Adaptives_Testen/
  * Varianten verschiedener des desselben Booklets sind nun möglich in dem Ver
    (z. B. mit und ohne Befragung, mit Anleitung für Tablet oder mit Anleitung für PC)
    Siehe: https://iqb-berlin.github.io/tba-info/Testcenter/Adaptives_Testen/#konfiguration-in-der-testtaker-xml
  * Filtern nach Bestimmten Bookletzuständen im Gruppenmonitor ist nun möglich.
* "Forward only" Modus:
  * Booklet-Parameter `unit_navibuttons` hat nun die Option `FORWARD_ONLY`, so das nur der Vorwortknopf gezeigt wird.
  * Neue Restriction `<LockafterLeaving>` erlaubt das automatische (und endgültige sperren) nach Verlassen der Unit,
    um sicherzustellen, dass in einem Szenario, in dem nur vorwärtsgegangen werden darf, auch nicht über die Address-
    zeile, die Browsernavigation, das Seitenmenü oder andere Weise zurücknavigiert werden kann.

### Verbesserungen
* Entlastung des Servers durch deutliche Reduktion von redundanten Calls.
* Überarbeiteter Testcontroller reduziert fehlerhafte und seltsame Zustände im Fall von sehr langsamen oder
  sehr schnellen Vorgängen im laufenden Test.
* Es werden viel mehr Datentypen abseits von `text/html` durch den File-Service komprimiert. Dadurch wird das Laden
  vieler Dateitypen nun schneller.
* Für eine bessere Lesbarkeit und intuitivere Konfiguration wird die Ordnerstruktur der Installation geändert. Diese
  wurden bereits in Version 15.3.4 eingeführt und werden nun weiter ausgebaut.
* Gruppen-Monitor:
  * Ein bereits gesperrtes Testlet wird nun wieder entsperrt, wenn der Gruppen-Monitor einen Teilnehmer dorthin
    navigiert. Handelt es sich um einen zeitgesteuertes Testlet, beginnt die Zeit wieder von vorn. In diesem Fall muss
    die Bewegung vom Testleiter bestätigt werden.
  * Neue custom texts: 'gm_control_goto_unlock_blocks_confirm_headline' und 'gm_control_goto_unlock_blocks_confirm_text'
  * Kommandos vom Gruppen-Monitor erscheinen nun im Testlog. Dies dient vor allem der Nachvollziehbarkeit der
    Ereignisse, wenn zum Beispiel ein bereits geschlossener zeitgesteuerter Block wieder geöffnet wurde.
  * Wird der "Springe zu"-Knopf im Gruppenmonitor verwendet, wird die Auswahl der Testteilnehmer nicht mehr für den
    folgenden Block beibehalten. Dieses Verhalten kann durch eine neue Einstellung in der Testtakers.xml im Gruppen-
    Monitor-Profil ausgewählt werden `autoselectNextBlock="no"`.
  * Diverse visuelle Verbesserungen

### Bugfix
* Das Starten eines neuen Booklets wurde nicht automatisch auf GM angezeigt, sondern der Browser musste neu geladen
  werden.
* Beim Einloggen über URL eines Gruppen-Monitors mit nur einem Booklet wurde dieses Booklet automatisch gestartet, statt
  dass der Monitor erreicht wird.
* Beim Hochladen einer Testtakers-Datei, die Logins oder Gruppen-Ids verwendet, die bereits auf einem anderen Workspace
  vergeben sind, werden die bereits bestehenden Logins und Workspace korrekt in der Fehlermeldung benannt.
* Wurde eine Testtaker-Datei erneut hochgeladen, in der eine Gruppen-Id zu einem bestehenden Login verändert wurde,
  konnte dieser login sich nicht mehr einloggen. Nun wird die Gruppe-Id bestehender Logins aktualisiert.
* Seitenzahl im Studienmonitor wird korrekt angezeigt.
* Beim Wegspeichern von Antworten und Unit-States wird der TimeStamp der Erhebung beachtet, nicht die Reihenfolge
  in der die Daten beim Server ankommen. Dies konnte bei verzögertem netzwerk u. U. zu geringfügigen Datenverlust
  führen.
* Durch extrem schnelle Beenden und Erneutes starten eines Tests war es möglich, Restriktionen zu umgehen.
* Im Systemcheck XML: Das Attribut `required` wird nun korrekt ausgewertet, wenn es auf `false` gesetzt ist. Vorher
  wurde die Existenz des Attributs als `true` interpretiert.
* Unit-XML Validierung: Wird beim `from` Attribut eine Unit-ID einer nicht einzigartigen Unit angegeben, die mehrfach
  genutzt wird, so ist dies richtigerweise ein Fehler. Dieser Fehler wird nun bereits während der Validierung beim
  Hochladen angezeigt, und nicht erst beim Abspielen der Unit. Referenzierungen in geschachtelten Bedingungen werden
  nun auch besser validiert.

## 15.3.4
### bugfixes
* Fixes in installer und updater script

## 15.3.0

### neue Features
* Workspace-Admins können nun ihr eigenes Passwort ändern. Dies ist im Startmenü nach dem Login möglich. Bei Neusetzen
  des Passwortes wird man automatisch ausgeloggt, um das neue Passwort direkt zu testen.
* Wenn der Super-Admin einen neuen Workspace-Admin einrichtet oder sein Passwort ändert, dann muss dieser Workspace-
  Admin sich beim erstmaligen Einloggen ein neues Passwort geben. Dieser Aufruf tritt bei jeder Rücksetzung durch den
  Super-Admin erneut auf.

### Verbesserungen
* Wenn ein Passwort geändert wird, sei es über den Super-Admin oder über den eigenen Workspace-Admin, dann wird das
  Passwort zur Sicherheit ein weiteres Mal abgefragt. Dies soll Fehler beim Schreiben des neuen Passworts verhindern.
* Im Super-Admin wird über eine kleine Snackbar über das erfolgreiche Ändern des Passwortes informiert.
* Neue Version des Verona Simple Player 6.0.2 in den Sampledata hinterlegt.

### Bugfixes
* Automatisches Senden von Fehlerberichten funktioniert wieder. (Es muss dazu vom Administrator der Testcenter-Instanz
  eingerichtet worden sein.)
* Ein 'sys-check-login' Login kann genutzt werden, um mehrere Sessions gleichzeititig zu starten. Mehrere Geräte können
  sich mit einem gemeinsamen Systemcheck Login einloggen.
* Der Netzwerktest innerhalb des Systemchecks wird beim Verlassen des Systemchecks zurückgesetzt und startet automatisch
  beim Wiedereintritt neu.
* Je nachdem, ob man eingeloggt oder uneingeloggt den Systemcheck betritt, wird man beim Neuladen der Website auf die
  entsprechende Startpage für (Un-)Eingeloggte weitergeleitet.

### API Changes
* `GET /workspace/{ws_id}/report/response` gibt nun auch `originalUnitId` aus
* `DELETE /workspace/{ws_id}/sys-check/reports`:
  * gibt bei 200 immer ein Array mit [deleted, did_not_exist, not_allowed, was_used] aus
* `GET /session`
  * gibt unter dem Admintoken nun `id: int|null` aus
  * gibt unter dem Admintoken nun `pwSetByAdmin: boolean|null` aus
* `PATCH /user/{user_id}/password` kann nun als Super-Admin oder Workspace-Admin (unter Vorbehalt, dass die zu ändernde
  `{user_id}` übereinstimmt mit der user_id des Request Tokens) aufgerufen werden


## 15.3.0-alpha3
### neue Features
* Die Navigation des SystemChecks wurde überarbeitet.
  * Wenn SysChecks über den "sys-check-login" Modus durchgeführt werden, werden die Login Name und Passwort genutzt, um
    das Senden der SystemCheck-Berichte zu authorisieren. In diesen Szenarien fallen das Eingeben von Report-Passwort
    und Schul-ID aus.
  * "sys-check-login" Logins können auch mit Passwort geschützt werden
  * Die Anmeldung im Syscheck über die URL/<loginname> ist möglich, wenn kein Passwort gesetzt ist
  * Die Antworten, die in den SysChecks gegeben werden, sind nun auch Teil der SystemCheck-Berichte
* Konfigurierbare Testleitungskonsole und Filter nach Sitzungen:
  * schnelles Filtern nach Person
  * Eigene Filter können definiert werden
  * Layout und Filter können in Profiles für Gruppen-Monitor-Accounst vorbelegt werden

### Bugfixes
* Wenn man sich über einen Link einloggt, wird nun richtigerweise direkt in den Test/SystemCheck weitergeleitet, sofern
  das Login nur einen UnitBlock (Booklet) enthält bzw. nur ein SystemCheck im Workspace liegt.

### Sicherheit
* Accountsperre bei mehr als fünf falschen Passworteingaben für Adminaccounts und Monitorlogins.
* Zusätzliche TLS cipher suites und Strict Server Name Indication aktiviert


## 15.2.0
### neue Features
* Überarbeitetes neues Format für Reviews:
  * Alle Reviewdateien beinhalten zusätzlich eine Spalte (CSV) / Feld (JSON) mit dem ursprünglichen Unitnamen, für
    den Fall, dass dieser in der Spalte UnitName durch dessen Alias ersetzt wurde.
  * Beim Erstellen eines Kommentars kann man jetzt auch die Seite angeben, auf die sich der Kommentar bezieht und ist
    damit eine weitere Stufe granularer als die Unitebene.
  * Die Werte in den Spalten/Feldern sind R-lesbarer: : gegen _ erstezt, X gegen TRUE ersetzt.
  * Autor und Kommentareintrag sind nun zwei verschiedene Spalten.
  * Die Datei beinhaltet auch Informationen zum User-Agent, sprich Browserinformationen, des Autors von Kommentaren.
  * Das neue Format lsässt sich durch einen zusätzlichen Parameter im Endpunkt bzw. einen neuen Knopf in der GUI
    erzeugen. Das alte ist (noch) ebenfalls verfügbar.

* Workspace-Dateiübersicht:
  * Mit einem Klick auf eine Datei werden nun alle abhängigen Dateien gekennzeichnet.
    Damit lässt sich feststellen, welche Dateien vorher bzw. zeitgleich gelöscht werden müssen, um eine Datei
    erfolgreich zu löschen ohne den 'Löschen' Button erst clicken zu müssen wird.
  * Die Dateien werden schneller angezeigt, da bestimmte Angaben, zum Beispiel die Gesamtgröße eines Booklets erst
    später berechnet werden.

* Neuer Modus: `sys-check-login`
  * SysChecks sind nun erst verfügbar, wenn man sich eingeloggt hat in diesem Modus.
  * Rückwärtskompatibilität: Gibt es in der gesamten Instanz keinen Login in diesem Modus, so stehen alle SysChecks
    wie gehabt auf der Startseite ohne login bereit.

### Bugfix
* Wenn es zum Timeout kam, wurde die Sperrung des Workspaces während des Uploads wurde nicht mehr korrekt aufgehoben.

### Verbesserungen
* Nach dem Speichern eines SysCheck-Berichts wird ein deutliches Feedback gegeben, dass der Bericht gespeichert wurde.
* Die Uploadgeschwindigkeit für einzelne Dateien im Workspace-Admin wurde erheblich verbessert.
* Systemstart radikal beschleunigt, indem nur veränderte Workspaces neu eingelesen werden.

### Deployment
* dpgk, welches aus nicht-Debian Versionen fehlt, wird für den updater nicht mehr benötigt.
* Es wurden weitere Umgebungsvariablen eingeführt. Diese lauten "OVERWRITE_INSTALLATION", "SKIP_READ_FILES", "SKIP_DB_INTEGRITY" und "NO_SAMPLE_DATA".
  Der default Wert all dieser Variablen ist "no". Wenn einer der Variablen auf "yes" gesetzt wird so werden zusätzliche Parameter beim Initialisieren
  des Backends mitgegeben. Diese Umgebungsvariablen können nur manuell gesetzt werden und die einzelnen Parameter sind im .env File genauer beschrieben.
* Das benötigte PHP memory_limit für den Datei-Upload im Workspace-Admin wurde verringert, da dieser nun effizienter arbeitet.

### Development
* make Befehle für Unit Tests können nun mit einem 'target' Argument aufgerufen werden, um gezielt nur bestimmte Tests auszuführen.
* make backend-refresh-autoload baut nun den BE Container neu auf, um sicherzustellen, dass alle Klassen geladen werden können.
* mixed type können als Argumente in CLI print-functions gegeben werden.
* Während Initialization-Tests werden Fake-Patches angelegt. Diese werden nun nach erfolgreichen Abschluss der Tests
    wieder gelöscht. Damit können Initialization Tests mehrmals hintereinander gestartet werden.

## 15.1.8
### Bugfix
* Fehlermeldung nach Anlegen eines neuen Users entfernt (Endpunkt liefert userID zurück nicht Namen)

## 15.1.7
### neue Features
* Logins mit der Rolle "monitor-study" haben eine neue Ansicht bekommen. Solche Accounts können von ihrer Startseite nun
  alle bisher abgegeben Antworten und Ergebnisse von gestarteten Tests innerhalb ihres zugeordneten Workspace sehen.
  Die Ansicht entspricht der Ergebnisse/Antworten Ansicht eines Super-Admins, ohne jedoch die Rechte zu haben, die
  Ergebnisse zu downloaden oder zu löschen. Die Ansicht aktualisiert sich alle 10 Sekunden.

### Sicherheit
* Im Response-Body aller Fehlermeldungen werden HTML-Zeichen maskiert. Damit sollten alle Reflected Cross-Site
  Scripting Attacken, die aus der Anzeige von unsicheren HTML-Tags entstehen, verhindert werden.
* Eine 0.5s Verzögerung wurde für den Login eines Super Admin eingeführt. Dies ist eine Maßnahme gegen Brute-Force-
  Attacken. Es folgen später weitere Maßnahmen, um auch DOS von verteilten Netzwerken zu verhindern.
* Unsichere TLS-Cipher-Suites entfernt

### Bugfix
* SQL error beim Angabe eines falschen Dateipfades beim Löschen von Dateien wurde behoben. Es wird nun richtigerweise
  auf den falschen Pfad innerhalb eines 207 response hingewiesen.

### API
* `[PUT] /workspace` gibt bei einem StatusCode 200 auch die angelegte Workspace-Id zurück. `[PUT] /user` gibt analog dazu die
  userId zurück.

### Administration
* Es existiert nun eine neue Umgebungsvariable 'DOCKERHUB_PROXY' die gesetzt werden kann, falls die Docker Images über einen
  Proxy geladen werden. Der Standardwert ist ein leerer String.
* Der automatische Neustart abgestürzter Container lässt sich nun mitteln .env-Vriable einstellen (Restart Policy).

## 15.1.6
### neue Features
* Booklet-XML: Die Zeitbeschränkung erhält einen neuen Schalter `leave`.
  * `<TimeMax minutes="1" leave="forbidden" />` führt dazu, dass vor Ablauf der Zeit *gar nicht* aus dem Testlet
    heraus navigiert werden kann.
  * `<TimeMax minutes="1" leave="confirm" />` führt zu dem gleichen Verhalten wie vorher, wie auch
    `<TimeMax minutes="1" />`, nämlich das vor Verlassen (und Sperrung) eine Sicherheitsabfrage erfolgt.

### Verbesserungen
* Customtext hinzugefügt für das Label für den Weiter-Button, bei gesperrten units.
* Die verfügbaren Booklets im Starter werden nun in der Reihenfolge angezeigt, in der sie in der Testtakers-XML stehen.

### XML-Austauschformate
* Unit-XML: Element `<ValuePositionLabels>` wird in der Varaiblenliste akzeptiert, so wie es die aktuellen Versionen
  vom IQB-Studio liefern.

## 15.1.5
### Bugfixes
* Alte Verona3-Player, die nicht standardmäßig `StateReportPolicy` auf `eager` gesetzt haben, funktionieren nun wieder
  korrekt. Dies betrifft z. B. den Aspect-Player.
* Seitennavigation repariert. Es wird der korrekte Index verwendet und Unterstützung für alle Player hergestellt.
* Kann keine Websocket-Verbindung etabliert werden, wird wieder korrekt auf Polling umgeschaltet.
* Um gleichzeitige Uploads auf den gleichen Arbeitsbereich zu verhindern, wird ein Workspace für die Dauer des Uplaods
  für Upload (und löschen) gesperrt. In bestimmten Fehlersituationen wird diese Sperre nicht korrekt aufgehoben und der
  Arbeitsbereich bleibt gesperrt. Sperren, die älter als zwölf Minuten sind, werden in Zukunft ignoriert.

### Verbesserungen
* Limits für Arbeitsspeicher und Ausführungszeit beim Datei-Upload wurden vorübergehend sehr hoch angesetzt, da Aufgrund
  eines Programmierfehlers sehr viel benötigt wird. Dies ist ein vorübergehender Fix um den Upload gewaltiger
  Datei-Mengen auf einmal zu ermöglichen (eine aktuelle Studie verwendet 3500 verschiedene Testhefte). Eine tatsächliche
  Behebung des enormen Speicherbedarfs beim Uplaod wird folgen.

### Deployment
* Es existiert eine neue Umgebungsvariable (RESTART_POLICY) mit der man die Neustart-Richtlinien aller Docker-Container setzen kann.
  Der Default-Wert ist 'no'. Erlaubte Werte sind: ['no','on-failure','always','unless-stopped'].


## 15.1.4
### Bugfixes
* Fehler der in ganz neuen (123+) Chrome-based Browsern auftritt behoben: Wenn man in das Eingabefeld für Namen oder
  Passwort in der Login-Maske klickte, und es waren bereits im Browser Zugangsdaten gespeichert,
  kam eine Fehlermeldung (#479, #481).
* Bestimmte Bookletstrukturen führten zu Navigationsproblemen: Wurde die Intro- oder Outro-Units weggelassen (d. h.
  Units am Anfang bzw. Ende des Booklets die nicht Teil eines Testlets sind), und zeitgesteuerte Blöcke verwendet,
  konnte nach Sperrung der Blöcke zu keiner einzigen Unit mehr navigiert werden, was zu einem verwirrenden Zustand und
  Fehlermeldungen führte, wenn man den test neu öffnete. Dies ist nun behoben.
* Globale (d.h. in der Systemverwaltung gesetzte CustomTexts) werden jetzt (wieder) direkt übernommen, ohne, dass die
  Seite neugeladen werden muss (#482)


## 15.1.3
### Bugfixes
* kritischer Bug gefixed: Es können wieder Dataien hochgeladen und Workspaces angelegt werden.

## 15.1.2
### Bugfixes
* `run-simluation` - das unit-menu kann wie im hot-modus ausgeblendet werden.

## 15.1.1
### Bugfixes
* Das Testcenter lässt sich wieder auf anderen als den Standardports laufen.

## 15.1.0
:warning: Für ein **Update** ist zwingend [die aktuelle update.sh](https://github.com/iqb-berlin/testcenter/releases/download/15.1.0/update.sh) zu nutzen.

### Verbesserungen
* Login: Passwortfeld zeigt Warnung an, wenn die Feststelltaste aktiviert ist. Das verhindert unbemerkte Falscheingaben.

### Bugfixes
* Wurde man vom Gruppenmonitor in einen Zeitbeschränkten Block verschoben, in dem man sich bereits befand, so wurde
  dieser beendet und gesperrt. Dies ist behoben. (#447)
* Ist ein Fehler vor dem Starten des Testes aufgetreten, konnte der Test nicht mehr gestartet werden und der Browser hat
  sich im zum Teil sogar aufgehangen. Behoben! (#459)
* System-Check: Seitennavigationsleiste repariert
* Login: Bei fehlgeschlagenem Anmeldeversuch werden nicht mehr Teile des Passworts in der Serverantwort angezeigt
* Browserwarning auf der Startseite: Fehlfunktionen behoben.

### Neue Features
* Auf besonderen Wunsch wurden die Restriktionen für Login-Namen gelockert. Es sind nun beliebige Zeichenketten erlaubt.
* Es gibt einen neuen Modus der Durchführung für das Interaktives Übungsmodul: `run-simulation`. Sämtliche Restriktionen
  werden hier angewendet, aber keine Antwortdaten gespeichert. (#454)

### Verbesserungen
* Im run-trial Modus werden nun sowohl Responses und Logs aufgezeichnet als auch die Möglichkeit gegeben,
  ein Review durchzuführen.
* Browserwarning auf der Startseite: Bei Browser-Versionen, die neuer sind als dem System bekannt, wird nicht mehr
  gewarnt. Dies ist zwar fragwürdig, aber der Tatsache zuschulden, dass aktuell nicht regelmäßig genug neue
  Testcenterversionen herausgebracht werden können.

### Sicherheit
* Upgrade auf neuste PHP-Version 8.3.0
* referrer-policy Hinzugefügt
* Backend-Container läuft nicht mehr als root

### Administration
* Sollte der HOSTNAME auf dem das System betrieben wird mit einer www-Subdomain beginnen, so wird automatisch auf die
  Hauptdomain weitergeleitet und das www ignoriert.

## 15.0.1
### Bugfixes
* Die Settings-Seite kann wieder verwendet werden, um die Anwendung zu konfigurieren. (#433)

## 15.0.0
### Performance
* Die Dateiauslieferung beim Laden von Tests läuft nun mittels einem gesonderten Service. Damit kann die
  Auslieferungszeit mindestens verdoppelt werden und der Server wird deutlich entlastet.
* Zusätzlich können auszuliefernde Dateien im Arbeitsspeicher des Servers gecached werden.
* Es wurde ein Puffer für wegzuspeichernde Unit-States eingeführt. Damit kann ein Testcenter-Server während der
  Durchführung entlastet werden.
* Das Backend allgemein wurde performanter und ressourcen-sparender gemacht, indem der selbst implementierte
  Autoloader entfernt und mit dem deutlich effizienteren Autoloader von composer ersetzt wurde.
* Beim ersten Start eines Tests werden keine bisher gespeicherten Antwortdaten abgefragt, da keine existieren können
  und somit Calls ans Backend gespart.

### Neue Features
* In der Übersicht der Arbeitsbereiche für den Super-Admin wird nun das letzte Änderungsdatum angezeigt, um
  die Verwaltung zu erleichtern.
* Error-Reports: Es kann nun im Administrationsbereich ein GitHub-Repositorium angegeben werden, an das Fehlerberichte
  im Fehlerfall gesendet werden können, damit Bugs in Zukunft besser repariert werden können.
* [Experimentell] Testdurchführung optional im Vollbild, steuerbar mit den Booklet-Parametern `ask_for_fullscreen`
  und `show_fullscreen_button`.

### Sicherheit
* Komponenten Aktualisiert: PHP, Angular, Angular-Material, Typescript.
* Es wird eine Warnung bei nicht unterstützten Browsern auf der Startseite angezeigt.

### Verbesserungen
* Das Verhalten im Fehlerfall wurde komplett überarbeitet, um sinnvollere Nachrichten und Optionen anzubieten.
* In der Übersicht "Ergebnisse/Antworten" stehen nun die Labels der Gruppen anstatt der internen IDs.
* Wird ein nicht unterstützter Browser verwendet, so wird dies direkt auf der Startseite angezeigt.
* Es können keine Dateien gelöscht oder hochgeladen werden, wenn auf demselben Arbeitsbereich bereits ein Lösch- oder
  Uploadvorgang läuft. Damit wird verhindert, dass konkurrierende Aktionen sich gegenseitig stören.

### Bugfixes
* Log-Daten: Seitenwechel bei mehrseitigen Aufgaben werden wieder gelogt.

# Changelog & Upgrade Information

## 14.14.0
### Bugfixes
* Schwerer Bug im Session-Management entfernt: Wenn sich ein Gruppen-Monitor anmeldete, wurden alle Sessions von anderen
  Mitgliedern dieser Gruppe plötzlich ungültig.
* CustomTexts aus SysCheck.XMLs werden wieder angezeigt.

### Verbesserungen
* Der Dialog "Bericht Senden" im Systemcheck ist weiter durch die neuen Customtexts ´syscheck_report_aboutPassword´ und
  ´syscheck_report_aboutReportId´ konfigurierbar.
* Das Passwort im Passwortfeld im Dialog "Bericht Senden" im Systemcheck kann nun sichtbar gemacht werden.

## 14.13.0
### Verbesserungen
* Platzhalter für ID-Eingabefeld vor dem Senden des Berichts ist (via CustomTexts) anpassbar. Standardwert wurde von
  "Titel" zu "Schul-ID" geändert.

## 14.12.0
### Verbesserungen
* Überarbeitete Navigationsleiste
* Die Vorwärts- und Zurück-Tasten bleiben jetzt immer neben der eigentlichen Unit-Knöpfen
* Größenreduktion der Unit-Knöpfe, sodass mehr davon vorhanden sein können bevor in die nächste Zeile umgebrochen wird
* Deaktivierte Unit-Knöpfe haben ein helleres Grau

## 14.11.0
### Bugfixes
* Das Verhalten von Version 14.1.0 und vorher der Navigationsleiste wurde wieder hergestellt:
  Sie wird nun wieder mehrzeilig angezeigt, wenn zu viele Units darin sind.
  Dies kann bei sehr vielen Units oder auf einem schmalen Screen dazu führen, dass das die Navigationsleiste über
  die Unit ragt. Es wird empfohlen, bei Testheften mit vielen Aufgaben auf die Navigationsleiste zu verzichten und
  nur die Vorwärts-/Rückwärts-Pfeile anzuzeigen (`unit_navibuttons` auf `ARROWS_ONLY`).
  Stattdessen sollte das Navigationsmenü in der Sidebar angeboten werden (`unit_menu` auf `FULL`).
* Kritischer Fehler der Update-Routine von 14.3.0 zu 14.4.0 behoben.
* Startkommando `make run` repariert.
* Sicherheitsrelevante Header von Backend und Broadcasting-Service werden nun korrekt ausgeliefert*

### Für Administratoren
* die Konfigurationsdatei hieß mal ssl-config.yml, mal tls-config.yml. Nun muss sie immer tls-config.yml heißen.


## 14.10.0
### XML-Austausch-Formate
* In der Definition der Unit-XMLs gibt es eine Variablenliste. Bei den Variablen wurde die Restriktionen für
  die Variablen-ID gelockert, das Attribut `page` hinzugefügt. Die XML-basierte Variablenliste wird vermutlich
  mittelfristig zugunsten einer JSON-basierten aufgegeben. d

### Bugfixes
* Ein kritischer Bug sorgte dafür, dass das Hochladen von Dateien sowie das Hochfahren des Systems *extrem* lange
  dauern konnte, wenn viele Dateien in den Arbeitsbereichen lagen. Dieser ist behoben.
* Für das Einlesen der Workspaces beim Hochfahren des Testcenters wurde mehr Speicher freigegeben.
* Ein kritischer Fehler im Netzwerkgeschwindigkeitstest wurde behoben.

## 14.9.0
### XML-Austausch-Formate
* Das `<Metadata>`-Element der Unit-XML wurde erweitert um die möglichen Kindelemente `<Transcript>` und `<Reference>`.
  Dies sind vorübergehende Felder füt die Verarbeitung im IQB-Studio, die nach der Einführung des geplanten Metadaten-
  standards wieder entfernt werden.

## 14.8.0
### Bugfixes
* Wiederherstellen gelöschter Logins auf anderem Workspace wird verhindert: Hatte man einen Login gelöscht, die damit
  erhobenen Daten jedoch nicht, und hatte man anschließend einen gleichlautenden login auf einem anderen workspace
  erstellt, so wurde dieser mit den Daten und Booklets des alten verbunden. Dies ist nun behoben.
* Das Hochladen mehrerer Dateien im Workspace-Adminbereich wird nun mit einem einzigen Request durchgeführt. Dies führt
  dazu, dass man z. B. eine Unit-xml und die dazugehörige voud-Datei gleichzeitig hochladen kann.
* Status "untätig" im Gruppen-Monitor ("Testleitungskonsole") wird verlässlich nach 5 bis 8 Minuten angezeigt.
  Zuvor wurde er unter bestimmten Umständen nicht korrekt angezeigt.

### Änderungen
* Wenn einem Testtaker nur ein Testheft zugeteilt ist, dann wird man nach erfolgreichem Login nicht mehr zur
  Testheft-Übersicht weitergeleitet. Stattdessen wird das Testheft direkt gestartet.

## 14.7.0
### Neue Features
* Neue Rolle Studienmonitor (`monitor-study`). Der Studienmonitor hat Zugriff auf alle Gruppen per
  Gruppen-Monitor. Weitere Funktionen sind geplant.

### Verbesserungen
* Rückmeldung beim Hochladen von Testtakers-Dateien über bereits vorhandene Logins oder Gruppen verbessert.
* Teilnehmer können auch mit dem Gruppen-Monitor ("Testleitungskonsole") nicht in zeitgesteuerte Blöcke verschoben
  werden, wenn deren Zeit abgelaufen ist. Dies wird im Gruppen-Monitor nun auch visuell dargestellt.

### Sicherheit
* Content-Security-Policy hinzugefügt.
* Unsichere Abhängigkeiten im Broadcasting Service entfernt


## 14.6.0
### Änderungen
* Im Gruppen-Monitor ("Testleitungskonsole") werden Tests, die noch nicht gestartet worden sind, nicht mehr
  mitgesteuert. Wenn vor dieser Änderung beispielsweise alle Teilnehmer in den zweiten Block geschoben worden sind,
  starteten Teilnehmer, die die Studie später nachholten bei block zwei. Da dieses Verhalten bei Nachhol-Sitzungen
  hinderlich war, wurde es nun geändert. Noch nicht gestartete Tests sind gar nicht anwählbar, gesperrte Tests sind es,
  werden aber nicht automatisch mitselektiert, damit man sie anwählen und wieder entsperren kann.

### Neue Features
* Es kann nun gesteuert werden, wann beim Bearbeiten von zeitbeschränkten Blocks Warnungen angezeigt werden sollen.
  Der Standard ist weiterhin bei noch 5 und bei noch einer verbleibenden Minute.
  Hierfür gibt es nun den Booklet-Parameter `unit_time_left_warnings` und den Customtext-Token `booklet_msgTimerStarted`

### Sicherheit
* Sitzungen werden beim Log-Out auch serverseitig deaktiviert.
* Kleine eventuell für XSS-Angriffe nutzbare Sicherheitslücke behoben.

### Bugfixes
* Abgelaufene und wieder freigegebene Sitzungen können ohne Leerung des Browser-Caches wieder verwendet werden
* Hatte man in einer Instanz einmal die Workspace-Admin-Ansicht geladen, konnte danach kein Test mehr gestartet werden,
  ohne dass die Seite neu geladen wurde. Dies ist behoben.
* Nachrichten im Seiten-panel des Gruppen-Monitors verschwinden wieder nach einiger Zeit.

## 14.5.1
### Bugfixes
* Gruppen im Modus `run-review` werden in der Workspace-Übersicht "Ergebnisse/Antworten" wieder angezeigt,
  wenn es reviews gibt.

## 14.5.0
### Sicherheit
* Softwareupdate: Aktuelle Versionen von PHP und Apache
* Information Disclosure: Backend-Calls liefern die Versionen von PHP Apache nicht mehr aus
* Unzureichende Entropie bei Session-Tokens beseitigt
* Enumerierung von Admin-Benutzernamen durch timing-attacks erschwert

### Bugfixes
* *Schwerer Fehler behoben*: Mehr als 15-20 Anmeldungen gleichzeitig mit einem Login im Modus `hot-run-restart` führten
  in der Version 14.4.0 zu Fehlern.
* Es werden *keine* Einträge in der Workspace-Übersicht "Ergebnisse/Antworten" mehr durch Testdurchgänge im Demomode erzeugt.

### Verbesserungen
* Personen die sich mit ein und selben Login im Modus `hot-run-restart` angemeldet haben, erhalten nun keine
  fortlaufende Nummer mehr als Bezeichner (in den Ergebnisdaten), sondern einen Code. Ein Fortlaufender bezeichner hat
  sich als technisch nicht verlässlich möglich erweisen, wenn Anmeldungen gleichzeitig vorn statten gehen.

## 14.4.0
### Verbesserungen
* Localstorage muss nach Update des Testcenters nicht mehr gelöscht werden

### UI
* Super-Adminbereich: Arbeitsbereiche können durch Namensänderungen nicht mehr denselben Namen tragen

### Bugfixes
* "Leerzeilen-Problem" gelöst: Unter bestimmten Umständen konnten, wenn z. B. mehrere Sessions eines logins im
  `hot-run-restart`-Modus gleichzeitig gestartet werden, doppelte Sessions erzeugt werden. Der Effekt waren zusätzliche
  "Leerzeilen" in den Ergebnisdaten.
* Startvorgang bricht nicht mehr ab, wenn fehlerhafte XMLs im Workspace liegen.

## 14.3.0
### Bugfixes
* SysCheck: Units mit externer Definition funktionieren wieder
* Logins verbleiben nicht mehr in der Datenbank nach dem Löschen eines Workspaces.
* Das Löschen von Dateien, die von anderen verwendetet werden (z. B. Units in einem Booklet), werden wieder korrekt
  verhindert.
* Zeitanzeige in Demo- und Review-Modus repariert

### UI
* Adminbereich: Arbeitsbereich kann durch Änderung der URl gewechselt werden

### Verbesserungen
* Veränderter Anwendungsparameter für Broadcasting-Service
  - Kann nun mittels BROADCAST_SERVICE_ENABLED an- und abgeschaltet werden
  - Die zugehörigen URLs werden dynamisch anhand dieses Schalters generiert und
    tauchen nicht mehr in der Konfigurationsdatei (.env) auf

### Sicherheit
* Ausschalten der Unterstützung für veraltete TLS-Versionen 1.0 and 1.1
* Einschränkung der verfügbaren TLS-Cipher-Suiten
  - TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
  - TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
  - TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256
  - TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384
  - TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256
  - TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384

### :warning: Hinweis für Administratoren
Falls der Update-Mechanismus nicht verwendet wird, muss das environment-file (.env) entsprechend angepasst werden:
- `TLS=off` / `TLS=on` muss gegen TLS_ENABLED=no/TLS_ENABLED=yes ersetzt werden.
- `BROADCAST_SERVICE_URI_PUSH` und `BROADCAST_SERVICE_URI_SUBSCRIBE` können entfernt werden. Stattdessen wird der
  Parameter `BROADCAST_SERVICE_ENABLED=true` (=false) verwendet, um zu bestimmen, ob Websocket-Verbdinungen versucht werden sollen.


## 14.2.0
### Bugfixes
* Benutzerdefinierte Beschriftungen (CustomTexts) werden korrekt zurückgesetzt, wenn neu eingeloggt bzw. ein
  neues Booklet geladen wird.
* Die Zeitbeschränkung kann nicht mehr durch Click auf das IQB-Logo umgangen werden

### Sicherheit
* Updates sehr vieler NPM-Pakete, Basis-Images und anderer Komponenten
* CORS wurde aktiviert
* Verschiedene tls-security-headers hinzugefügt


## 14.1.0
### Bugfixes
* Kleiner Fehler behoben beim Aufräumen der DB, wenn Dateien gelöscht werden.
* Kleiner Fehler behoben beim Laden von Playern, deren Dateiname von der ID abweicht.
* Das Löschen von abhängigen Dateien wurde nicht korrekt blockiert.
* XML-Dateien, die ein BOM enthalten, können trotzdem verwendet werden.

### :warning: Hinweis für Administratoren

Die folgende Hinweise sind nur relevant, falls nicht das Standardsetup samt Update-Mechanismus verwendet wird.

* Die Konfigurationsdatei für die Datenbank muss zur Verfügung stehen.
Beispielkommando mit wget:
```
wget -nv -O config/my.cnf https://raw.githubusercontent.com/iqb-berlin/testcenter/14.1.0/scripts/database/my.cnf
```
* Der Name der TLS-Konfigurationsdatei wurde angepasst und zusätzliche Sicherheitseinstellungen hinzugefügt.
Falls der Patch-Mechanismus nicht verwendet wird, kann der Standardinhalt per Hand übertragen werden.
  ([Pfad zur Standardeinstellung](https://raw.githubusercontent.com/iqb-berlin/testcenter/master/dist-src/tls-config.yml))

## 14.0.1

### Bugfixes
* Kleiner Fehler behoben beim Aufräumen der DB, wenn Dateien gelöscht werden.
* Kleiner Fehler behoben beim Laden von Playern, deren Dateiname von der ID abweicht.


## 14.0.0
### :warning: Wichtige Änderungen für Studienleitungen

#### Unit-Definitionen

**Achtung! Diese Änderungen können es unter Umständen nötig machen, ältere Units zu bearbeiten! Wenn die Studien aus
einem aktuellen IQB-Studio exportiert worden sind, sollte es jedoch kein Problem geben, da dann Kennung und
Dateinamen immer identisch sind.**

Die Logik der Playerauswahl hat sich geändert.
In den Unit-Definitions Dateien gibt es im `<Defintion>`- bzw. `<DefintionRef>`-Element
das Attribut `player`. Dessen Wert wird nun anders interpretiert, nämlich nicht mehr als Dateiname,
sondern als Kennung des Players, wie sie in dessen Metadaten hinterlegt ist.

Zulässig sind folgende Schreibweisen:
`<Defintion player="verona-player-absurd@1.0>`
oder
`<Defintion player="verona-player-absurd-1.0>`

In diesem Beispiel benötigt die Unit einen Player, der die ID `verona-player-absurd` hat und in der
Version 1.0 vorliegt, vollkommen unabhängig davon, ob die Datei dazu `verona-player-absurd@1.0.0.html`,
`absurd-playerV1.0html`, oder ganz anders heißt.

Vorher wäre dazu ein Player aus einer Datei `verona-player-absurd@1.0.html` bzw.
`verona-player-absurd-1.0.html`, gesucht worden, egal, was tatsächlich in dieser Datei enthalten gewesen
wäre. Dabei gab es gewisse Spielräume bei der Schreibweise der Dateinamen, so konnte
`verona-player-absurd@1.0.html` z. B. eine Datei `verona-player-absurd@1.0.1.HTML` auswählen.
Die Dateiendung `.html` war optional, daher sehen die ehemaligen Dateiverweise in oft genau aus wie
die jetzigen Kennungen.

Eine genaue Spezifikation einer Patch-Version ist nicht mehr möglich. Alles, was nach der Kennung kommt,
also zum Beispiel eine dritte Versions-nr wird ignoriert.

Ein Arbeitsbereich kann nun, analog zum IQB-Studio immer nur eine patch-version eines players enthalten, also nicht zugleich eine
Version 1.2.3 und 1.2.4 desselben players.

### :warning: Wichtige Änderungen für Administratoren
Es wird nun docker-compose v2 verwendet! Docker-compose-standalone wird nicht mehr länger benötigt,
dafür das [compose plugin für docker](https://docs.docker.com/compose/install/linux/).

**Achtung**: Beim ersten hochfahren braucht der Datenbankcontainer wegen des MySQL-updates sehr lange. MySQL führt selbstständig eine Datenmigration durch. Brechen Sie diesen Vorgang keinesfalls ab, da sonst ihre Datenbank beschädigt wird. :warning:

### Performance
Diese Version ist vor allem ein großes Upgrade in Sachen Performance: Besonders heikle Flaschenhälse wurden beseitigt,
sodass Vorgänge wie das Laden eines Tests oder eines Arbeitsbereiches in der Admin-Ansicht
schneller und vor allem mit wesentlich (bis zu quadratisch) weniger Dateizugriffen auskommt.
Damit sollte die Anwendung mit **wesentlich** mehr gleichzeitigen Benutzern arbeiten
können. Vorangegangene Lasttests hatten eine Grenze bei etwa 5000 gleichzeitigen
Ladevorgängen festgestellt.

### Sicherheit
* Es wird eine aktuelle MySQL Version verwendet

## 13.3.1
### Neue Fetaures
* CustomTexts können jetzt (wieder) nicht nur Login-bezogen in der Testtakers.xml sondern auch Testheft bezogen in der Booklet-XML festgelegt werden.
* Die Verona-Schnittstelle wird jetzt auch in der Version 5 unterstützt

### Sicherheit
* "Secure Client Initated Renegotiation" nicht mehr möglich
* TLS 1.2 im Datenbank Container
* Neuste Traefik Version

### UI
* Kleinere Verbesserungen im Bereich SystemCheck
* Die Beschriftung "Überwachung starten" lässt sich nun ändern

## 13.2.2
### Bug Fixes
Zu große Antwort-Daten (durch GeoGebra erzeugt) führten zu Fehlern.

## 13.2.1
### UI
* Bestimmte Schaltflächen im Administrations-Interface bekamen angemessenere Beschriftungen.
* Die Eingabefelder (Login, Code-Eingabe, Freigabewort) mit denen SuS konfrontiert werden können, wurden deutlicher als Eingabefelder gestaltet, da SuS sie sonst von den SuS manchmal nicht als solche erkannt wurden.

## 13.2.0
### Performance
Diese Version enthält eine starke Optimierung der Test-/Arbeitsbereich-Auswahl, die nun sehr viel schneller läd und
Serverzugriffe spart.

### Bug Fixes
Das update-script wurde repariert!

### Information for developers
#### API
* The Session endpoints `[GET] /session`, `[PUT] /session/person`, `[PUT] /session/login` and `[PUT] /session/admin`
  return a new format containing not only the IDs, but also the labels and other useful stuff.

  See: https://pages.cms.hu-berlin.de/iqb/testcenter/dist/api/index.html#tag/session-management/paths/~1session/get

  The old format is still delivered as well, but will be removed at some point in the future.

* Some endpoints are no longer necessary and therefore got deprecated:
  - `[GET] /monitor/group/{group_id}`
  - `[GET] /workspace/{workspace_id}`


## 13.1.0
In dieser Version wurde der experimentelle Bereich "Anhang-Verwaltung" hinzugefügt. Da dieses Feature noch im
experimentellen Status ist, ist es zunächst versteckt und undokumentiert. Ein Update ist nur erforderlich, wenn es
genutzt werden soll; weitere nennenswerte Änderungen gibt es nicht.

## 13.0.0
Für diese Testcenter-Version wurde die gesamte Grundarchitektur der Anwendung überarbeitet, um von jetzt an schneller
und einfacher weitere Verbesserungen und neue Funktionen liefern zu können.
Der Code dieses neuen Testcenters befindet sich unter [einer neuen URL](https://github.com/iqb-berlin/testcenter).

Daneben gibt es große Verbesserungen in folgenden Punkten
- Sicherheit: Aktualisierung auf aktuelle Pakete und Webserver-Komponenten.
- Stabilität: Durch Netzwerkfehler während der laufenden Testung fehlschlagende Aktionen (z. B. Antworten speichern)
  führen nicht mehr zu einer sofortigen Fehleranzeige, sondern können vorher bis zu dreimal erneut versucht werden.
- Kompatibilität: Das Testcenter akzeptiert nun die erweitere Unit-Definition wie sie aktuelle Versionen des IQB-Studios
  produzieren. Alle älteren Units und Player funktionieren weiterhin.

Das Release wird durch zahlreiche kleinere Verbesserungen und Bugfixes abgerundet, z. B.:
- Zeitgesteuerte Blöcke: Zeit wird durch Pausierung nicht mehr zurückgesetzt, Weiterleitung nach Zeitablauf repariert.
- Verbesserungen in der UI, z. B. im Review-Dialog.
- Bestimmte, gelegentlich bem (Neu-)laden von Testungen auftretende Fehler beseitigt.
- Gelöschte logins, verblieben unter bestimmten Umständen im System; dies ist bereinigt.


### Information for Administrators
#### Migration from old version

1. Although update from previous version *should* be possible seamlessly this update contains a major architectural
redesign and making a backup before the update __is strongly recommended__.

2. Rename or remove old installation-dir. (eg `mv testcenter testcenter-backup`).

3. Download and run installer [as put in the readme](https://pages.cms.hu-berlin.de/iqb/testcenter/pages/installation-prod.html).
Use old `.env`-file als reference for DB-credentials and other settings.
__important__ use "t" for the salt settings, because older versions did not accept other salts.



## 13.0.0-rc.7
..


* The Ngnix-Config of the frontend-container is now available for custom edits under /config.

## API Changes
### XML Exchange Formats
* The unit.XML is vastly extended. No breaking changes.




## Backend 12.4.2
* radically speed up initialization and tests and fix workspace loading issues

## Backend 12.4.1
* Update PHP from 7.4.22 to 7.4.29 (patch) and Apache to 2.4.53

## Backend 12.4.0
### New Feature: so-called resource-packages.
Uploaded zip files with the extension .itcr.zip - resource-packages - now get a special treatment:
  1. All files they contain are regarded as resources (Testtakers.xml and such would be handled as resources to).
  2. These files do NOT appear in the file list, not do the get validated
  3. Deleting the package causes all those files to be deleted.
This can be used for special resources which shall be loaded by the player via *directDowlaodURL*. But pay attention:
Those get neither preloaded like the rest of the booklet nor do they count into the size of the calculation of the test!
Example applications: GeoeGebra (needs to fetch 70+ files), or large videos which shall be streamed.

You can declare now dependencies of Units to some resource-files or -packages in the unit.xml to make the validator
aware of it:
```
  <Dependencies>
    <File>sample_resource_package.itcr.zip</File>
  </Dependencies>
```

### Bugfixes
* (#241) Fix a bug which occurred, when a Booklet was assigned to a Login with mode='monitor-group'.
* (#388) Fix various bugs in the context of the Zip-File Upload.


## 12.3.3
### Bugfixes
* (#239, #238) Fix file reading issues in initialization

## 12.3.0
### Bugfixes
* (#366) Fix: In live-mode the group-monitor didn't update when Testtakers.XMLs get updated or deleted.

### Result-Data / Group-Monitor
* (#231) Logins of the same name (created with `hot-run-restart`-mode) get now a number into there display-name to be
 distinguishable. In result/log-data export, this number is stored in the field `code`.

## Backend 12.2.3
### Bugfixes
* Fix critical bug in communication between broadcasting-service and backend

## Backend 12.2.1
Set a maximum for filenames in workspace of 120 characters.

## Backend 12.2.2
* massive performance improvement by caching file information in the DB.

## Frontend 12.1.7
* (#385) Fix Bug: If testee is on the please-enter-code-screen and group-monitor moves him to the same block,
  it should become unlocked (but didn't).

## Frontend 2.1.6
* (#382) When "Finish Test" gets hit, NavigationRestrictions will be checked.

## Frontend 12.1.4
* Fix Navigation Bug from 12.1.3: When a testlet had a locking code, but was unlocked, the unit didn't get tested
  for force_presentation_complete/force_response_complete when leaving.

## Frontend 12.1.3
* Various Bugfixes:
* (#361) clock and messages in  demo-mode are broken
* (#373, #359, #376, #358, #374) could not leave unit behind codeword when navigationRestrictions
* (#379, #372) testee was required to enter codeword even when forced into block by monitor

## Frontend 12.1.2
* Fix Login on Safari

## Frontend 12.1.1
* Fix critical bug in debouncing responses between frontend and backend which led to dataloss in case of very fast
  navigation between units

## Frontend 12.1.0
* There are different login-button for admin-users and for testees now.

## Frontend 12.0.3
Various Bugfixes:
* (#341) When you visited a test in demo-mode as a monitor, and terminated it, you returned to the starter but didn't see the monitor-monitor button again. That got fixed.

## Backend 12.0.2
Fixes data-migration from versions before 12.0.0. With the update to version 12.0.0 the way, response-data is stored
changed. Data from existing units should be migrated, but that might fail in some installations. With this patch
12.0.2 this state will be repaired and the remaining data will get migrated.

## Frontend 12.0.2
Various Bugfixes:
* (#341) When you visited a test in demo-mode as a monitor, and terminated it, you returned to the starter but didn't see the monitor-monitor button again. That got fixed.
* (#340) After reload you return to the correct unit now
* (#335) Order of checks when leaving a unit is fixed: First check completeness, then ask for leaving the timed block
* (#347) Dont't check navigationLeaveRestrictions if unit is already time-locked.

Minor Changes
* In "demo" mode "showTimeLeft" is off now
* Use Font Roboto everywhere

## Backend 12.0.1
* Timeout for admin sessions was extended to 10h (from 30min)

### Bugfixes:
* Wrong numbers in Results overview
* Handle bogus Player-Metadata


## 12.0.0
This update makes the Tescenter Verona3- and 4 compatible.

### Endpoints
* the responses-output from `/workspace/{ws_id}/responses` and `/workspace/{ws_id}/report/response`
  now contains the chunk names. eg: `{"all":"{\"key\": \"value\"}"` instead of `{\"key\": \"value\"}`
* new Endpoint `/{auth_token}/resource/{resource_name}` is an alternative way for fetching resources. It can be used as
  `directDownloadUrl`-parameter (see [here](https://verona-interfaces.github.io/player/#operation-publish-vopStartCommand))
  in Verona4-players.
* Those deprecated endpoints are removed
  * `[GET] /workspace/{ws_id}/logs`
  * `[GET] /workspace/{ws_id}/reviews`
  * `[GET] /workspace/{ws_id}/responses`
  * `[GET] /workspace/{ws_id}/sys-check/reports`

### XSD
* in the `Booklet.xml`-format a new restriction is allowed: `<DenyNavigationOnIncomplete>`. It forbids the leaving of
  units of a testlet under certain circumstances: if the unit was not presented oder responded completely. The attributes
  `presentation` and `response` may have the values `OFF`, `ON` and `ALWAYS`. Always tells the testcenter, to check
  the completeness and response-progress everytime the unit shall be left regardless of teh direction. `ON` only checks
  if the testee want to proceed forwards.
* The `Booklet.xsd` now validates correctly that `<unit>`-id must only be unique if no alias is set and otherwise the
  alias must be unique.

### Database
* The unit-data now gets stored in an additional table `test_data`, not in `tests` anymore to allow chunkwise updates.
  There will be a data-migration, but depending on the specific format of the player it can be possible, that
  previously edited units will not be restored correctly.
* See `scripts/sql-schema/patches.mysql.d/12.0.0`.

## 11.6.0
This update refactors the CSV-output for various data: logs, reviews, test-results and sys-check-reports.
The CSVs can now all be generated in the backend and retrieved via analogous endpoints. The data is also available
as JSON. All CSVs contain BOMs now.

### Endpoints
* The four new endpoints for retrieving reports:
  * `[GET] /workspace/{ws_id}/report/log`
  * `[GET] /workspace/{ws_id}/report/review`
  * `[GET] /workspace/{ws_id}/report/response`
  * `[GET] /workspace/{ws_id}/report/sys-check`
* The old ones are now deprecated and will be removed soon:
  * `[GET] /workspace/{ws_id}/logs`
  * `[GET] /workspace/{ws_id}/reviews`
  * `[GET] /workspace/{ws_id}/responses`
  * `[GET] /workspace/{ws_id}/sys-check/reports`


## 11.5.0
Fixes some issues in the file-management.

## 11.2.0
Adds the missing second endpoint for the customization-module.
### Endpoints
* contains the new endpoint `[PATCH] /system/config/custom-texts`, which updates the key-value-store for the frontend analogous to customTexts.


## 11.1.0
This update provides the API for the customziation-module.

### Endpoints
* contains the new endpoint `[PATCH] /system/config/app`, which updates the key-value-store for the frontend analogous to customTexts.
* `[GET] /system/config` provides the key-value store 'app-config' as well.
### Database
* See `scripts/sql-schema/patches.mysql.d/11.1.0`

## 11.0.0
This update contains various changes around the improved Group-Monitor.
### Endpoints
* A new endpoint `[GET] /system/time` was added to retrieve the server's time and time zone.
* A new endpoint where added: `/monitor/group/{group_name}/tests/unlock`
* A new endpoint was added: `[POST] /test/{test_id}/connection-lost`. It can be triggered by a closing browser as well
  as from the broadcasting-service to notify a lost connection to the testController. Note: This endpoint does not
  need any credentials.
### Database
* See `scripts/sql-schema/patches.mysql.d/11.0.0`

## 10.0.0
This update does not contain new functionality. It's about the init/install script, which can do database-migration from
older to newer versions by itself now. The version 10 indicates the beginning of an era with versioned database-schemas.
There is no manual patching necessary anymore after an update. So changes in the DB does not force a new major-version
anymore.

## 9.2.0
### XSD
* Additional elements and attributes needed by teststudio-lite where added. They have no affect for the testcenter at
the moment.

## 9.1.0
### Endpoints
* You can now insert an optional parameter `/alias/{alias}` in the end to obtain data if unit is defined with
an alias in the booklet. This is an HotFix for https://github.com/iqb-berlin/testcenter-frontend/issues/261.

## 9.0.0
The main content of this update is a complete refactoring of the (XML-)File-classes,
Workspace validation and XML-File-Handling. The main goal was to keep validity and
consistency of the workspaces. The refactoring shall also allow more and deeper validation
checks, update scripts and more in the future. The whole part of the software is now backed
with unit-tests galore.
### Requirements
* **PHP 7.4 is now required**
### Endpoints
* The `[GET] /workspace/{id}/validation` endpoint **was removed completely**.
  Validation takes now place on file upload and on `[GET] /workspace/{id}/files`.
* Return-Values and Status-Codes of `[POST] /workspace/{id}/file`
  and `[GET] /workspace/{id}/files` where changed **significantly** to contain the
  file's validation information as well as some metadata to display in the frontend.
### XML
* XML-files without a reference to a XSD-Schema generate a warning now. Currently,
  the reference can only be done with the `noNamespaceSchemaLocation`-tag!
* Player-Metadata as defined in [verona2](https://github.com/verona-interfaces/player/blob/master/api/playermetadata.md)
  is supported now.
### Config
* `config/system.json` contains a new (optional) value: `allowExternalXMLSchema`
  (boolean, defaults to true) . It defines wether the program is allowed to fetch
  XSD schemas from external URLs.

## 8.0.0
The role `monitor-study` / `workspaceMonitor` was removed completely and all functions and endpoints depending on it.
### XML
* Mode `monitor-study` was removed from the `mode`-attribute
### Endpoints
* The following endpoints where removed
* `[PATCH] /{ws_id}/tests/unlock`
* `[PATCH] /{ws_id}/tests/lock`
* `[GET] /{ws_id}/status`
* `[GET] /{ws_id}/booklets/started`

## 7.4.0
### XML
* A new mode for logins is allowed now: `run-demo`

## 7.0.0
### Endpoints
* Log- and State-Endpoints
  * `[patch] \test\{test_id}\state`
  * `[put] \test\{test_id}\log`
  * `[patch] \test\{test_id}\unit\{unit_name}\state`
  * `[put] \test\{test_id}\unit\{unit_name}\log`
    were changed:
  * They all take items in the form
  ```
  [
    {
       "key": __my_key__,
       "content": __my_content__,
       "timeStamp": 1234567891
    }
  ]
  ```
  * A state change automatically whites a log now.
* `Timestamp` parameter in various endpoints is now `timeStamp` to resemble the Verona 2 Standard

## 6.1.0
### Database
* You have to apply database structure changes,
  see `scripts/sql-schema/patches.mysql.sql`

## 6.0.0
* Hint: Sample Data/Player is still not supporting Verona 2.0 Interface,
  although compatible frontend version expect them!

## 5.0.3
### Config
* You have to manipulate the contents of `config/system.json`: You need now two parameters
  `broadcastServiceUriPush` and `broadcastServiceUriSubscribe` instead of just `broadcastServiceUri`.

## 4.0.0
Introduced the group-monitor for the frist time.
### XML
#### Testtakers
- `name`-attribute of `<group>`-element is now called `<id>`
- introduced optional attribute `label` for `<group>`-element
- in `<Metadata>`-element, only the optional `<Description>` field remains
#### Booklet
- changed defintion of `<Testlet>`-element to get rid of a warning,
  that `<Unit>` was not allowed in some legal constellations
- `id`-attribute is now mandatory for testlets
- `<Units>`-element can not contain `id` or `label` (since it won't be
  visible anywhere anyway), and first `<Restrictions>` can not contain
  `<CodeToEnter>`, which would not make any sense
- Made `<Restriction>` more readable: generic `parameter`-paremater is
  now renamed to `minutes` in context of `<TimeMax>` and to `code` for
  `<CodeToEnter>`-element.
- in `<Metadata>`-element, the elements `<ID>` and `<Label>` are mandatory,
  and `<Description>` is optional, the rest does not exist anymore.
#### SysCheck
- in `<Metadata>`-element, the elements `<ID>` and `<Label>` are mandatory,
  and `<Description>` is optional, the rest does not exist anymore.
#### Unit
- in `<Metadata>`-element, the elements `<ID>` and `<Label>` are mandatory,
  and `<Description>` is optional, the rest does not exist anymore.
