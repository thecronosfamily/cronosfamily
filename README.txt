CROFAM Website, Version 2.4 (Umfragen, Wallet + WalletConnect, Buy-Sektion)
==========================================================

HOCHLADEN
Den kompletten Inhalt dieses Ordners auf den Webserver laden.
Am besten über einen echten Webserver testen. Beim Doppelklick auf index.html blockiert
der Browser die selbst gehosteten Schriften, dann erscheint eine Ersatzschrift.

DATEIEN
index.html      Startseite
styles.css      Design (dunkelblaues Wabenmuster, Gold)
app.js          Menü, Löwen-Wand, Mint-Countdown, Staking-Diagramm, Live-Treasury
                (NFT-Staking verlinkt auf Obsidian: obsidian.finance/crommunities/mze4cgr9rXulJDyJAkos/nfts)
assets/         Bilder, Hintergründe und Schriften (alles selbst gehostet)

LIVE-DATEN (alle 60 Sekunden, solange die Treasury sichtbar ist)
- Gestakte $CROFAM der Treasury: Staking-Contract 0xb92a...DB20 auf Cronos
- $CROFAM, WCRO und CRO in der Treasury-Wallet 0xeef6...4A19: Cronos RPC
- Preise: $CROFAM in CRO (VVS-Pool) und CRO in USD: DEX Screener
- Ist eine Quelle nicht erreichbar, zeigt die Seite die zuletzt bekannten Werte und sagt das.
  Ersatzwerte stehen oben im Treasury-Teil von app.js (state.prices, state.bal).

FLOOR JE RARITY (seit 22. Nov, live)
Die Kacheln "Floor on Ebisus Bay" zeigen den Preis des günstigsten gelisteten Löwen der
jeweiligen Rarity. Quelle: api.wolfswap.gg/factions/ebisus/listings (dieselbe API, die
app.ebisusbay.com nutzt), alle 60 Sekunden, solange der Abschnitt sichtbar ist.
Bild und Floor-Kachel verlinken auf Ebisus Bay, gefiltert nach der Rarity.
Ist nichts gelistet: "None listed". Ist die API nicht erreichbar: "View on Ebisus Bay".
Es werden bewusst keine Löwen-Nummern angezeigt.
Code: app.js, Block "Live-Floor je Rarity".

VERSIONIERUNG
styles.css und app.js werden mit ?v=20261127a geladen. Bei jeder Änderung erhöhen.

WALLET + STIMMRECHT ("Your Lionhearts", app.js, Block CFG)
- contract:       LIONHEARTS-Contract auf Cronos nach dem Mint eintragen. Solange leer,
                  zeigt die Seite einen Hinweis und eine Vorschau mit Beispiel-Löwen.
- rarityTrait:    Name des Seltenheits-Traits in den Metadaten (Standard "rarity").
- tattooTrait:    Name des Tattoo-Traits (Standard "tattoo", auch "Tattoo 2" usw.).
- projectTattoos: Liste ALLER Projekt-Tattoos, genau wie in den Metadaten geschrieben.
                  Jedes verschiedene Projekt-Tattoo bringt +0,05x Stimmen (14 = x1,7), alle 15 = x2.
- Stimmen: Common 1, Uncommon 1.5, Rare 2, Epic 3.5, Legendary 5.
- Gelesen wird zuerst über ERC721Enumerable, sonst werden alle 777 ownerOf abgefragt.
- Vorschau jederzeit: index.html?demo=1
- Unterstützt Browser-Wallets (MetaMask, Crypto.com DeFi Wallet, Rabby usw.) und wechselt
  auf Cronos (Chain 25).
- WalletConnect (QR-Code / Handy-Wallet): Reown AppKit 1.8.24 von jsDelivr, wird erst beim
  Klick geladen. Project ID in app.js bei WC.projectId. Die ID funktioniert NUR auf
  thecronosfamily.com und www.thecronosfamily.com (Allowlist im Reown-Dashboard) sowie
  localhost. Neue Domain = im Dashboard unter Configuration > Domain ergänzen.

UMFRAGEN
- admin.html: Umfragen starten und beenden, Contract und Projekt-Tattoos eintragen,
  Rarity-Snapshot laden. Nicht verlinkt, geschützt durch das Admin-Token.
- Der Vote-Server ist ein Cloudflare Worker (separates ZIP crofam-vote-server.zip, NICHT
  auf den Webserver laden). Anleitung: ANLEITUNG.txt im Server-ZIP.
- Worker-Adresse in app.js bei VOTE_API eintragen. Solange leer, ist das Umfrage-Banner
  ausgeblendet und der Vote-Tab zeigt "Polls start soon".
- Läuft eine Umfrage, erscheint sie automatisch unter dem Hero, dazu der Button "Vote".
  Beendete Umfragen bleiben 21 Tage mit Ergebnis sichtbar.
- Sind Contract und Projekt-Tattoos im Admin eingetragen, nutzt die Website diese Werte
  automatisch (die Einträge in app.js CFG sind dann nur noch Ersatzwerte).

HERO: LIVE-LEISTE UND MINT-COUNTDOWN
- Live-Leiste unter dem Hero: Preis mit 24h-Änderung, Market Cap (Preis x 1.000.000.000),
  Liquidität (DexScreener), Anteil gestakt (Staking-Contract) und Treasury-Wert.
- Mint-Countdown bis 21. Nov 2026, 20:00 UTC. Danach "Live now" und, sobald der Contract im
  Admin eingetragen ist, automatisch "x / 777 minted" mit Balken.

LIQUID NFTS
Link in app.js bei LIQUID_NFT_URL eintragen. Solange leer, zeigt der Button "Link follows".

BUY-SEKTION (index.html, data-buy=...)
- cro.trade: Token steckt im Link, öffnet direkt CROFAM.
- WolfSwap und Obsidian: Links nutzen ?inputCurrency=CRO&outputCurrency=<CROFAM>.
  Das Format ist nicht bestätigt. Bitte testen: Wenn nicht vorausgewählt wird, auf der
  Seite CRO -> CROFAM auswählen und die URL aus der Adresszeile hier eintragen.

VOR DEM LIVEGANG
- Mint-Preise (Whitelist 210 CRO, Public 250 CRO) und Uhrzeit (Nov 21, 8 PM UTC) prüfen.

GESTAKTE LIONHEARTS (seit 23. Nov)
Gestakte Löwen liegen im Obsidian-Staking-Contract. "Your Lionhearts" fragt beim Vote-Server
(/staked?wallet=...) nach, welche Löwen diese Wallet gestakt hat, zeigt sie mit dem Badge
"Staked" und zählt sie für die Stimmen mit. Ohne Vote-Server erscheinen nur die Löwen in der Wallet.

VVS-LIQUIDITY IN DER TREASURY (seit 23. Nov)
Zusätzlich zur Obsidian-V3-Liquidity liest die Treasury die CROFAM/WCRO-Positionen der
Treasury im VVS-V3-Pool vom Token-Start (Pool 0x2B70cBE881DCcFA26B58FC2d0215e30B2520B677, 1 % Fee).
Leere, geschlossene Positionen werden übersprungen. Die CROFAM darin zählen zum Anteil am Supply.

PFP STUDIO (seit 27. Nov)
Neue Seite studio.html (Menüpunkt "PFP Studio", am Handy im Dropdown). Holder laden ihre Löwen
per Wallet, per Adresse oder per Löwen-Nummer (auch gestakte) und erzeugen im Browser
- ein Profilbild 1000×1000 (Rahmen Gold/Hexagon/Cyan-Glow/Clean, Extras Weihnachtsmütze/Krone, $CROFAM-Badge)
- ein X-Banner 1500×500
Download als PNG. Direktlink zu einem Löwen: studio.html?lion=123
Code: studio.js, Styles am Ende von styles.css ("PFP Studio").
Bilder kommen vom Ebisus-CDN; falls der Browser sie dort nicht verwenden darf, über den
Vote-Server (/img/<id>, dafür muss der aktuelle worker.js deployt sein).
Neue Extras: in studio.js eine Zeichenfunktion ergänzen (Koordinaten auf 1000×1000, alle Löwen
haben dieselbe Pose) und einen Button in studio.html bei "3. Extra".
