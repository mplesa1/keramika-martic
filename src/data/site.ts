// Podaci o obrtu. Mijenjaju se samo ovdje, a koriste se u zaglavlju, podnožju,
// kontaktu, pravilima privatnosti i strukturiranim podacima za tražilice.
export const site = {
  url: 'https://keramikamartic.hr',
  brand: 'Martić bazeni',
  legalName: 'Keramika Martić, keramičarski obrt, vl. Anto Martić',
  tagline: 'Izgradnja bazena, bazenske folije, oprema i hidroizolacija.',
  phone: '098 175 5428',
  phoneHref: 'tel:+385981755428',
  whatsapp: 'https://wa.me/385981755428',
  email: 'keramikamartic@gmail.com',
  street: 'Selnica Šćitarjevska 103h',
  town: 'Selnica Šćitarjevska',
  oib: '87976042023',
  area: 'Cijela Hrvatska',
};

export const services = [
  { slug: 'izgradnja-bazena', label: 'Izgradnja bazena' },
  { slug: 'bazenske-folije', label: 'Bazenske folije' },
  { slug: 'strojarnica-i-oprema', label: 'Strojarnica i oprema' },
  { slug: 'rasvjeta-i-dodaci', label: 'Rasvjeta i dodaci' },
  { slug: 'hidroizolacija', label: 'Hidroizolacija' },
];

export const orgLd = {
  '@context': 'https://schema.org',
  '@type': 'HomeAndConstructionBusiness',
  '@id': `${site.url}/#obrt`,
  name: site.brand,
  alternateName: 'Keramika Martić',
  legalName: site.legalName,
  description: 'Izgradnja bazena ključ u ruke, bazenske folije, ugradnja bazenske opreme i hidroizolacija.',
  url: `${site.url}/`,
  logo: `${site.url}/favicon-512.png`,
  image: `${site.url}/og.jpg`,
  telephone: '+385981755428',
  email: site.email,
  taxID: site.oib,
  address: {
    '@type': 'PostalAddress',
    streetAddress: site.street,
    addressLocality: site.town,
    addressCountry: 'HR',
  },
  areaServed: { '@type': 'Country', name: 'Hrvatska' },
};

export type FaqItem = { q: string; a: string };

const strip = (s: string) => s.replace(/<[^>]+>/g, '').trim();

export const faqLd = (items: FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((i) => ({
    '@type': 'Question',
    name: strip(i.q),
    acceptedAnswer: { '@type': 'Answer', text: strip(i.a) },
  })),
});

export const breadcrumbLd = (name: string, path: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Početna', item: `${site.url}/` },
    { '@type': 'ListItem', position: 2, name, item: `${site.url}${path}` },
  ],
});
