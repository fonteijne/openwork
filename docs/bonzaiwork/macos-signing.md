# BonzaiWork voor macOS tekenen en notariseren

> **Wat.** BonzaiWork voor macOS wordt getekend met het **Developer ID** van ons Apple Developer-account en
> genotariseerd door Apple, op een Mac waar dat account in Xcode staat. Wie de app installeert, krijgt geen
> waarschuwing van Gatekeeper meer, en "Open toch" of `xattr` zijn niet meer nodig.
> Stand: 5 december 2026. Nog niet uitgeprobeerd op een Mac: zie §6.

## 1. Besluit

| # | Besluit | Gevolg |
|---|---|---|
| MS1 | **Alleen ons Developer ID.** Een mac-build wordt getekend met het certificaat "Developer ID Application: … (team-ID)" van ons account. Niet ad hoc, niet met een zelfgemaakt certificaat, niet met "Apple Development". | Zonder dat certificaat in de sleutelhanger stopt een mac-build meteen, met wat je moet doen. Een stil ongetekende build kan niet meer. |
| MS2 | **Wat we delen, wordt genotariseerd.** Een `.dmg` of `.zip` wordt genotariseerd en het ticket wordt in de app gezet (stapelen). Een lokale testbuild (`--dir`) wordt alleen getekend. | Een gedeelde build opent op elke Mac zonder waarschuwing, ook offline. |
| MS3 | **Lokaal op een Mac, de inloggegevens in de sleutelhanger.** Notariseren gaat met een `notarytool`-profiel in je sleutelhanger. Geen wachtwoord of key in een bestand, omgevingsvariabele of de repo. | Bouwen in GitHub Actions kan nog niet; zie §7. |

De oude workaround, een zelfgemaakt certificaat, staat niet in de repo: hij zit in de sleutelhanger.
electron-builder gebruikt zo'n certificaat zonder melding. Is er geen "Developer ID Application"-certificaat,
dan neemt hij elk ander geldig code-signing-certificaat uit de sleutelhanger (of het certificaat dat
`CSC_NAME` noemt). Daarom zet de build het Developer ID nu zelf vast en controleert hij achteraf waarmee
getekend is. Ruim het oude certificaat toch op (§2, stap 3).

## 2. Eenmalig instellen op de Mac

**1. Het Developer ID-certificaat.** Xcode maakt uit zichzelf alleen een "Apple Development"-certificaat.
Dat is voor ontwikkelen en de build weigert het. Maak het juiste zo:

1. Xcode → **Settings…** (⌘,) → **Accounts**. Kies je Apple ID en daarna het team.
2. **Manage Certificates…** → **+** → **Developer ID Application**. Dit kan alleen de *Account Holder* van het team.
3. Controleer in Terminal:

   ```bash
   security find-identity -v -p codesigning
   ```

   Er hoort een regel bij te staan als `"Developer ID Application: <naam> (<TEAM-ID>)"`. Het team-ID is de
   code van tien tekens tussen de haakjes.

De privésleutel staat alleen in de sleutelhanger van deze Mac. Bouw je ook op een andere Mac, exporteer het
certificaat dan met de sleutel (Sleutelhangertoegang → rechtsklik → Exporteer, als `.p12`) en bewaar die
export veilig, nooit in de repo.

**2. Het notarisatieprofiel.** Maak een app-specifiek wachtwoord op [account.apple.com](https://account.apple.com)
(Inloggen en beveiliging → App-specifieke wachtwoorden). Sla daarna je gegevens op als profiel
`bonzaiwork-notary`:

```bash
xcrun notarytool store-credentials bonzaiwork-notary --apple-id <je-apple-id> --team-id <TEAM-ID>
```

`notarytool` vraagt het app-specifieke wachtwoord, controleert het bij Apple en bewaart het in je
sleutelhanger. Heb je liever een API-key van App Store Connect: `store-credentials` kan dat ook (`--key`,
`--key-id`, `--issuer`). Wil je een andere profielnaam, zet die dan bij het bouwen in
`BONZAIWORK_NOTARY_PROFILE`.

**3. De workaround opruimen.**

1. Zoek het zelfgemaakte certificaat: `security find-identity -v -p codesigning` toont het met een naam die
   je zelf koos (niet "Developer ID" of "Apple Development") en een SHA-1 van 40 tekens ervoor.
2. Verwijder het, met de sleutel, uit de sleutelhanger:

   ```bash
   security delete-identity -t -Z <SHA-1-van-het-zelfgemaakte-certificaat>
   ```

   `-t` haalt ook de vertrouwensinstelling weg die je er misschien voor zette. Of in Sleutelhangertoegang →
   Inloggen → Mijn certificaten → rechtsklik → Verwijder.
3. Haal oude instellingen uit je shell en je shellprofiel (bijv. `~/.zshrc`): `CSC_NAME`, `CSC_LINK`,
   `CSC_KEY_PASSWORD` en `CSC_IDENTITY_AUTO_DISCOVERY`, als je die voor de workaround zette. Controleer met
   `env | grep -E '^(CSC_|APPLE_|MACOS_NOTARIZE)'`.
4. `security find-identity -v -p codesigning` toont het zelfgemaakte certificaat niet meer.

## 3. Bouwen

Vanuit een schone checkout van de commit die je uitbrengt (README, "Testen op `nightly`"):

```bash
BONZAIWORK_LITELLM_BASE_URL=<litellm-url> node apps/bonzaiwork/scripts/package.mjs --mac dmg zip --arm64 --publish never
```

De bestanden staan in `apps/desktop/dist-electron/bonzaiwork/`. Notariseren duurt een paar minuten. Aan het
eind staat in de uitvoer:

```
[bonzaiwork] …/mac-arm64/BonzaiWork.app: signed by Developer ID Application: <naam> (<TEAM-ID>), notarized and stapled
```

Een lokale testbuild (`--dir --mac`, zoals in de README) wordt ook met het Developer ID getekend, maar niet
genotariseerd. Die is voor je eigen Mac, niet om te delen.

## 4. Wat de build doet en controleert

| Stap | Waar | Wat |
|---|---|---|
| Voor de build | `apps/bonzaiwork/scripts/package.mjs` | Kiest het ene Developer ID uit de sleutelhanger en geeft de SHA-1 als `CSC_NAME` aan electron-builder. Stopt als er geen is, als er meer zijn (kies dan met `CSC_NAME=<SHA-1>`), of als `CSC_NAME` iets anders aanwijst. Een mac-build op een andere computer dan een Mac stopt ook. |
| Tekenen | electron-builder, `apps/desktop/electron-builder.bonzaiwork.mjs` | Met hardened runtime en de entitlements van upstream, zoals upstream. `type: "distribution"` voorkomt dat hij terugvalt op "Apple Development", `forceCodeSigning` dat hij ongetekend bouwt. |
| Na het tekenen | `afterSignMac` in `apps/bonzaiwork/scripts/mac-signing.mjs` | Eerst de afterSign van upstream. Daarna: is de app getekend met een Developer ID Application-certificaat? Zo niet, dan stopt de build vóór het notariseren. |
| Notariseren | idem, alleen bij `dmg`/`zip` | `notarytool submit --wait` met het profiel; bij een afwijzing staat Apples log in de uitvoer. Daarna `stapler staple`, met herhalen als Apple het ticket nog niet heeft. |
| Controle | idem | `codesign --verify --deep --strict`, `spctl --assess --type execute` en `stapler validate`: wat Gatekeeper op een andere Mac nakijkt. |

Zelf nakijken op de gebouwde app:

```bash
app=apps/desktop/dist-electron/bonzaiwork/mac-arm64/BonzaiWork.app
codesign -dv --verbose=2 "$app" 2>&1 | grep -E '^(Authority|TeamIdentifier)='   # eerste Authority: Developer ID Application: …
spctl -a -t exec -vv "$app"                                                     # accepted, source=Notarized Developer ID
xcrun stapler validate "$app"                                                   # The validate action worked!
```

**Upstream's route werkt ook.** Met `MACOS_NOTARIZE=true` en een API-key van App Store Connect
(`APPLE_API_KEY_PATH`, `APPLE_API_KEY`, `APPLE_API_ISSUER`, zoals upstream in zijn CI) notariseert de
afterSign van upstream; de onze slaat het notariseren dan over en doet alleen de controles. Met `CSC_LINK`
(een `.p12`) kiest electron-builder het certificaat; onze controle na het tekenen geldt dan nog steeds.

## 5. Wat testers merken

- Geen melding "kan de ontwikkelaar niet controleren" of "beschadigd" meer. `xattr` en "Open toch" zijn
  niet meer nodig.
- **Eén keer een vraag van de sleutelhanger.** De nieuwe app is anders getekend dan de vorige build. macOS
  vraagt dan waarschijnlijk of BonzaiWork "OpenWork Safe Storage" in de sleutelhanger mag gebruiken. Kies
  **Sta altijd toe** (*Always Allow*), anders kan BonzaiWork je key niet lezen. Daarna blijft het stil, ook
  bij volgende builds: die zijn met hetzelfde Developer ID getekend.

## 6. Nog niet getest

Deze aanpak is gebouwd en getest in een Linux-container: de regels en de volgorde (unit-tests op
`mac-signing.mjs`) en de builder-config tegen het schema van electron-builder. Op een Mac is nog niets
getekend of genotariseerd. Bij de eerste echte build letten op:

- [ ] De build vindt het Developer ID en de uitvoer eindigt met "notarized and stapled".
- [ ] Notarisatie slaagt met alles wat in de bundel zit: de meegeleverde git (met zijn symlinks; fase 0,
      [`project-breinen-fase0.md`](./project-breinen-fase0.md) §8), de sidecars en de helper
      "OpenWork Computer Use.app".
- [ ] Op een andere Mac (of een nieuw macOS-account): de `.dmg` uit een download openen, de app starten
      zonder waarschuwing, de vraag van de sleutelhanger (§5), key nog gekoppeld.
- [ ] Brein ophalen via ssh werkt met de getekende git (geen Xcode-popup, geen Gatekeeper-melding).

## 7. Nog open

- **Tekenen in GitHub Actions.** Kan op dezelfde manier als upstream: een `.p12` van het Developer
  ID-certificaat als `CSC_LINK`/`CSC_KEY_PASSWORD` en een App Store Connect API-key met
  `MACOS_NOTARIZE=true`, als secrets in een eigen environment. Nog niet ingericht.
- **Updater-feed** (O4): automatisch bijwerken vraagt een getekende build, en die is er nu. De feed zelf en
  de updater-hook staan nog open (README, "Volgende stappen").
- **Windows** tekenen staat apart open ([`windows.md`](./windows.md), W5).
