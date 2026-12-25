/**
 * Espera o Firebase resolver a sessão (loading=false). Máx. 3 s (30 × 100 ms).
 * Compartilhado por `auth` e `community-role`. Retorna false se estourou o tempo
 * (chamador deve negar — fail-closed).
 */
export async function waitAuthReady(loading: { value: boolean }): Promise<boolean> {
  let attempts = 0
  while (loading.value && attempts < 30) {
    await new Promise((r) => setTimeout(r, 100))
    attempts++
  }
  return !loading.value
}
