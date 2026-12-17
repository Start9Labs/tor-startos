import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:3',
  releaseNotes: {
    en_US:
      'Adds an optional proof-of-work defense to help keep .onion addresses reachable during floods of connection requests.',
    es_ES:
      'Añade una defensa de prueba de trabajo opcional para ayudar a mantener accesibles las direcciones .onion durante avalanchas de solicitudes de conexión.',
    de_DE:
      'Fügt eine optionale Proof-of-Work-Abwehr hinzu, damit .onion-Adressen bei einer Flut von Verbindungsanfragen besser erreichbar bleiben.',
    pl_PL:
      'Dodaje opcjonalną obronę proof-of-work, która pomaga utrzymać dostępność adresów .onion podczas zalewu żądań połączeń.',
    fr_FR:
      'Ajoute une défense facultative par preuve de travail pour aider à maintenir les adresses .onion accessibles en cas d’afflux de demandes de connexion.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
