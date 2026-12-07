// Podaci jedne ponude i pomoćne funkcije koje dijele obrazac i PDF.

export type Stavka = { opis: string; kolicina: number; jedinica: string; cijena: number };

export type Ponuda = {
  id: string;
  broj: string;
  datum: string; // GGGG-MM-DD
  vrijediDana: number;
  kupac: { ime: string; adresa: string; mjesto: string; oib: string; telefon: string; email: string };
  mjestoRadova: string;
  stavke: Stavka[];
  napomena: string;
  spremljeno?: string;
};

export type Obrt = {
  naziv: string;
  adresa: string;
  oib: string;
  telefon: string;
  email: string;
  web: string;
  potpis: string;
};

const fmt = new Intl.NumberFormat('hr-HR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const novac = (n: number) => fmt.format(Number.isFinite(n) ? n : 0);
const fmtKol = new Intl.NumberFormat('hr-HR', { maximumFractionDigits: 3 });
export const kolicina = (n: number) => fmtKol.format(Number.isFinite(n) ? n : 0);

const zaokruzi = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const iznosStavke = (s: Stavka) => zaokruzi((s.kolicina || 0) * (s.cijena || 0));
export const ukupno = (p: Ponuda) => zaokruzi(p.stavke.reduce((z, s) => z + iznosStavke(s), 0));

// "12,5" ili "12.5" ili "1.250,00" -> broj
export function broj(v: string): number {
  let t = (v || '').trim().replace(/\s/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

// Prikaz broja u polju za unos: bez nepotrebnih decimala, sa zarezom.
export const zaPolje = (n: number) => (n ? String(n).replace('.', ',') : '');

export const danas = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function vrijediDo(p: Ponuda) {
  const [g, m, d] = p.datum.split('-').map(Number);
  const dt = new Date(g, m - 1, d + (p.vrijediDana || 0));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function datumHr(iso: string) {
  const [g, m, d] = iso.split('-');
  return `${+d}. ${+m}. ${g}.`;
}

export const imePdfa = (p: Ponuda) =>
  `Ponuda ${p.broj.replace(/[\\/]/g, '-')}${p.kupac.ime.trim() ? ' ' + p.kupac.ime.trim() : ''}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, '');
