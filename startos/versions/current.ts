import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.4.9.18:4',
  releaseNotes: {
    en_US:
      'Updated the Snowflake bridge transport to 2.15.5. It fixes security flaws that let a malicious Snowflake proxy impersonate another peer or exhaust memory while connecting through a Snowflake bridge. Full notes: https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake/-/blob/v2.15.5/ChangeLog',
    es_ES:
      'Se actualizó el transporte de puente Snowflake a 2.15.5. Corrige fallos de seguridad que permitían que un proxy Snowflake malicioso suplantara a otro par o agotara la memoria al conectarse a través de un puente Snowflake. Notas completas: https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake/-/blob/v2.15.5/ChangeLog',
    de_DE:
      'Der Snowflake-Bridge-Transport wurde auf 2.15.5 aktualisiert. Er behebt Sicherheitslücken, durch die ein bösartiger Snowflake-Proxy beim Verbinden über eine Snowflake-Brücke einen anderen Teilnehmer vortäuschen oder den Speicher erschöpfen konnte. Vollständige Hinweise: https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake/-/blob/v2.15.5/ChangeLog',
    pl_PL:
      'Zaktualizowano transport mostków Snowflake do wersji 2.15.5. Usuwa luki bezpieczeństwa, przez które złośliwy serwer proxy Snowflake mógł podszyć się pod innego uczestnika lub wyczerpać pamięć podczas łączenia przez mostek Snowflake. Pełne informacje: https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake/-/blob/v2.15.5/ChangeLog',
    fr_FR:
      "Le transport de pont Snowflake a été mis à jour vers la version 2.15.5. Elle corrige des failles de sécurité qui permettaient à un proxy Snowflake malveillant d'usurper l'identité d'un autre pair ou d'épuiser la mémoire lors d'une connexion via un pont Snowflake. Notes complètes : https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake/-/blob/v2.15.5/ChangeLog",
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
