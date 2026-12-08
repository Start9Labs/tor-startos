import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:1',
  releaseNotes: {
    en_US: 'Rebuilt with StartOS SDK 5.0. Requires StartOS 0.4.3 or newer.',
    es_ES:
      'Reconstruido con el SDK 5.0 de StartOS. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Mit StartOS SDK 5.0 neu gebaut. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Przebudowano z użyciem StartOS SDK 5.0. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Reconstruit avec le SDK 5.0 de StartOS. Nécessite StartOS 0.4.3 ou une version ultérieure.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
