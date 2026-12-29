# WaxNow

Smørelogg for skirenn. Gratis, uten annonser, med brukernavn og passord.

Appen er vanlige nettfiler uten byggesteg. Den ligger på GitHub Pages og bruker en database hos Supabase.

## Sett opp appen

Regn med omtrent en time første gang.

### 1. Lag databasen

1. Lag konto på [supabase.com](https://supabase.com) og velg **New project**. Velg en region i EU. Ta vare på databasepassordet.
2. Åpne **SQL Editor**, lim inn hele `schema.sql` og trykk **Run**. Advarer Supabase om at skriptet kan slette noe, er det fordi det erstatter egne regler. Det er trygt å fortsette.
3. Gå til **Authentication → Sign In / Providers → Email**:
   - Slå **av** «Confirm email». Uten dette kan ingen logge inn.
   - Sett minste passordlengde til 8.
4. Gå til **Settings → API Keys** og kopier nøkkelen som starter med `sb_publishable_`. Prosjektadressen ser slik ut: `https://abcdefgh.supabase.co`.

### 2. Fyll inn to filer

`config.js`:

| Felt | Verdi |
| --- | --- |
| `SUPABASE_URL` | Prosjektadressen |
| `SUPABASE_KEY` | Nøkkelen som starter med `sb_publishable_` |
| `LOGIN_DOMAIN` | `DITT-GITHUB-BRUKERNAVN.github.io` |

`personvern.html`: bytt ut `[FYLL INN NAVN OG E-POST]`.

**Viktig om nøkkelen:** `sb_publishable_` er laget for å ligge åpent. En nøkkel som heter `secret` eller `service_role`, må aldri inn i disse filene.

**Viktig om LOGIN_DOMAIN:** Supabase krever en e-postadresse, så appen lager en intern adresse av brukernavnet. Den vises aldri, og det sendes ingen e-post. Domenet må være ditt eget. Endrer du det senere, kommer ingen inn på kontoen sin.

### 3. Legg appen på GitHub

1. Lag et nytt repository, for eksempel `waxnow`. Det må være **Public** med gratis GitHub-konto.
2. Velg **Add file → Upload files** og dra inn alle filene. De skal ligge øverst, ikke i en mappe.
3. Gå til **Settings → Pages**. Velg **Deploy from a branch**, `main` og `/ (root)`.
4. Etter noen minutter ligger appen på `https://DITT-BRUKERNAVN.github.io/waxnow/`.

### 4. Gjør deg selv til eier

Lag bruker i appen. Kjør så dette i SQL Editor, med ditt eget brukernavn:

```sql
insert into private.admins select id from public.profiles where username = 'dittbrukernavn';
```

Last inn appen på nytt. Under kontoen din ligger nå **Administrer WaxNow**.

### 5. Prøv før du deler

- [ ] Lag en bruker til i et privat vindu og se at den ikke finner den private loggen din.
- [ ] Lag en testbutikk, løs inn koden med den andre brukeren og publiser et tips.
- [ ] Prøv «Glemt passord» med gjenopprettingskoden.
- [ ] Prøv «Hent vær automatisk».

## Daglig bruk

- **Ny butikk:** Administrer → skriv navn og nettside → send koden til butikken. Sjekk at du snakker med rett person. Etterpå publiserer de selv, og de kan lage koder til kolleger.
- **Rapporter:** Løpertips og delte renn skjules etter tre rapporter fra kontoer som er eldre enn ett døgn. Butikktips skjules ikke automatisk, så konkurrenter ikke kan fjerne hverandre. Du ser alt under Administrer.
- **Flytte loggen fra Claude:** Last ned CSV i den gamle appen og hent den inn under kontoen din.
- **På hjemskjermen:** iPhone: Del → Legg til på Hjem-skjerm. Android: meny → Legg til på startskjermen.

## Greit å vite

- **Gratisplanen til Supabase** har ingen automatisk sikkerhetskopi, og prosjektet settes på pause etter en uke uten bruk. Start det igjen fra dashbordet, eller oppgrader når andre er avhengige av appen.
- **Værdata** er fra Open-Meteo og er gratis så lenge appen ikke har annonser eller tar betalt.
- **Glemt passord** kan bare løses med gjenopprettingskoden. Det finnes ingen e-post å sende til.
- **Oppdatere databasen:** Du kan kjøre `schema.sql` på nytt uten å miste data.

## Filer

| Fil | Innhold |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Appen |
| `config.js` | Dine innstillinger |
| `schema.sql` | Tabeller, tilgangsregler og funksjoner |
| `personvern.html` | Personvernerklæring |
| `sw.js`, `manifest.webmanifest`, `ikon-*.png` | Hjemskjerm og bruk uten dekning |

Renn og datoer ligger øverst i `app.js`, i listen `RACES`. Slipene ligger i `SLIP`.
