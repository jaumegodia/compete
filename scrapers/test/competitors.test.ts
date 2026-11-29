import { describe, expect, it } from 'vitest';
import { nameFromDomain, rankCompetitors } from '../../web/lib/competitor-ranking.js';

// Respuesta real (recortada) de competitors_domain para comounamarmota.com en España
const sample = [
  ['comounamarmota.com', 627, 627, 7003],
  ['maxcolchon.com', 247, 8302, 390],
  ['pikolin.com', 231, 4556, 529],
  ['okdiario.com', 173, 630676, 501],
  ['flex.es', 202, 3434, 912],
  ['elcorteingles.es', 151, 580629, 5794],
  ['descansin.com', 156, 1352, 298],
  ['elmueble.com', 169, 77576, 475],
  ['ocu.org', 126, 74203, 4485],
  ['amazon.es', 300, 9000, 9000],
  ['comounamarmota.es', 50, 60, 10],
].map(([domain, intersections, totalKeywords, sharedTraffic]) => ({ domain: domain as string, intersections: intersections as number, totalKeywords: totalKeywords as number, sharedTraffic: sharedTraffic as number }));

describe('competidores sugeridos', () => {
  it('se queda con los especializados y descarta medios, generalistas, marketplaces y la propia marca', () => {
    expect(rankCompetitors(sample, 'https://comounamarmota.com/').map((c) => c.domain)).toEqual([
      'maxcolchon.com',
      'pikolin.com',
      'flex.es',
      'descansin.com',
    ]);
  });

  it('respeta el límite y pone nombre a partir del dominio', () => {
    const top = rankCompetitors(sample, 'comounamarmota.com', 2);
    expect(top).toHaveLength(2);
    expect(top[0]).toMatchObject({ domain: 'maxcolchon.com', name: 'Maxcolchon' });
    expect(nameFromDomain('www.emma-colchon.es')).toBe('Emma Colchon');
  });
});
