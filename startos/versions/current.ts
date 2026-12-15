import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:3',
  releaseNotes: {
    en_US:
      'Adds a Proof-of-Work Defense action, which keeps your .onion addresses reachable for real visitors while they are flooded with connection requests.',
    es_ES:
      'Añade la acción Defensa de prueba de trabajo, que mantiene sus direcciones .onion accesibles para los visitantes reales mientras reciben una avalancha de solicitudes de conexión.',
    de_DE:
      'Fügt die Aktion Proof-of-Work-Abwehr hinzu, die Ihre .onion-Adressen für echte Besucher erreichbar hält, während sie mit Verbindungsanfragen überflutet werden.',
    pl_PL:
      'Dodaje akcję obrony proof-of-work, która utrzymuje Twoje adresy .onion osiągalne dla prawdziwych odwiedzających, gdy są zalewane żądaniami połączeń.',
    fr_FR:
      'Ajoute l’action Défense par preuve de travail, qui garde vos adresses .onion accessibles aux vrais visiteurs pendant qu’elles sont inondées de demandes de connexion.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
