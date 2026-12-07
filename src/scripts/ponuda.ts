// Obrazac za ponude. Sve se sprema u localStorage ovog preglednika.
import {
  type Obrt, type Ponuda, type Stavka,
  broj as uBroj, danas, datumHr, iznosStavke, imePdfa, novac, ukupno, vrijediDo, zaPolje,
} from './ponuda-model';

type Cfg = {
  obrt: Obrt;
  brze: { opis: string; kolicina: number; jedinica: string; cijena: number }[];
  jedinice: string[];
  napomena: string;
  stareNapomene: string[];
};

const cfg: Cfg = JSON.parse(document.getElementById('cfg')!.textContent!);
const K = { ponude: 'martic-ponude', brojac: 'martic-ponuda-brojac', radna: 'martic-ponuda-radna', napomena: 'martic-ponuda-napomena', kopija: 'martic-ponuda-kopija' };

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const procitaj = <T>(k: string, def: T): T => {
  try { return JSON.parse(localStorage.getItem(k) || '') ?? def; } catch { return def; }
};
const zapisi = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

const spremljene = () => procitaj<Ponuda[]>(K.ponude, []);

function sljedeciBroj() {
  const g = new Date().getFullYear();
  const b = procitaj<{ godina: number; zadnji: number }>(K.brojac, { godina: g, zadnji: 0 });
  return `${b.godina === g ? b.zadnji + 1 : 1}/${g}`;
}

function nova(): Ponuda {
  return {
    id: crypto.randomUUID?.() ?? String(Date.now()),
    broj: sljedeciBroj(),
    datum: danas(),
    vrijediDana: 30,
    kupac: { ime: '', adresa: '', mjesto: '', oib: '', telefon: '', email: '' },
    mjestoRadova: '',
    stavke: [],
    napomena: localStorage.getItem(K.napomena) ?? cfg.napomena,
  };
}

// Stara zadana napomena (nepromijenjena) zamjenjuje se novom
const stara = (t: string | null) => t !== null && cfg.stareNapomene.includes(t.replace(/\r\n/g, '\n'));
if (stara(localStorage.getItem(K.napomena))) localStorage.removeItem(K.napomena);

let p: Ponuda = procitaj<Ponuda | null>(K.radna, null) ?? nova();
if (stara(p.napomena)) p.napomena = cfg.napomena;

// ---------- Prikaz ----------
const polja: [string, () => string, (v: string) => void][] = [
  ['broj', () => p.broj, (v) => (p.broj = v)],
  ['datum', () => p.datum, (v) => (p.datum = v || danas())],
  ['vrijedi', () => String(p.vrijediDana), (v) => (p.vrijediDana = Math.max(0, Math.round(uBroj(v))))],
  ['k-ime', () => p.kupac.ime, (v) => (p.kupac.ime = v)],
  ['k-adresa', () => p.kupac.adresa, (v) => (p.kupac.adresa = v)],
  ['k-mjesto', () => p.kupac.mjesto, (v) => (p.kupac.mjesto = v)],
  ['k-oib', () => p.kupac.oib, (v) => (p.kupac.oib = v)],
  ['k-telefon', () => p.kupac.telefon, (v) => (p.kupac.telefon = v)],
  ['k-email', () => p.kupac.email, (v) => (p.kupac.email = v)],
  ['mjesto-radova', () => p.mjestoRadova, (v) => (p.mjestoRadova = v)],
  ['napomena', () => p.napomena, (v) => (p.napomena = v)],
];

function osvjeziZbroj() {
  $('ukupno').textContent = `${novac(ukupno(p))} €`;
  $('vrijedi-do').textContent = `Vrijedi do ${datumHr(vrijediDo(p))}`;
  document.querySelectorAll<HTMLLIElement>('#stavke > li').forEach((li, i) => {
    li.querySelector('.rb')!.textContent = `${i + 1}.`;
    li.querySelector('.iznos strong')!.textContent = `${novac(iznosStavke(p.stavke[i]))} €`;
  });
}

function crtajStavke() {
  const ol = $('stavke');
  ol.innerHTML = '';
  const tpl = $<HTMLTemplateElement>('tpl-stavka');
  p.stavke.forEach((s, i) => {
    const li = (tpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLLIElement;
    const sel = li.querySelector('select')!;
    const jed = cfg.jedinice.includes(s.jedinica) || !s.jedinica ? cfg.jedinice : [...cfg.jedinice, s.jedinica];
    sel.innerHTML = jed.map((j) => `<option>${j}</option>`).join('');
    (li.querySelector('[data-f=opis]') as HTMLTextAreaElement).value = s.opis;
    (li.querySelector('[data-f=kolicina]') as HTMLInputElement).value = zaPolje(s.kolicina);
    sel.value = s.jedinica || 'm²';
    (li.querySelector('[data-f=cijena]') as HTMLInputElement).value = zaPolje(s.cijena);
    li.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      const f = el.dataset.f as keyof Stavka;
      if (f === 'kolicina' || f === 'cijena') p.stavke[i][f] = uBroj(el.value);
      else if (f) (p.stavke[i][f] as string) = el.value;
      spremiRadnu();
      osvjeziZbroj();
    });
    li.querySelector('[data-del]')!.addEventListener('click', () => {
      if ((s.opis || s.kolicina || s.cijena) && !confirm('Obrisati ovu stavku?')) return;
      p.stavke.splice(i, 1);
      spremiRadnu();
      crtajStavke();
    });
    ol.append(li);
  });
  osvjeziZbroj();
}

function crtaj() {
  for (const [id, get] of polja) $(id).value = get();
  crtajStavke();
}

function spremiRadnu() {
  zapisi(K.radna, p);
}

for (const [id, , set] of polja) {
  $(id).addEventListener('input', (e) => {
    set((e.target as HTMLInputElement).value);
    spremiRadnu();
    osvjeziZbroj();
  });
}

// Brzi gumbi za stavke iz cjenika i prazna stavka
const brze = $('brze');
for (const b of [...cfg.brze, null]) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = b ? `+ ${b.opis}` : '+ Druga stavka';
  if (!b) btn.className = 'prazna';
  btn.addEventListener('click', () => {
    p.stavke.push(b ? { opis: b.opis, kolicina: b.kolicina, jedinica: b.jedinica, cijena: b.cijena } : { opis: '', kolicina: 1, jedinica: 'kom', cijena: 0 });
    spremiRadnu();
    crtajStavke();
    const zadnja = $('stavke').lastElementChild!;
    (zadnja.querySelector(!b ? '[data-f=opis]' : b.cijena ? '[data-f=kolicina]' : '[data-f=cijena]') as HTMLElement).focus();
  });
  brze.append(btn);
}

// ---------- Spremanje ----------
function spremi() {
  p.spremljeno = new Date().toISOString();
  const sve = spremljene().filter((x) => x.id !== p.id);
  zapisi(K.ponude, [structuredClone(p), ...sve]);
  localStorage.setItem(K.napomena, p.napomena);
  // Brojač prati najveći korišteni broj u godini
  const [n, g] = p.broj.split('/').map((x) => parseInt(x, 10));
  const tren = procitaj<{ godina: number; zadnji: number }>(K.brojac, { godina: g || 0, zadnji: 0 });
  if (g && n) {
    if (g > tren.godina) zapisi(K.brojac, { godina: g, zadnji: n });
    else if (g === tren.godina && n > tren.zadnji) zapisi(K.brojac, { godina: g, zadnji: n });
  }
  spremiRadnu();
}

const toast = (t: string) => {
  const el = $('toast');
  el.textContent = t;
  el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 2400);
};

function provjeri(): boolean {
  if (!p.kupac.ime.trim()) {
    toast('Upiši ime kupca');
    $('k-ime').focus();
    return false;
  }
  if (!p.stavke.length) {
    toast('Dodaj barem jednu stavku');
    return false;
  }
  if (p.stavke.some((s) => !s.opis.trim())) {
    toast('Svaka stavka treba opis');
    return false;
  }
  return true;
}

// ---------- PDF ----------
const pdfModul = () => import('./ponuda-pdf');
let gotovPdf: File | null = null;

async function napraviPdf(): Promise<File> {
  const { izradiPdf } = await pdfModul();
  const bytes = await izradiPdf(p, cfg.obrt);
  return new File([bytes], imePdfa(p), { type: 'application/pdf' });
}

function preuzmi(f: File) {
  const url = URL.createObjectURL(f);
  const a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function podijeli(f: File) {
  if (navigator.canShare?.({ files: [f] })) {
    await navigator.share({ files: [f], title: f.name.replace(/\.pdf$/, '') });
    return true;
  }
  return false;
}

async function radi(nacin: 'posalji' | 'preuzmi', btn: HTMLButtonElement) {
  if (!provjeri()) return;
  const tekst = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Izrađujem…';
  try {
    spremi();
    const f = await napraviPdf();
    if (nacin === 'preuzmi') {
      preuzmi(f);
      toast('PDF je spremljen u preuzimanja');
      return;
    }
    try {
      if (!(await podijeli(f))) {
        preuzmi(f);
        toast('Slanje ovdje ne radi, PDF je preuzet');
      }
    } catch (e) {
      // Preglednik traži novi dodir prije slanja: ponudi gumb
      if ((e as DOMException).name === 'NotAllowedError') {
        gotovPdf = f;
        $<HTMLDialogElement>('dlg-spremno').showModal();
      } else if ((e as DOMException).name !== 'AbortError') throw e;
    }
  } catch (e) {
    console.error(e);
    toast('Nešto nije u redu, pokušaj ponovno');
  } finally {
    btn.disabled = false;
    btn.textContent = tekst;
  }
}

$('btn-posalji').addEventListener('click', (e) => radi('posalji', e.currentTarget as HTMLButtonElement));
$('btn-preuzmi').addEventListener('click', (e) => radi('preuzmi', e.currentTarget as HTMLButtonElement));
$('btn-posalji-2').addEventListener('click', async () => {
  const dlg = $<HTMLDialogElement>('dlg-spremno');
  if (!gotovPdf) return dlg.close();
  try {
    if (!(await podijeli(gotovPdf))) preuzmi(gotovPdf);
  } catch (e) {
    if ((e as DOMException).name !== 'AbortError') preuzmi(gotovPdf);
  }
  dlg.close();
});

// ---------- Nova i spremljene ----------
$('btn-nova').addEventListener('click', () => {
  const imaPodataka = p.kupac.ime || p.stavke.length;
  const vecSpremljena = spremljene().some((x) => x.id === p.id);
  if (imaPodataka && !vecSpremljena && !confirm('Trenutna ponuda nije poslana ni spremljena. Započeti novu?')) return;
  p = nova();
  spremiRadnu();
  crtaj();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

function crtajListu() {
  const ul = $('lista');
  const sve = spremljene();
  if (!sve.length) {
    ul.innerHTML = '<li class="prazno">Još nema spremljenih ponuda. Ponuda se sprema kad je pošalješ ili preuzmeš.</li>';
    return;
  }
  ul.innerHTML = '';
  for (const x of sve) {
    const li = document.createElement('li');
    li.innerHTML = `
      <button type="button" class="otvori">
        <span class="naslov"></span>
        <span class="meta"></span>
      </button>
      <div class="akcije">
        <button type="button" data-a="otvori">Otvori</button>
        <button type="button" data-a="kopiraj">Kopiraj kao novu</button>
        <button type="button" data-a="obrisi" class="del">Obriši</button>
      </div>`;
    li.querySelector('.naslov')!.textContent = `${x.broj} · ${x.kupac.ime || 'bez imena'}`;
    li.querySelector('.meta')!.textContent = `${datumHr(x.datum)} · ${novac(ukupno(x))} €`;
    li.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest('button')?.dataset.a ?? 'otvori';
      if (a === 'obrisi') {
        if (!confirm(`Obrisati ponudu ${x.broj}? Ovo se ne može vratiti.`)) return;
        zapisi(K.ponude, spremljene().filter((y) => y.id !== x.id));
        return crtajListu();
      }
      p = structuredClone(x);
      if (a === 'kopiraj') {
        p.id = crypto.randomUUID?.() ?? String(Date.now());
        p.broj = sljedeciBroj();
        p.datum = danas();
        delete p.spremljeno;
      }
      spremiRadnu();
      crtaj();
      $<HTMLDialogElement>('dlg-spremljene').close();
      window.scrollTo({ top: 0 });
      toast(a === 'kopiraj' ? `Nova ponuda ${p.broj}` : `Otvorena ponuda ${p.broj}`);
    });
    ul.append(li);
  }
}

// ---------- Sigurnosna kopija ----------
// Sve ponude u jednoj tekstualnoj datoteci (.txt jer je mobiteli bez problema
// šalju mailom i WhatsAppom). Vraćanje spaja kopiju s ponudama na uređaju.
type Kopija = { vrsta: 'martic-ponude'; verzija: 1; izradjeno: string; ponude: Ponuda[]; brojac: unknown; napomena: string | null };

function crtajInfoKopije() {
  const zadnja = localStorage.getItem(K.kopija);
  $('kopija-info').textContent = zadnja
    ? `Zadnja kopija: ${datumHr(zadnja.slice(0, 10))}`
    : 'Kopija još nije napravljena. Spremi je i pošalji sebi na mail.';
}

$('btn-kopija').addEventListener('click', async () => {
  const sve = spremljene();
  if (!sve.length) return toast('Nema spremljenih ponuda');
  const k: Kopija = {
    vrsta: 'martic-ponude', verzija: 1, izradjeno: new Date().toISOString(),
    ponude: sve, brojac: procitaj(K.brojac, null), napomena: localStorage.getItem(K.napomena),
  };
  const f = new File([JSON.stringify(k)], `Ponude kopija ${danas()}.txt`, { type: 'text/plain' });
  localStorage.setItem(K.kopija, danas());
  crtajInfoKopije();
  try {
    if (!(await podijeli(f))) preuzmi(f);
  } catch (e) {
    if ((e as DOMException).name !== 'AbortError') preuzmi(f);
  }
});

$('btn-vrati').addEventListener('click', () => $('file-kopija').click());
$('file-kopija').addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  let k: Kopija;
  try {
    k = JSON.parse(await file.text());
    if (k.vrsta !== 'martic-ponude' || !Array.isArray(k.ponude)) throw new Error('kriva datoteka');
  } catch {
    return toast('To nije kopija ponuda');
  }
  const tu = spremljene();
  const poId = new Map(tu.map((x) => [x.id, x]));
  let novih = 0;
  for (const x of k.ponude) {
    const postoji = poId.get(x.id);
    if (!postoji) novih++;
    if (!postoji || (x.spremljeno ?? '') > (postoji.spremljeno ?? '')) poId.set(x.id, x);
  }
  if (!confirm(`U kopiji je ${k.ponude.length} ponuda, od toga ${novih} novih. Vratiti ih?`)) return;
  const spojeno = [...poId.values()].sort((a, b) => (b.spremljeno ?? '').localeCompare(a.spremljeno ?? ''));
  zapisi(K.ponude, spojeno);
  // Brojač: najveći broj u tekućoj godini iz svih ponuda
  const g = new Date().getFullYear();
  const zadnji = Math.max(0, ...spojeno.map((x) => x.broj.split('/')).filter(([, gg]) => +gg === g).map(([n]) => parseInt(n, 10) || 0));
  const tren = procitaj<{ godina: number; zadnji: number }>(K.brojac, { godina: g, zadnji: 0 });
  zapisi(K.brojac, { godina: g, zadnji: Math.max(zadnji, tren.godina === g ? tren.zadnji : 0) });
  if (k.napomena && !localStorage.getItem(K.napomena)) localStorage.setItem(K.napomena, k.napomena);
  crtajListu();
  toast(`Vraćeno, ${spojeno.length} ponuda na popisu`);
});

$('btn-spremljene').addEventListener('click', () => {
  crtajListu();
  crtajInfoKopije();
  $<HTMLDialogElement>('dlg-spremljene').showModal();
});
document.querySelectorAll<HTMLElement>('[data-close]').forEach((b) =>
  b.addEventListener('click', () => (b.closest('dialog') as HTMLDialogElement).close()),
);

crtaj();
// Zamoli preglednik da ponude ne briše sam kad mobitelu ponestane mjesta
navigator.storage?.persist?.().catch(() => {});

// Rad bez interneta: service worker sprema stranicu i sve što je učitala.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/ponuda/sw.js', { scope: '/ponuda/' }).catch(() => {});
  setTimeout(async () => {
    const reg = await navigator.serviceWorker.ready;
    const spremi = performance.getEntriesByType('resource').map((r) => r.name);
    reg.active?.postMessage({ spremi });
  }, 4000);
}
// Unaprijed učitaj PDF modul i fontove da slanje bude brže
setTimeout(() => {
  pdfModul();
  for (const f of ['Figtree-Regular.ttf', 'Figtree-Bold.ttf', 'Barlow-Bold.ttf', 'logo.png']) fetch(`/ponuda/${f}`);
}, 1500);
