import { describe, it, expect } from 'vitest'
import { PG017_CATALOG, type CatalogCategory } from '../../../server/utils/pg017/catalog'

/** SPEC-PG017 FROZEN v1.1.0 — RF-01/RF-02/RF-10/RF-11/RF-12 (contrato do catálogo §3). */

describe('catálogo PG-017 (RF-01: catálogo fechado, 10 categorias)', () => {
  it('tem exatamente as 10 categorias da SPEC §3', () => {
    expect(PG017_CATALOG.map((c) => c.id)).toEqual([
      'repository-health',
      'engineering-quality',
      'security-compliance',
      'milestones',
      'releases',
      'technical-debt',
      'agentic-engineering',
      'community-contributions',
      'global-readiness',
      'operational-health',
    ])
  })

  it('RF-02: 100% dos indicadores têm os 5 campos obrigatórios preenchidos', () => {
    for (const cat of PG017_CATALOG) {
      expect(cat.indicadores.length, `${cat.id} sem indicadores`).toBeGreaterThan(0)
      for (const ind of cat.indicadores) {
        expect(ind.nome?.trim(), `${cat.id}/${ind.id} nome`).toBeTruthy()
        expect(ind.fonte?.trim(), `${cat.id}/${ind.id} fonte`).toBeTruthy()
        expect(ind.freshness?.trim(), `${cat.id}/${ind.id} freshness`).toBeTruthy()
        expect(ind.limiteCobertura?.trim(), `${cat.id}/${ind.id} limite`).toBeTruthy()
        expect(ind.dedup?.trim(), `${cat.id}/${ind.id} dedup`).toBeTruthy()
      }
    }
  })

  it('RF-02/TTLs do freeze (D3): 24h documental GitHub; ao vivo operational; por evento vault', () => {
    const byId = new Map<string, CatalogCategory>(PG017_CATALOG.map((c) => [c.id, c]))
    expect(byId.get('repository-health')!.ttlMs).toBe(24 * 60 * 60 * 1000)
    expect(byId.get('engineering-quality')!.ttlMs).toBe(24 * 60 * 60 * 1000)
    expect(byId.get('releases')!.ttlMs).toBe(24 * 60 * 60 * 1000)
    expect(byId.get('community-contributions')!.ttlMs).toBe(24 * 60 * 60 * 1000)
    expect(byId.get('operational-health')!.ttlMs).toBeLessThanOrEqual(5 * 60 * 1000)
    expect(byId.get('agentic-engineering')!.ttlMs).toBeLessThanOrEqual(5 * 60 * 1000)
    // por evento: sem TTL de cache (freshness documental)
    expect(byId.get('milestones')!.ttlMs).toBeNull()
    expect(byId.get('technical-debt')!.ttlMs).toBeNull()
  })

  it('RF-10/RF-11/RF-12: zero PII, zero dados W14, zero itens proibidos (§6.3)', () => {
    const all = PG017_CATALOG.flatMap((c) => c.indicadores.map((i) => `${c.id}/${i.id}/${i.nome}`))
    const forbidden = [
      'install_id',
      'ip',
      'heartbeat',
      'geo-visit',
      'geoStats',
      'glitchtip',
      'crash-free',
      'score-agregado',
      'ranking-individual',
      'dora',
      'lead-time',
      'adocao-global',
      'adoption',
      'menores',
      'denuncia',
      'ugc',
    ]
    for (const item of all) {
      const lower = item.toLowerCase()
      for (const f of forbidden)
        expect(lower.includes(f), `${item} contém proibido "${f}"`).toBe(false)
    }
  })

  it('RF-03: fontes vivas (com coletor) são apenas github/context-mcp — baseline §2', () => {
    const comColetor = PG017_CATALOG.flatMap((c) => c.indicadores).filter((i) => i.coletor)
    expect(comColetor.length).toBeGreaterThan(0)
    for (const ind of comColetor) {
      expect(['github', 'context-mcp']).toContain(ind.fonteKind)
    }
    const semColetor = PG017_CATALOG.flatMap((c) => c.indicadores).filter((i) => !i.coletor)
    for (const ind of semColetor) {
      expect(ind.estadoFixo).toBe('pendente')
    }
  })

  it('RF-01: painel×catálogo §3 diff = vazio — inclui as 2 linhas PLANNED (§3.8/§3.9)', () => {
    // review t_d0ae7266: painel omitia as linhas PLANNED "Feedback de igrejas"
    // (§3.8) e "Catálogo por território; hardware validado" (§3.9)
    const community = PG017_CATALOG.find((c) => c.id === 'community-contributions')!
    const readiness = PG017_CATALOG.find((c) => c.id === 'global-readiness')!
    expect(community.indicadores.map((i) => i.nome).join(' | ')).toContain('Feedback de igrejas')
    expect(readiness.indicadores.map((i) => i.nome).join(' | ')).toContain(
      'Catálogo por território; hardware validado',
    )
    for (const ind of [community.indicadores.at(-1)!, readiness.indicadores.at(-1)!]) {
      // RF-02: 5 campos preenchidos também nas linhas PLANNED
      expect(ind.fonte?.trim()).toBeTruthy()
      expect(ind.freshness?.trim()).toBeTruthy()
      expect(ind.limiteCobertura?.trim()).toBeTruthy()
      expect(ind.dedup?.trim()).toBeTruthy()
      expect(ind.motivoPendente).toContain('PLANNED')
    }
  })

  it('EM-3: indicadores com estado pendente fixo carregam motivo explícito (nunca zero/default)', () => {
    for (const cat of PG017_CATALOG) {
      for (const ind of cat.indicadores) {
        if (ind.estadoFixo === 'pendente') {
          expect(ind.motivoPendente?.trim(), `${cat.id}/${ind.id} sem motivo`).toBeTruthy()
        }
        expect(ind.estadoFixo ?? 'ok').toBeOneOf(['ok', 'pendente'])
      }
    }
  })
})
