import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const setting = storeJson.read((s) => s.powDefense)

export const powDefense = sdk.Action.withoutInput(
  // id
  'pow-defense',

  // metadata
  async ({ effects }) => {
    const on = (await setting.const(effects)) ?? false
    return {
      name: on
        ? i18n('Turn Off Proof-of-Work Defense')
        : i18n('Turn On Proof-of-Work Defense'),
      description: on
        ? i18n(
            'Proof-of-work defense is on. When one of your .onion addresses is flooded with connection requests, Tor asks each visitor’s Tor to solve a small puzzle and lets those that did through first.',
          )
        : i18n(
            'Proof-of-work defense is off. Turn it on if your .onion addresses are flooded with connection requests, so real visitors still get through.',
          ),
      warning: on
        ? null
        : i18n(
            'While one of your .onion addresses is flooded, visitors whose Tor cannot solve the puzzle, such as Tor older than version 0.4.8, wait behind those that can and may not get through. When there is no flood, nothing changes for anyone.',
          ),
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  // execution
  async ({ effects }) => {
    const on = !((await setting.once()) ?? false)
    await storeJson.merge(effects, { powDefense: on })

    return {
      version: '1' as const,
      title: on
        ? i18n('Proof-of-Work Defense Is On')
        : i18n('Proof-of-Work Defense Is Off'),
      message: on
        ? i18n(
            'Tor now protects your .onion addresses with proof-of-work. Nothing changes until one of them is flooded.',
          )
        : i18n(
            'Tor no longer asks visitors to your .onion addresses to solve a puzzle.',
          ),
      result: null,
    }
  },
)
