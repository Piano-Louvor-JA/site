/**
 * Snapshots estáticos de último recurso — dados REAIS capturados da GitHub API
 * e congelados no código. Usados APENAS quando:
 *   1. a GitHub API está indisponível (429/5xx/network), E
 *   2. o cache em memória expirou sem valor válido.
 *
 * COMO ATUALIZAR: quando lançar release nova, rode o script
 * `scripts/refresh-snapshots.mjs` (F4) ou atualize manualmente os campos abaixo.
 * Cada snapshot carrega `snapshotDate` pra debug de obsolescência.
 *
 * Hierarquia de fallback (todos os endpoints github):
 *   cache quente (5min) → GitHub API → página pública (release do app) → cache STALE (expirado) → ESTE ARQUIVO → null/erro
 */

export const LATEST_APP_SNAPSHOT = {
  tag_name: 'v2.2.0',
  snapshotDate: '2026-12-31',
  assets: [
    {
      name: 'LouvorJA-PIANO-2.2.0-aarch64.pacman',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-aarch64.pacman',
      size: 240254364,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-aarch64.rpm',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-aarch64.rpm',
      size: 231608729,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-amd64.deb',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-amd64.deb',
      size: 274324552,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-arm64.AppImage',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-arm64.AppImage',
      size: 341940396,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-arm64.deb',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-arm64.deb',
      size: 269154356,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-arm64.tar.gz',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-arm64.tar.gz',
      size: 338321671,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-portable-x64.exe',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-portable-x64.exe',
      size: 256190245,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-universal.dmg',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-universal.dmg',
      size: 436680416,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-universal.zip',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-universal.zip',
      size: 425129345,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x64.appx',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x64.appx',
      size: 384466351,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x64.exe',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x64.exe',
      size: 304355325,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x64.pacman',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x64.pacman',
      size: 246113136,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x64.tar.gz',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x64.tar.gz',
      size: 337391322,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x86_64.AppImage',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x86_64.AppImage',
      size: 340856730,
    },
    {
      name: 'LouvorJA-PIANO-2.2.0-x86_64.rpm',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/LouvorJA-PIANO-2.2.0-x86_64.rpm',
      size: 236431001,
    },
    {
      name: 'louvorja-piano.flatpak',
      browser_download_url:
        'https://github.com/Piano-Louvor-JA/app/releases/download/v2.2.0/louvorja-piano.flatpak',
      size: 242477952,
    },
  ],
} as const

/** Total de instalações do ecossistema no momento do snapshot (app+apk+palco-receiver). */
export const TOTAL_INSTALLS_SNAPSHOT = {
  total: 619,
  snapshotDate: '2026-09-29',
} as const
