# Martić bazeni

Web stranica za Martić, ugradnja bazenske opreme (keramikamartic.hr). Statička stranica u Astru, objavljuje se na GitHub Pages.

## Pokretanje

Treba Node 24 (`.nvmrc`).

```bash
nvm use
npm install
npm run dev      # razvoj na http://localhost:4321
npm run build    # gotova stranica u dist/
npm run preview  # pregled izgrađene stranice
```

## Gdje se što mijenja

| Što | Gdje |
|---|---|
| Telefon, e-mail, adresa, OIB | `src/data/site.ts` |
| Tekstovi stranica usluga i njihova česta pitanja | `src/data/services.json` |
| O nama, pravila privatnosti | `src/data/pages.json` |
| Česta pitanja na glavnoj stranici | `src/data/home-faq.json` |
| Fotografije u galeriji Radovi | `src/data/gallery.json` i `public/radovi/` |
| Glavna stranica | `src/pages/index.astro` |
| Izgled | `src/styles/global.css` |
| Cjenik (cijene, bazne cijene, CSV datoteka) | `src/data/cjenik.ts`, upute su na vrhu datoteke |
| Opis za AI tražilice | `public/llms.txt` |

Tekstovi u JSON datotekama su HTML, pa poveznice pišu kao `<a href="/bazenske-folije/">`.

Nova usluga: dodaj zapis u `services.json` i u popis `services` u `site.ts`. Stranica, izbornik, podnožje i sitemap slože se sami.

## Fotografije

Fotografije idu u `public/img/` ili `public/radovi/` kao `.webp`, najviše oko 1300 px širine. Pri izgradnji `src/integrations/responsive-images.mjs` napravi manje inačice (480 i 800 px) i dopiše `srcset`, pa mobitel skida manje datoteke. Ručno ništa ne treba.

Iz JPG-a u WebP: `cwebp -q 78 -resize 1300 0 slika.jpg -o public/img/ime-slike.webp`

## Ponude

Alat za ponude je na `/ponuda/` (nije u izborniku, sitemapu ni tražilicama). Martić ga otvori na mobitelu i doda na početni zaslon. Ponuda se sprema samo u pregledniku tog uređaja, a PDF se izrađuje u pregledniku (pdf-lib) i šalje preko izbornika za dijeljenje.

- Podaci obrta i potpis: `src/pages/ponuda/index.astro` (`cfg`), brzi gumbi se pune iz važećeg cjenika.
- Izgled PDF-a: `src/scripts/ponuda-pdf.ts`. Fontovi u `public/ponuda/` su Figtree i Barlow Condensed (OFL) spojeni iz latin i latin-ext podskupa, zbog hrvatskih slova.
- Na svakoj ponudi piše „OVO NIJE FISKALIZIRANI RAČUN” i napomena o PDV-u (čl. 90. st. 1.).
- Rad bez interneta: `public/ponuda/sw.js`. Stranica ide s mreže (4 s), inače iz spremnika. Kad mijenjaš fontove, logo ili manifest, povećaj `CACHE` (npr. `ponude-v2`).
- Sigurnosna kopija (u „Spremljene”): sve ponude u jednoj `.txt` datoteci s JSON-om; vraćanje spaja kopiju s ponudama na uređaju.

## Objava

Svaki push na `master` pokreće `.github/workflows/deploy.yml`, koji izgradi stranicu i objavi je na GitHub Pages. Domena se postavlja datotekom `public/CNAME`.

Jednom treba u repozitoriju uključiti Settings > Pages > Source: GitHub Actions.

## Dizajn

Izvorni dizajn i radni tekstovi su u `../design/`, a plan u `../docs/superpowers/specs/`.
