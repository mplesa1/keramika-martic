// Datoteke cjenika u CSV obliku: važeći cjenik i arhivski koji su još na popisu.
import type { APIRoute } from 'astro';
import { cjenici, csv, imeDatoteke, type Cjenik } from '../../data/cjenik';

export function getStaticPaths() {
  return cjenici.map((c) => ({ params: { file: imeDatoteke(c) }, props: { c } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(csv(props.c as Cjenik), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
