// Izrada PDF ponude u pregledniku. Učitava se tek kad se ponuda šalje.
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type { Obrt, Ponuda } from './ponuda-model';
import { iznosStavke, novac, kolicina, ukupno, vrijediDo, datumHr } from './ponuda-model';

const NAVY = rgb(0x19 / 255, 0x59 / 255, 0xa6 / 255);
const INK = rgb(0x1b / 255, 0x28 / 255, 0x36 / 255);
const MUTED = rgb(0x5d / 255, 0x6b / 255, 0x7a / 255);
const MIST = rgb(0xee / 255, 0xf5 / 255, 0xfb / 255);
const LINE = rgb(0xd5 / 255, 0xe3 / 255, 0xf0 / 255);

const W = 595.28;
const H = 841.89;
const M = 48; // margina

const bajtovi = (url: string) => fetch(url).then((r) => r.arrayBuffer());

// Lomi tekst u retke koji stanu u zadanu širinu; poštuje ručne prijelome.
function lomi(tekst: string, font: PDFFont, size: number, sirina: number): string[] {
  const out: string[] = [];
  for (const odlomak of (tekst || '').split(/\r?\n/)) {
    let red = '';
    for (const rijec of odlomak.split(/\s+/).filter(Boolean)) {
      const probni = red ? `${red} ${rijec}` : rijec;
      if (font.widthOfTextAtSize(probni, size) <= sirina) red = probni;
      else {
        if (red) out.push(red);
        red = rijec;
      }
    }
    out.push(red);
  }
  return out;
}

export async function izradiPdf(p: Ponuda, obrt: Obrt): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Ponuda br. ${p.broj}`);
  doc.setAuthor(obrt.naziv);
  doc.setCreator('keramikamartic.hr');

  const [reg, bold, naslov, logoPng] = await Promise.all([
    bajtovi('/ponuda/Figtree-Regular.ttf'),
    bajtovi('/ponuda/Figtree-Bold.ttf'),
    bajtovi('/ponuda/Barlow-Bold.ttf'),
    bajtovi('/ponuda/logo.png'),
  ]);
  const fR = await doc.embedFont(reg, { subset: true });
  const fB = await doc.embedFont(bold, { subset: true });
  const fN = await doc.embedFont(naslov, { subset: true });
  const logo = await doc.embedPng(logoPng);

  const stranice: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;

  const tekst = (t: string, x: number, yy: number, o: { f?: PDFFont; s?: number; c?: ReturnType<typeof rgb>; desno?: boolean } = {}) => {
    const f = o.f ?? fR;
    const s = o.s ?? 9.5;
    const xx = o.desno ? x - f.widthOfTextAtSize(t, s) : x;
    page.drawText(t, { x: xx, y: yy, size: s, font: f, color: o.c ?? INK });
  };

  // Stupci tablice: r. br., opis, količina, j. mj., cijena, iznos
  const kol = { rb: M, opis: M + 34, kolD: 360, jm: 368, cijenaD: 470, iznosD: W - M };
  const sirinaOpisa = kol.kolD - 46 - kol.opis;

  const zaglavljeTablice = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 20, color: MIST });
    const s = 8.5;
    tekst('R. br.', kol.rb + 2, y, { f: fB, s, c: NAVY });
    tekst('Opis', kol.opis, y, { f: fB, s, c: NAVY });
    tekst('Količina', kol.kolD, y, { f: fB, s, c: NAVY, desno: true });
    tekst('J. mj.', kol.jm, y, { f: fB, s, c: NAVY });
    tekst('Cijena (€)', kol.cijenaD, y, { f: fB, s, c: NAVY, desno: true });
    tekst('Iznos (€)', kol.iznosD, y, { f: fB, s, c: NAVY, desno: true });
    y -= 22;
  };

  const novaStranica = (prva: boolean) => {
    page = doc.addPage([W, H]);
    stranice.push(page);
    y = H - M;
    if (prva) return;
    tekst(`Ponuda br. ${p.broj} (nastavak)`, M, y, { f: fB, s: 9, c: MUTED });
    y -= 24;
  };

  const trebaMjesta = (h: number, uTablici = false) => {
    if (y - h < M + 40) {
      novaStranica(false);
      if (uTablici) zaglavljeTablice();
    }
  };

  // ---- Zaglavlje ----
  novaStranica(true);
  const logoW = 180;
  const logoH = (logo.height / logo.width) * logoW;
  page.drawImage(logo, { x: M, y: y - logoH, width: logoW, height: logoH });

  const desno = W - M;
  let yy = y - 6;
  const podaciObrta = [obrt.naziv, obrt.adresa, `OIB: ${obrt.oib}`, `Tel: ${obrt.telefon}`, obrt.email, obrt.web];
  podaciObrta.forEach((t, i) => {
    for (const red of lomi(t, i === 0 ? fB : fR, 8.5, 230)) {
      tekst(red, desno, yy, { f: i === 0 ? fB : fR, s: 8.5, c: i === 0 ? INK : MUTED, desno: true });
      yy -= 11.5;
    }
  });
  y = Math.min(y - logoH, yy) - 26;

  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: LINE });
  y -= 36;

  // ---- Naslov i podaci ponude ----
  tekst(`PONUDA br. ${p.broj}`, M, y, { f: fN, s: 24, c: NAVY });
  y -= 24;
  const lijevo: [string, string][] = [
    ['Datum ponude:', datumHr(p.datum)],
    ['Ponuda vrijedi do:', datumHr(vrijediDo(p))],
  ];
  if (p.mjestoRadova.trim()) lijevo.push(['Mjesto izvođenja radova:', p.mjestoRadova.trim()]);
  let yL = y;
  for (const [k, v] of lijevo) {
    tekst(k, M, yL, { s: 9, c: MUTED });
    tekst(v, M + 118, yL, { f: fB, s: 9 });
    yL -= 14;
  }

  // Kupac desno
  const kx = 330;
  let yK = y;
  tekst('KUPAC', kx, yK, { f: fB, s: 8, c: NAVY });
  yK -= 14;
  const k = p.kupac;
  const kupacRedovi = [k.ime, k.adresa, k.mjesto, k.oib ? `OIB: ${k.oib}` : '', k.telefon ? `Tel: ${k.telefon}` : '', k.email]
    .map((s) => s.trim())
    .filter(Boolean);
  kupacRedovi.forEach((t, i) => {
    for (const red of lomi(t, i === 0 ? fB : fR, 9.5, W - M - kx)) {
      tekst(red, kx, yK, { f: i === 0 ? fB : fR, s: 9.5 });
      yK -= 13;
    }
  });
  y = Math.min(yL, yK) - 22;

  // ---- Stavke ----
  zaglavljeTablice();
  const s = 9.5;
  const vis = 12.5;
  p.stavke.forEach((st, i) => {
    const redovi = lomi(st.opis || '', fR, s, sirinaOpisa);
    const h = redovi.length * vis + 10;
    trebaMjesta(h, true);
    tekst(`${i + 1}.`, kol.rb + 2, y, { s });
    redovi.forEach((r, j) => tekst(r, kol.opis, y - j * vis, { s }));
    tekst(kolicina(st.kolicina), kol.kolD, y, { s, desno: true });
    tekst(st.jedinica, kol.jm, y, { s });
    tekst(novac(st.cijena), kol.cijenaD, y, { s, desno: true });
    tekst(novac(iznosStavke(st)), kol.iznosD, y, { f: fB, s, desno: true });
    y -= h;
    page.drawLine({ start: { x: M, y: y + 12 }, end: { x: W - M, y: y + 12 }, thickness: 0.6, color: LINE });
  });

  // ---- Ukupno ----
  trebaMjesta(60);
  y -= 6;
  page.drawRectangle({ x: 300, y: y - 10, width: W - M - 300, height: 30, color: NAVY });
  tekst('UKUPNO', 312, y, { f: fN, s: 14, c: rgb(1, 1, 1) });
  tekst(`${novac(ukupno(p))} €`, W - M - 12, y, { f: fN, s: 15, c: rgb(1, 1, 1), desno: true });
  y -= 34;
  for (const red of lomi('Obrt nije u sustavu PDV-a. PDV nije obračunat temeljem čl. 90. st. 1. Zakona o porezu na dodanu vrijednost.', fR, 8.5, W - 2 * M)) {
    tekst(red, desno, y, { s: 8.5, c: MUTED, desno: true });
    y -= 11;
  }
  y -= 14;

  // ---- Napomena ----
  if (p.napomena.trim()) {
    const redovi = lomi(p.napomena.trim(), fR, 9.5, W - 2 * M);
    trebaMjesta(30 + redovi.length * 13);
    tekst('NAPOMENA', M, y, { f: fB, s: 8, c: NAVY });
    y -= 15;
    for (const r of redovi) {
      trebaMjesta(14);
      tekst(r, M, y, { s: 9.5 });
      y -= 13;
    }
    y -= 14;
  }

  // ---- Potpis i fiskalna napomena ----
  trebaMjesta(80);
  y -= 16;
  page.drawLine({ start: { x: W - M - 170, y }, end: { x: W - M, y }, thickness: 0.8, color: INK });
  tekst(obrt.potpis, W - M - 85 - fR.widthOfTextAtSize(obrt.potpis, 9) / 2, y - 13, { s: 9, c: MUTED });
  tekst('OVO NIJE FISKALIZIRANI RAČUN', M, y - 13, { f: fB, s: 10 });

  // ---- Podnožje na svakoj stranici ----
  stranice.forEach((pg, i) => {
    page = pg;
    pg.drawLine({ start: { x: M, y: M - 6 }, end: { x: W - M, y: M - 6 }, thickness: 0.6, color: LINE });
    tekst(`${obrt.naziv}, OIB ${obrt.oib}`, M, M - 20, { s: 7.5, c: MUTED });
    tekst(`Stranica ${i + 1} od ${stranice.length}`, W - M, M - 20, { s: 7.5, c: MUTED, desno: true });
  });

  return doc.save();
}
