import type { T } from '@start9labs/start-sdk'
import { torrcFile } from '../fileModels/torrc'
import { sdk } from '../sdk'
import { requiresRestart } from '../torrc/render'
import { loadConfig } from '../utils/control'

export const applyTorrc = sdk.setupOnInit(async (effects) => {
  let previous = await torrcFile.read().once()
  torrcFile.read().onChange(effects, async (next, error) => {
    if (error) throw error
    if (next == null || next === previous) return { cancel: false }

    if (previous === null || requiresRestart(previous, next)) {
      await sdk.restart(effects)
    } else {
      await prepareOnionDirectories(effects)
      if (!(await loadConfig(next))) await sdk.restart(effects)
    }
    previous = next
    return { cancel: false }
  })
})

async function prepareOnionDirectories(effects: T.Effects) {
  // Tor requires its user to own the onion directories with mode 700.
  await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'tor' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.tor,
      subpath: null,
      mountpoint: '/var/lib/tor',
      readonly: false,
    }),
    'chown-tmp',
    async (sub) => {
      await sub.exec(
        [
          'sh',
          '-c',
          'mkdir -p /var/lib/tor/hidden_services && chmod -R 700 /var/lib/tor/hidden_services && chown -R tor:tor /var/lib/tor/hidden_services',
        ],
        { user: 'root' },
      )
    },
  )
}
