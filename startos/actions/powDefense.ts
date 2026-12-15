import { defaultPowDefense, storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const setting = storeJson.read((s) => s.powDefense)

export const powDefense = sdk.Action.withoutInput(
  // id
  'pow-defense',

  // metadata
  async ({ effects }) => {
    const on = (await setting.const(effects)) ?? defaultPowDefense
    return {
      name: on
        ? i18n('Turn Off Proof-of-Work Defense')
        : i18n('Turn On Proof-of-Work Defense'),
      description: on
        ? i18n(
            'Proof-of-work defense is on for the .onion addresses StartOS manages. During a flood of connection requests, Tor asks each visitor’s Tor to solve a small puzzle and lets those that did through first, so real visitors still get through. Turn it off if many of your visitors use Tor older than version 0.4.8 or connect from phones, or if one of your .onion addresses gets a steady stream of more than 250 connection requests a second.',
          )
        : i18n(
            'Proof-of-work defense is off. Turned on, it keeps the .onion addresses StartOS manages reachable during a flood of connection requests: Tor asks each visitor’s Tor to solve a small puzzle and lets those that did through first. Leave it off if many of your visitors use Tor older than version 0.4.8 or connect from phones, or if one of your .onion addresses gets a steady stream of more than 250 connection requests a second.',
          ),
      warning: on
        ? i18n(
            'If Tor is running, it restarts to apply this, briefly interrupting its connections. Without the defense, a flood of connection requests to one of your .onion addresses can keep every visitor out until the flood stops.',
          )
        : i18n(
            'If Tor is running, it restarts to apply this, briefly interrupting its connections, and while the defense is on, any change to Tor’s configuration restarts it too. During a flood, visitors whose Tor cannot solve the puzzle, such as Tor older than version 0.4.8, wait behind those that can and may not get through, and solving it uses the visitor’s processing power and battery, which phones feel most. Even without a flood, Tor handles a steady stream of no more than 250 connection requests a second on each .onion address, with short bursts above that.',
          ),
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  // execution
  async ({ effects }) => {
    const on = !((await setting.once()) ?? defaultPowDefense)
    await storeJson.merge(effects, { powDefense: on })

    return {
      version: '1',
      title: on
        ? i18n('Proof-of-Work Defense Is On')
        : i18n('Proof-of-Work Defense Is Off'),
      message: null,
      result: null,
    }
  },
)
