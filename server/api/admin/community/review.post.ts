/**
 * POST /api/admin/community/review
 * Aprova ou rejeita um cadastro pendente e envia email de resposta padrão.
 *
 * Body: { tab: 'testadores'|'desenvolvedores'|'relatos', row: number,
 *         acao: 'aprovar'|'rejeitar'|'resolver' }
 *
 * - testadores: aprovar → ativo=TRUE, status=aprovado | rejeitar → status=rejeitado
 * - desenvolvedores: aprovar → status=aprovado | rejeitar → status=rejeitado
 * - relatos: resolver → status=resolvido (email de confirmação é enviado no recebimento,
 *   não aqui — mas rejeitar um relato falso também marca como rejeitado)
 * Exige Firebase ID token (padrão admin).
 */
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore'
import { getFirebaseAdmin } from '../../../utils/firebase-admin'

let cachedToken: { token: string; exp: number } | null = null

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.token
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN
  if (!clientId || !clientSecret || !refreshToken) {
    throw createError({ statusCode: 500, statusMessage: 'Google OAuth não configurado' })
  }
  const res = await $fetch<{ access_token: string; expires_in: number }>(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }).toString(),
    },
  )
  cachedToken = { token: res.access_token, exp: Date.now() + res.expires_in * 1000 }
  return res.access_token
}

// Coluna da célula de status por aba (1-based)
const STATUS_COL: Record<string, number> = {
  testadores: 12, // L — status
  desenvolvedores: 11, // K — status
  relatos: 9, // I — status
}

const COL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export default defineEventHandler(async (event) => {
  await requireAuth(event)

  const sheetId = process.env.TESTERS_SHEET_ID
  if (!sheetId)
    throw createError({ statusCode: 500, statusMessage: 'TESTERS_SHEET_ID não configurado' })

  const body = await readBody<{ tab?: string; row?: number; acao?: string; note?: string }>(event)
  const { tab, row, acao, note } = body ?? {}

  if (!tab || !(tab in STATUS_COL)) {
    throw createError({ statusCode: 400, statusMessage: 'tab inválida' })
  }
  if (!row || row < 2) {
    throw createError({ statusCode: 400, statusMessage: 'row inválida (>=2, linha 1 é header)' })
  }
  const acoesValidas =
    tab === 'relatos' ? ['resolver', 'rejeitar'] : ['aprovar', 'rejeitar', 'revisar']
  if (!acao || !acoesValidas.includes(acao)) {
    throw createError({ statusCode: 400, statusMessage: `ação inválida para ${tab}` })
  }
  // SPEC piano-site-area-membro v1.0.0 (A5/F6): revisar exige observação para o membro
  const revisarNote = acao === 'revisar' ? (note ?? '').trim() : ''
  if (acao === 'revisar' && (!revisarNote || revisarNote.length > 500)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'revisar exige observação (1-500 caracteres)',
    })
  }

  const token = await getAccessToken()

  // 1) Lê a linha pra pegar nome/email (pro email)
  const colLetter = COL_LETTERS[STATUS_COL[tab]! - 1]
  const linha = await $fetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${tab}!A${row}:${COL_LETTERS[STATUS_COL[tab]! - 1]}${row}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  const values = linha.values?.[0] ?? []
  if (!values.length) {
    throw createError({ statusCode: 404, statusMessage: 'Linha não encontrada' })
  }

  // nome/email conforme schema da aba
  const nome = tab === 'testadores' ? (values[0] ?? '') : (values[1] ?? '')
  const email = tab === 'testadores' ? (values[1] ?? '') : (values[2] ?? '')

  // 2) Atualiza célula de status
  const novoStatus =
    tab === 'relatos'
      ? acao === 'resolver'
        ? 'resolvido'
        : 'rejeitado'
      : acao === 'aprovar'
        ? 'aprovado'
        : acao === 'revisar'
          ? 'revisao'
          : 'rejeitado'

  await $fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${tab}!${colLetter}${row}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: { values: [[novoStatus]] },
    },
  )

  // 3) Bonus: aprovar testador também ativa (coluna J ativo=TRUE)
  if (tab === 'testadores' && acao === 'aprovar') {
    await $fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/testadores!J${row}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: { values: [['TRUE']] },
      },
    ).catch(() => {}) // não falha a aprovação se o ativo falhar
  }

  // 3.5) Ponte sheet→Firestore (SPEC piano-admin-comunidade-aprovacao v1.0.0):
  // upsert em members/{email} para testadores/desenvolvedores (relatos fora de escopo).
  // Falha Firestore NÃO aborta o write da sheet — loga e devolve warning (AC4).
  let firestoreWarning: string | undefined
  if (tab !== 'relatos' && email) {
    try {
      const db = getFirestore(getFirebaseAdmin())
      const ref = db.collection('members').doc(email)
      // Colunas: testadores A nome, B email, C avatar_url, D bio, G github
      //          desenvolvedores B nome, C email, D bio, E github
      const base =
        tab === 'testadores'
          ? {
              name: values[0] ?? '',
              avatar_url: values[2] ?? '',
              bio: values[3] ?? '',
              github: values[6] ?? '',
            }
          : {
              name: values[1] ?? '',
              avatar_url: '',
              bio: values[3] ?? '',
              github: values[4] ?? '',
            }
      const data: Record<string, unknown> = {
        tenant_id: 'pianolouvorja',
        email,
        // arrayUnion preserva roles existentes (AC2/AC3 — idempotente)
        roles: FieldValue.arrayUnion(tab === 'testadores' ? 'tester' : 'dev'),
        status: novoStatus,
        updated_at: Timestamp.now(),
      }
      // doc novo → cria since/created_at; existente → preserva (AC2, merge)
      const snap = await ref.get()
      if (!snap.exists) {
        data.gm = false
        data.since = Timestamp.now()
        data.created_at = Timestamp.now()
      }
      // SPEC piano-site-area-membro AC3: perfil editado pelo membro
      // (profile_edited) NÃO é sobrescrito pelo upsert de moderação.
      const existing = (snap.data?.() ?? {}) as Record<string, unknown>
      if (!existing.profile_edited) {
        Object.assign(data, base)
      }
      // SPEC A5/F6: revisão de perfil — grava a observação do GM
      if (novoStatus === 'revisao') {
        data.review_note = revisarNote
      } else {
        data.review_note = FieldValue.delete()
      }
      await ref.set(data, { merge: true })
    } catch (err: unknown) {
      firestoreWarning = err instanceof Error ? err.message : 'erro desconhecido no Firestore'
      console.error('[community/review] falha no upsert Firestore:', firestoreWarning)
    }
  }

  // 4) Email de resposta padrão
  let emailEnviado = false
  let emailErro: string | undefined

  const whatsappUrl = process.env.NUXT_PUBLIC_WHATSAPP_URL || 'https://chat.whatsapp.com/'

  let template: Parameters<typeof renderModeracao>[0] | null = null
  if (acao === 'revisar') {
    // SPEC A5/F6: revisão não envia email — o membro vê o aviso ao logar
    template = null
  } else if (tab === 'testadores') {
    template = acao === 'aprovar' ? 'tester_aprovado' : 'tester_rejeitado'
  } else if (tab === 'desenvolvedores') {
    template = acao === 'aprovar' ? 'dev_aprovado' : 'dev_rejeitado'
  }
  // relatos: sem email no review (o email de confirmação é pro endpoint de registro)

  if (template && email) {
    // Notificação isolada (SPEC decisão 2): falha de SMTP/render NÃO pode
    // transformar moderação já persistida em erro HTTP.
    try {
      const { subject, html } = renderModeracao(template, { nome, whatsappUrl })
      const result = await sendMail({ to: email, subject, html })
      emailEnviado = result.success
      emailErro = result.error
    } catch (err: unknown) {
      emailEnviado = false
      emailErro = err instanceof Error ? err.message : 'erro desconhecido no envio'
      console.error('[community/review] falha ao enviar email de moderação:', emailErro)
    }
  }

  return { ok: true, tab, row, status: novoStatus, emailEnviado, emailErro, firestoreWarning }
})
