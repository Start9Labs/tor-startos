import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:0',
  releaseNotes: {
    en_US:
      'Updated Tor to 0.4.9.18. Adds the new sekhmet directory authority and includes upstream security and stability fixes. Updated lyrebird to 0.10.1, including a security fix for TLS certificate decompression in WebTunnel. Full notes: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    es_ES:
      'Tor actualizado a 0.4.9.18. Añade la nueva autoridad de directorio sekhmet e incluye correcciones de seguridad y estabilidad. Lyrebird 0.10.1 corrige un problema de seguridad al descomprimir certificados TLS en WebTunnel. Notas completas: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    de_DE:
      'Tor auf 0.4.9.18 aktualisiert. Fügt die neue Verzeichnisautorität sekhmet hinzu und enthält Sicherheits- und Stabilitätskorrekturen. Lyrebird 0.10.1 behebt ein Sicherheitsproblem beim Dekomprimieren von TLS-Zertifikaten in WebTunnel. Vollständige Hinweise: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    pl_PL:
      'Zaktualizowano Tor do wersji 0.4.9.18. Dodaje nowy serwer katalogowy sekhmet i zawiera poprawki bezpieczeństwa i stabilności. Lyrebird 0.10.1 usuwa lukę w zabezpieczeniach przy dekompresji certyfikatów TLS w WebTunnel. Pełne informacje: https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes',
    fr_FR:
      "Tor mis à jour vers 0.4.9.18. Ajoute la nouvelle autorité d'annuaire sekhmet et inclut des correctifs de sécurité et de stabilité. Lyrebird 0.10.1 corrige un problème de sécurité lors de la décompression des certificats TLS dans WebTunnel. Notes complètes : https://gitlab.torproject.org/tpo/core/tor/-/blob/tor-0.4.9.18/ReleaseNotes",
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
