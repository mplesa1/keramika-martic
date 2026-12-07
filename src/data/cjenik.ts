// Cjenik usluga po Pravilniku o načinu objave cjenika proizvoda (NN 132/2026)
// i Pravilniku o isticanju bazne cijene proizvoda (NN 132/2026).
//
// Kako se mijenja cijena:
// 1. Dodaj NOVI zapis na VRH popisa `cjenici`, s vremenom objave (sati i minute)
//    i brojem pohrane za jedan većim od prethodnog. Stari zapis ne briši.
// 2. Objavi najkasnije do 11:00 na dan izmjene.
// 3. Stari cjenik mora ostati dostupan 15 dana od zamjene. Nakon toga ga
//    smiješ maknuti s popisa.
// Bazna cijena se NE mijenja: to je cijena na 10. 9. 2026., ili na dan kad je
// usluga prvi put ponuđena ako je uvedena kasnije.

export type Stavka = {
  naziv: string;
  jedinica: string;
  cijena: number; // EUR, obrt nije u sustavu PDV-a
  bazna: number; // EUR
  baznaDatum: string; // dan na koji se odnosi bazna cijena
  posebniOblikProdaje?: boolean; // npr. akcija; tada uz cijenu ide i najniža cijena u 30 dana
};

export type Cjenik = {
  objavljeno: string; // GGGG-MM-DD SS:MM, lokalno vrijeme
  brojPohrane: number;
  stavke: Stavka[];
};

// Matični broj obrta. Za trgovca fizičku osobu ime datoteke počinje njime (čl. 6. st. 3.).
export const maticniBroj = '98201778';

export const cjenici: Cjenik[] = [
  {
    objavljeno: '2026-12-07 13:58',
    brojPohrane: 1,
    stavke: [
      { naziv: 'Varenje bazenske folije', jedinica: 'm²', cijena: 30, bazna: 30, baznaDatum: '10. 9. 2026.' },
      { naziv: 'Postavljanje keramike', jedinica: 'm²', cijena: 30, bazna: 30, baznaDatum: '10. 9. 2026.' },
      { naziv: 'Hidroizolacija', jedinica: 'm²', cijena: 20, bazna: 20, baznaDatum: '10. 9. 2026.' },
    ],
  },
];

export const eur = (n: number) => n.toFixed(2).replace('.', ',');

export function imeDatoteke(c: Cjenik) {
  const [d, t] = c.objavljeno.split(' ');
  return `${maticniBroj}_ZA_SVA_PRODAJNA_MJESTA_USLUGE_${c.brojPohrane}_${d.replaceAll('-', '')}_${t.replace(':', '')}.csv`;
}

// Stupci redom kako ih navodi čl. 3. st. 3.: naziv usluge, maloprodajna cijena
// s podatkom o posebnom obliku prodaje, bazna cijena. UTF-8, razdjelnik ";".
export function csv(c: Cjenik) {
  const rows = [
    ['Naziv usluge', 'Maloprodajna cijena (EUR)', 'Posebni oblik prodaje', 'Bazna cijena (EUR)'],
    ...c.stavke.map((s) => [
      `${s.naziv}, po ${s.jedinica}`,
      eur(s.cijena),
      s.posebniOblikProdaje ? 'DA' : 'NE',
      eur(s.bazna),
    ]),
  ];
  return rows.map((r) => r.join(';')).join('\r\n') + '\r\n';
}
