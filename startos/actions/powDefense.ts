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
            'Proof-of-work defense is on. During a flood of connection requests to one of your .onion addresses, Tor asks each visitor’s Tor to solve a small puzzle and lets those that did through first, so real visitors still get through. Turn it off if many of your visitors use Tor older than version 0.4.8 or connect from phones, or if one of your .onion addresses takes more than 250 new connections a second.',
          )
        : i18n(
            'Proof-of-work defense is off. Turned on, it keeps your .onion addresses reachable during a flood of connection requests: Tor asks each visitor’s Tor to solve a small puzzle and lets those that did through first. Leave it off if many of your visitors use Tor older than version 0.4.8 or connect from phones, or if one of your .onion addresses takes more than 250 new connections a second.',
          ),
      warning: on
        ? i18n(
            'Without it, a flood of connection requests to one of your .onion addresses can keep every visitor out until the flood stops.',
          )
        : i18n(
            'During a flood, visitors whose Tor cannot solve the puzzle, such as Tor older than version 0.4.8, wait behind those that can and may not get through, and solving it uses the visitor’s processing power and battery, which phones feel most. Tor also handles at most 250 new connections a second on each .onion address, flood or not. When there is no flood, nothing else changes.',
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
