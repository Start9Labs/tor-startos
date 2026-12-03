import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:0',
  releaseNotes: {
    en_US:
      'Updated Tor to 0.4.9.18. Adds the new sekhmet directory authority and includes upstream security and stability fixes. Bridge connections over obfs4 and other lyrebird transports pick up upstream security fixes. Full notes: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    es_ES:
      'Tor actualizado a 0.4.9.18. Añade la nueva autoridad de directorio sekhmet e incluye correcciones de seguridad y estabilidad. Las conexiones de puente mediante obfs4 y otros transportes de lyrebird incorporan correcciones de seguridad. Notas completas: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    de_DE:
      'Tor auf 0.4.9.18 aktualisiert. Fügt die neue Verzeichnisautorität sekhmet hinzu und enthält Sicherheits- und Stabilitätskorrekturen. Bridge-Verbindungen über obfs4 und andere lyrebird-Transporte erhalten Sicherheitskorrekturen. Vollständige Hinweise: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    pl_PL:
      'Zaktualizowano Tor do wersji 0.4.9.18. Dodaje nowy serwer katalogowy sekhmet i zawiera poprawki bezpieczeństwa i stabilności. Połączenia mostkowe przez obfs4 i inne transporty lyrebird otrzymują poprawki bezpieczeństwa. Pełne informacje: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    fr_FR:
      "Tor mis à jour vers 0.4.9.18. Ajoute la nouvelle autorité d'annuaire sekhmet et inclut des correctifs de sécurité et de stabilité. Les connexions de pont via obfs4 et les autres transports lyrebird intègrent des correctifs de sécurité. Notes complètes : https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes",
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
