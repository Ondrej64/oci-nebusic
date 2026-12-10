# Oči Nebušic – web pro nápady a podněty občanů

Statický web (GitHub Pages) + příjem podnětů do Google Tabulky (Google Apps Script).
Bez serveru, bez databáze, bez poplatků (kromě domény).

## Co je ve složce

| Soubor | K čemu je |
|---|---|
| `index.html` | úvodní stránka |
| `podnet.html` | formulář s mapou a fotkami |
| `jak-to-funguje.html`, `ochrana-udaju.html`, `404.html` | další stránky |
| `assets/config.js` | **jediný soubor, který upravujete:** adresa skriptu, e-mail, provozovatel |
| `assets/style.css`, `assets/form.js`, `assets/site.js` | vzhled a chování |
| `assets/vendor/` | knihovna mapy Leaflet (uložená přímo na webu, ne z cizího serveru) |
| `apps-script/Code.gs` | kód, který ukládá podněty do Google Tabulky |

Dokud v `config.js` chybí adresa skriptu, formulář běží v **ukázkovém režimu**: dá se vyzkoušet, ale nic neukládá.

---

## Krok 1: Google Tabulka a skript (cca 10 minut)

1. Na [sheets.google.com](https://sheets.google.com) založte novou tabulku, např. **Oči Nebušic – podněty**.
2. V menu **Rozšíření → Apps Script**. Smažte ukázkový kód a vložte celý obsah `apps-script/Code.gs`.
3. Nahoře v sekci `NASTAVENI` doplňte:
   - `DOMENA`: vaše doména,
   - `UPOZORNIT_NA`: váš e-mail, pokud chcete dostávat upozornění na každý nový podnět (u „Nebezpečné“ má předmět výrazné ⚠),
   - `ODPOVEDI_NA`: kam mají chodit odpovědi občanů na potvrzovací e-mail (prázdné = váš Gmail).
4. Uložte (ikona diskety). V rozbalovacím seznamu funkcí vyberte **setup** a klikněte **Spustit**. Google se zeptá na oprávnění (tabulka, Disk, odesílání e-mailů): povolte je. Při hlášce „Google tuto aplikaci neověřil“ klikněte na *Rozšířené → Přejít na projekt*. Jde o váš vlastní skript.
5. **Nasadit → Nové nasazení →** ozubené kolo → **Webová aplikace**.
   - Spustit jako: **Já**
   - Kdo má přístup: **Kdokoli**
6. Zkopírujte adresu webové aplikace (končí `/exec`) a vložte ji do `assets/config.js` jako `endpoint`.

Když později změníte `Code.gs`, použijte **Nasadit → Spravovat nasazení → upravit → Nová verze**. Adresa tak zůstane stejná.

**Co vznikne:** list *Podněty* se sloupci (číslo, datum, kategorie, text, souřadnice, odkaz na mapu, fotky, kontakt, stav, interní poznámka, zobrazit na mapě) a složka *Oči Nebušic – fotky* na Disku. Sloupec *Stav* je jen pro vaši interní evidenci, občanům se nic neposílá.

## Krok 2: Doplnit údaje

V `assets/config.js` vyplňte `email`, `operator` a případně `retention`. Na všech stránkách se doplní samy.

## Krok 3: GitHub Pages (cca 10 minut)

1. Založte si účet na [github.com](https://github.com) a vytvořte **nový veřejný repozitář**, např. `oci-nebusic`.
2. **Add file → Upload files:** přetáhněte celý obsah této složky (ne složku samotnou) a potvrďte **Commit changes**.
3. **Settings → Pages →** Source: *Deploy from a branch*, Branch: **main**, složka **/ (root)** → **Save**.
4. Do minuty poběží web na `https://<uživatel>.github.io/oci-nebusic/`.

## Krok 4: Vlastní doména

1. V **Settings → Pages → Custom domain** zadejte doménu (např. `ocinebusic.cz`) a uložte. GitHub sám vytvoří soubor `CNAME`.
2. U registrátora domény nastavte DNS:
   - pro `ocinebusic.cz` čtyři záznamy **A**: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`,
   - pro `www` záznam **CNAME** na `<uživatel>.github.io`.
3. Po ověření (minuty až hodiny) zaškrtněte **Enforce HTTPS**.

Aktuální adresy ověřte v [návodu GitHubu](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).

## Před spuštěním

- [ ] Odeslat zkušební podnět z mobilu i z počítače (s fotkou i bez ní)
- [ ] Zkontrolovat, že řádek dorazil do tabulky a fotka na Disk
- [ ] Nechat někoho znalého GDPR projít stránku *Zásady ochrany osobních údajů*
- [ ] Zkušební řádky z tabulky smazat
- [ ] Propagace: zpravodaj, leták s QR kódem, sociální sítě

## Správa přes Claude

Připojte v Claude konektor **Google Drive**. Pak stačí napsat třeba:

- „Shrň nové podněty z tabulky Oči Nebušic za poslední týden.“
- „Najdi podobné podněty, které by šlo sloučit.“
- „Připrav e-mail úřadu se všemi podněty v kategorii Zeleň.“

Úpravy webu (texty, vzhled, fáze 2 s mapou teček) můžu dělat přímo v repozitáři na GitHubu.

## Fáze 2 (připraveno)

Sloupec *Zobrazit na mapě* (ano/ne) určuje, které podněty se jednou objeví na veřejné mapě jako tečky. Veřejně půjdou jen souřadnice a kategorie, žádný text ani fotky.
