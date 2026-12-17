const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { test, beforeEach, afterEach } = require('node:test')
const ts = require('typescript')

require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8')
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
      fileName: filename,
    }).outputText,
    filename,
  )
}

const { sdk } = require('../startos/sdk.ts')
const watch = (read) => ({
  once: async () => read(),
  const: async () => read(),
})
let hosts, addresses, contents, torrc, exported, notified, lookupFails
const root = require('node:fs').mkdtempSync(
  path.join(os.tmpdir(), 'tor-onions-'),
)
sdk.volumes.tor.path = path.join(root, 'tor')
sdk.volumes.startos.path = path.join(root, 'startos')
sdk.setupOnInit = (fn) => fn
sdk.plugin.url.setupExportedUrls = (fn) => fn
sdk.plugin.url.exportUrl = async (_effects, value) => exported.push(value)
sdk.notification.create = async (_effects, value) => notified.push(value)
sdk.host.get = (_effects, { packageId, hostId }, project = (host) => host) =>
  watch(() => {
    if (lookupFails) throw new Error('Host lookup failed')
    return project(hosts[`${packageId}/${hostId}`] ?? null)
  })
sdk.host.getBridgeAddress = (
  _effects,
  { packageId, hostId, internalPort, ssl },
) =>
  watch(
    () => addresses[`${packageId}/${hostId}/${internalPort}/${ssl}`] ?? null,
  )

const store = require('../startos/fileModels/store.json.ts')
const readStore = store.storeJson.read.bind(store.storeJson)
const writeStore = store.storeJson.write.bind(store.storeJson)
store.storeJson.read = (project = (value) => value) =>
  watch(() => project(structuredClone(contents)))
store.storeJson.write = async (_effects, value) => {
  contents = structuredClone(value)
}
const { torrcFile } = require('../startos/fileModels/torrc.ts')
torrcFile.read = () => watch(() => torrc)
torrcFile.write = async (_effects, value) => {
  torrc = value
}
const { renderTorrc } = require('../startos/init/renderTorrc.ts')
const { applyTorrc } = require('../startos/init/applyTorrc.ts')
const { requiresRestart } = require('../startos/torrc/render.ts')
const control = require('../startos/utils/control.ts')
const { exportUrls } = require('../startos/plugin/url.ts')
const { addOnionService } = require('../startos/actions/addOnionService.ts')
const {
  deleteOnionService,
} = require('../startos/actions/deleteOnionService.ts')
const {
  deleteUnusedAddresses,
} = require('../startos/actions/deleteUnusedAddresses.ts')
const { setOnionTarget } = require('../startos/actions/setOnionTarget.ts')
const { powDefense } = require('../startos/actions/powDefense.ts')
const {
  migrateOnionAddresses,
} = require('../startos/init/migrateOnionAddresses.ts')
const { v_0_4_9_15_0 } = require('../startos/versions/v0.4.9.15_0.ts')
const { generateOnionFiles, isClamped } = require('../startos/utils/index.ts')
const { ed25519 } = require('@noble/curves/ed25519.js')
const { isServed, onionHostname } = require('../startos/utils/onions.ts')
const effects = {
  eventId: 'onion-test',
  isInContext: true,
  onLeaveContext: () => {},
}
const port = { externalPort: 8333, internalPort: 58333, ssl: false }
const binding = (enabled = true) => ({
  enabled,
  options: {
    preferredExternalPort: 8333,
    secure: { ssl: false },
    addSsl: null,
  },
  interfaces: { peer: { type: 'p2p' } },
})
const metadata = (hostId = 'peer', packageId = 'bitcoind') => ({
  packageId,
  hostId,
  interfaceId: 'peer',
  internalPort: 58333,
})
const input = (selection, hostId = 'peer', packageId = 'bitcoind') => ({
  urlPluginMetadata: metadata(hostId, packageId),
  ssl: false,
  address: {
    selection,
    value: selection === 'new' ? { privateKey: null } : {},
  },
})
async function seed(id, ports = [port]) {
  contents.onions[id] = { ports }
  const files = generateOnionFiles()
  await sdk.volumes.tor.writeFile(
    `${store.hsDir(id)}/hostname`,
    `${files.hostname}\n`,
  )
  await sdk.volumes.tor.writeFile(
    `${store.hsDir(id)}/hs_ed25519_secret_key`,
    files.secretKey,
  )
  return files
}
async function run(action, value, caller = null) {
  await action.getInput({ effects, prefill: value, caller })
  return action.run({ effects, input: value, caller })
}

beforeEach(async () => {
  await fs.mkdir(root, { recursive: true })
  hosts = { 'bitcoind/peer': { bindings: { 58333: binding() } } }
  addresses = { 'bitcoind/peer/58333/false': 'startos.internal:50000' }
  contents = { automaticRecovery: true, onions: {} }
  torrc = ''
  exported = []
  notified = []
  lookupFails = false
})
afterEach(async () => fs.rm(root, { recursive: true, force: true }))

test('rendering and URL export require the same enabled bridge leg', async () => {
  const id = 'bitcoind/peer/0'
  await seed(id)
  for (const [enabled, target, served] of [
    [true, 'startos.internal:50000', true],
    [true, null, false],
    [false, 'startos.internal:50000', false],
  ]) {
    hosts['bitcoind/peer'].bindings[58333].enabled = enabled
    addresses['bitcoind/peer/58333/false'] = target
    exported = []
    await renderTorrc(effects)
    await exportUrls({ effects })
    assert.equal(torrc.includes('HiddenServicePort 8333'), served)
    assert.equal(exported.length, served ? 1 : 0)
  }
  assert.equal(await isServed(effects, id, contents.onions[id]), true)
  delete hosts['bitcoind/peer']
  await renderTorrc(effects)
  exported = []
  await exportUrls({ effects })
  assert.equal(exported.length, 0)
  assert.equal(await isServed(effects, id, contents.onions[id]), false)
  assert.ok(contents.onions[id])
  assert.ok(await onionHostname(id))
})

test('proof-of-work defense covers every served onion and toggles off', async () => {
  const merge = store.storeJson.merge
  store.storeJson.merge = async (_effects, value) => {
    contents = { ...contents, ...structuredClone(value) }
  }
  try {
    await seed('bitcoind/peer/0')
    await seed('bitcoind/peer/1')
    const pow = async () => {
      await renderTorrc(effects)
      return torrc
        .split('\n')
        .filter((l, i, all) =>
          all[i - 1]?.startsWith('HiddenServiceDir ')
            ? l === 'HiddenServicePoWDefensesEnabled 1'
            : false,
        ).length
    }
    assert.equal(await pow(), 0)
    await run(powDefense, {})
    assert.equal(contents.powDefense, true)
    assert.equal(await pow(), 2)
    assert.equal(torrc.match(/HiddenServicePoW/g).length, 2)
    await run(powDefense, {})
    assert.equal(contents.powDefense, false)
    assert.equal(await pow(), 0)
    assert.ok(!torrc.includes('HiddenServicePoW'))
  } finally {
    store.storeJson.merge = merge
  }
})

test('Tor restarts for PoW and bridge changes but loads other snapshots in place', async (t) => {
  let onChange
  t.mock.method(torrcFile, 'read', () => ({
    ...watch(() => torrc),
    onChange: (_effects, callback) => {
      onChange = callback
    },
  }))
  const calls = []
  t.mock.method(sdk, 'restart', async () => {
    calls.push('restart')
  })
  t.mock.method(sdk.SubContainer, 'withTemp', async () => {})
  let acceptsConfig = true
  t.mock.method(control, 'loadConfig', async (config) => {
    calls.push(config)
    return acceptsConfig
  })

  const directory = 'HiddenServiceDir /var/lib/tor/hidden_services/service/'
  const pow = `${directory}\nHiddenServicePoWDefensesEnabled 1`
  torrc = `${directory}\nHiddenServicePort 80 startos.internal:80`
  await applyTorrc(effects)
  await onChange(torrc)
  assert.deepEqual(calls, [])

  const unprotected = `${directory}\nHiddenServicePort 80 startos.internal:81`
  await onChange(unprotected)
  await onChange(`${pow}\nHiddenServicePort 80 startos.internal:81`)
  await onChange(`${pow}\nHiddenServicePort 80 startos.internal:82`)
  await onChange(unprotected)
  const bridged = `Bridge 192.0.2.1:443\n${unprotected}`
  await onChange(bridged)
  acceptsConfig = false
  const rejected = `${bridged}\n# changed`
  await onChange(rejected)
  assert.deepEqual(calls, [
    unprotected,
    'restart',
    'restart',
    'restart',
    'restart',
    rejected,
    'restart',
  ])
})

test('reload policy accepts only snapshots known to be PoW-free', () => {
  const ordinary = 'SocksPort 9050\n'
  const changed = 'Log notice stdout\r\nSocksPort 9050\r\n'
  assert.equal(requiresRestart(ordinary, changed), false)

  for (const config of [
    'HiddenServicePoWDefensesEnabled 1\r\n',
    '\tHiddenServicePoWDefensesEnabled\t1 # defense\n',
    'hiddenservicepowdefensesenabled 1\n',
    '%include /var/lib/tor/custom.conf\n',
    'Log notice \\\n  stdout\n',
  ]) {
    assert.equal(requiresRestart(ordinary, config), true)
    assert.equal(requiresRestart(config, ordinary), true)
  }
})

test('setting and clearing a target preserves other targets and store fields', async () => {
  const mockedRead = store.storeJson.read
  store.storeJson.read = readStore
  try {
    const other = 'other/peer/9735'
    const id = store.targetId('bitcoind', 'peer', 58333)
    await writeStore(effects, {
      automaticRecovery: false,
      bridges: ['obfs4 bridge'],
      onions: {},
      targets: { [other]: 19735 },
      futureField: 'preserved',
    })
    const value = (target) => ({
      onionTarget: { ...metadata(), target },
    })
    for (const target of [58335, 58337]) {
      await run(setOnionTarget, value(target), 'bitcoind')
      assert.deepEqual((await readStore().once()).targets, {
        [other]: 19735,
        [id]: target,
      })
    }
    await assert.rejects(
      run(setOnionTarget, value(58335), 'other'),
      /only manage its own/,
    )
    await assert.rejects(
      run(setOnionTarget, value(58333), 'bitcoind'),
      /other than/,
    )
    await run(setOnionTarget, value(null), 'bitcoind')
    await run(setOnionTarget, value(null), 'bitcoind')
    assert.deepEqual(await readStore().once(), {
      automaticRecovery: false,
      powDefense: false,
      bridges: ['obfs4 bridge'],
      onions: {},
      targets: { [other]: 19735 },
      futureField: 'preserved',
    })
  } finally {
    store.storeJson.read = mockedRead
  }
})

test('a chosen external port moves the binding addresses, is used for new ones, and clears', async () => {
  const mocked = [
    store.storeJson.read,
    store.storeJson.write,
    store.storeJson.merge,
  ]
  const commits = []
  store.storeJson.read = readStore
  store.storeJson.write = writeStore
  store.storeJson.merge = async (...args) => {
    const result = await mocked[2].apply(store.storeJson, args)
    commits.push(await readStore().once())
    return result
  }
  try {
    const other = { externalPort: 9735, internalPort: 9735, ssl: false }
    await writeStore(effects, {
      automaticRecovery: true,
      bridges: [],
      onions: { 'bitcoind/peer/0': { ports: [port, other] } },
    })
    const value = (externalPort) => ({
      onionTarget: { ...metadata(), target: 58335, externalPort },
    })
    const ports = async (id) => (await readStore().once()).onions[id].ports

    await run(setOnionTarget, value(28722), 'bitcoind')
    assert.deepEqual(commits[0].onions['bitcoind/peer/0'].ports, [
      { ...port, externalPort: 28722 },
      other,
    ])
    assert.deepEqual(await ports('bitcoind/peer/0'), [
      { ...port, externalPort: 28722 },
      other,
    ])
    assert.equal(
      (await readStore().once()).externalPorts[
        store.targetId('bitcoind', 'peer', 58333)
      ],
      28722,
    )
    await run(addOnionService, input('new'), 'bitcoind')
    assert.deepEqual(await ports('bitcoind/peer/1'), [
      { ...port, externalPort: 28722 },
    ])
    await assert.rejects(
      run(setOnionTarget, value(9735), 'bitcoind'),
      /already answers on port 9735/,
    )
    assert.deepEqual(await ports('bitcoind/peer/1'), [
      { ...port, externalPort: 28722 },
    ])

    await run(setOnionTarget, value(null), 'bitcoind')
    assert.deepEqual(await ports('bitcoind/peer/0'), [port, other])
    assert.deepEqual(await ports('bitcoind/peer/1'), [port])
    assert.deepEqual(commits.at(-1).onions['bitcoind/peer/0'].ports, [
      port,
      other,
    ])
  } finally {
    ;[store.storeJson.read, store.storeJson.write, store.storeJson.merge] =
      mocked
  }
})

test('invalid chosen external ports are rejected without changing the store', async () => {
  await seed('bitcoind/peer/0')
  const before = structuredClone(contents)
  for (const externalPort of [0, -1, 65536, 1.5, '28722']) {
    await assert.rejects(
      run(
        setOnionTarget,
        { onionTarget: { ...metadata(), target: null, externalPort } },
        'bitcoind',
      ),
    )
    assert.deepEqual(contents, before)
  }
})

test('adding either protocol leg rejects a chosen-port collision without detaching the other', async () => {
  const id = 'bitcoind/peer/0'
  hosts['bitcoind/peer'].bindings[58333].options.addSsl = {
    preferredExternalPort: 443,
  }
  contents.externalPorts = {
    [store.targetId('bitcoind', 'peer', 58333)]: 443,
  }
  for (const ssl of [false, true]) {
    await seed(id, [{ ...port, externalPort: 443, ssl }])
    const before = structuredClone(contents)
    await assert.rejects(
      run(addOnionService, { ...input(id), ssl: !ssl }, 'bitcoind'),
      /already answers on port 443/,
    )
    assert.deepEqual(contents, before)
  }
})

test('choosing an external port moves historical native ports but preserves OS-added TLS', async () => {
  const mocked = [store.storeJson.read, store.storeJson.write]
  store.storeJson.read = readStore
  store.storeJson.write = writeStore
  try {
    const id = 'bitcoind/peer/0'
    const sslPort = { ...port, externalPort: 443, ssl: true }
    hosts['bitcoind/peer'].bindings[58333].options.addSsl = {
      preferredExternalPort: 443,
    }
    await writeStore(effects, {
      automaticRecovery: true,
      bridges: [],
      onions: {
        [id]: { ports: [{ ...port, externalPort: 18333 }, sslPort] },
      },
    })
    const value = (externalPort) => ({
      onionTarget: { ...metadata(), target: null, externalPort },
    })
    await run(setOnionTarget, value(28722), 'bitcoind')
    assert.deepEqual((await readStore().once()).onions[id].ports, [
      { ...port, externalPort: 28722 },
      sslPort,
    ])
    await run(setOnionTarget, value(null), 'bitcoind')
    assert.deepEqual((await readStore().once()).onions[id].ports, [
      port,
      sslPort,
    ])
  } finally {
    ;[store.storeJson.read, store.storeJson.write] = mocked
  }
})

test('onion targets follow the live bindings and the bridge without changing the key', async () => {
  const id = 'bitcoind/peer/0'
  const files = await seed(id)
  contents.targets = { [store.targetId('bitcoind', 'peer', 58333)]: 58335 }
  const bindings = hosts['bitcoind/peer'].bindings
  const target = { ...binding(), interfaces: {} }
  addresses['bitcoind/peer/58335/false'] = 'startos.internal:50001'
  // Absent or disabled: the running version doesn't bind the target.
  for (const [state, forward] of [
    [undefined, 'startos.internal:50000'],
    [{ ...target, enabled: false }, 'startos.internal:50000'],
    [binding(), null],
    [target, 'startos.internal:50001'],
  ]) {
    bindings[58335] = state
    exported = []
    await renderTorrc(effects)
    await exportUrls({ effects })
    for (const address of [
      'startos.internal:50000',
      'startos.internal:50001',
    ]) {
      assert.equal(
        torrc.includes(`HiddenServicePort 8333 ${address}`),
        address === forward,
      )
    }
    assert.equal(exported.length, forward ? 1 : 0)
  }
  addresses['bitcoind/peer/58335/false'] = null
  await renderTorrc(effects)
  assert.equal(torrc.includes('HiddenServicePort 8333'), false)
  addresses['bitcoind/peer/58335/false'] = 'startos.internal:50002'
  await renderTorrc(effects)
  assert.ok(torrc.includes('HiddenServicePort 8333 startos.internal:50002'))
  assert.equal(await onionHostname(id), files.hostname)
  delete contents.targets
  await renderTorrc(effects)
  assert.ok(torrc.includes('HiddenServicePort 8333 startos.internal:50000'))
})

test('a port with no interface is neither served nor in use, and an interface brings it back', async () => {
  const id = 'bitcoind/peer/0'
  const files = await seed(id)
  for (const enabled of [true, false]) {
    hosts['bitcoind/peer'].bindings[58333] = {
      ...binding(enabled),
      interfaces: {},
    }
    exported = []
    await renderTorrc(effects)
    await exportUrls({ effects })
    assert.equal(torrc.includes('HiddenServicePort 8333'), false)
    assert.equal(exported.length, 0)
    assert.equal(await isServed(effects, id, contents.onions[id]), false)
    const form = await deleteUnusedAddresses.getInput({ effects, caller: null })
    assert.ok(JSON.stringify(form.spec).includes(files.hostname))
  }
  assert.ok(contents.onions[id])
  assert.equal(await onionHostname(id), files.hostname)

  hosts['bitcoind/peer'].bindings[58333] = binding()
  await renderTorrc(effects)
  assert.ok(torrc.includes('HiddenServicePort 8333 startos.internal:50000'))
  assert.equal(await isServed(effects, id, contents.onions[id]), true)
})

test('an address is in use while any of its ports has an interface', async () => {
  const id = 'bitcoind/peer/0'
  const other = { externalPort: 28332, internalPort: 28332, ssl: false }
  await seed(id, [port, other])
  hosts['bitcoind/peer'].bindings[28332] = { ...binding(), interfaces: {} }
  addresses['bitcoind/peer/28332/false'] = 'startos.internal:28332'
  await renderTorrc(effects)
  assert.ok(torrc.includes('HiddenServicePort 8333 '))
  assert.equal(torrc.includes('HiddenServicePort 28332'), false)
  assert.equal(await isServed(effects, id, contents.onions[id]), true)
})

test('an onion cannot be added to a port with no interface', async () => {
  hosts['bitcoind/peer'].bindings[58333] = { ...binding(), interfaces: {} }
  await assert.rejects(
    run(addOnionService, input('new'), 'bitcoind'),
    /no interface/,
  )
  assert.deepEqual(contents.onions, {})
})

test('legacy peer-port reuse retains the hostname and public onion port', async () => {
  const id = 'bitcoind/peer/0'
  const files = await seed(id, [{ ...port, internalPort: 8333 }])
  await run(addOnionService, input(id), 'bitcoind')
  assert.deepEqual(contents.onions[id].ports, [port])
  assert.equal(await onionHostname(id), files.hostname)
})

test('an unused address can move within its package without moving its keys', async () => {
  const id = 'bitcoind/old-peer/0'
  const files = await seed(id)
  await run(addOnionService, input(id), 'bitcoind')
  const moved = 'bitcoind/peer/0'
  assert.equal(contents.onions[id], undefined)
  assert.equal(contents.onions[moved].keyId, id)
  assert.deepEqual(contents.onions[moved].ports, [port])
  assert.equal(
    await onionHostname(moved, contents.onions[moved]),
    files.hostname,
  )
  assert.deepEqual(
    await sdk.volumes.tor.readFile(
      `${store.hsDir(moved, contents.onions[moved])}/hs_ed25519_secret_key`,
    ),
    files.secretKey,
  )
  await renderTorrc(effects)
  assert.ok(torrc.includes(`/var/lib/tor/${store.hsDir(id)}/`))
  await exportUrls({ effects })
  assert.equal(exported[0].hostnameInfo.hostname, files.hostname)
  assert.equal(exported[0].hostnameInfo.hostId, 'peer')

  await run(
    deleteOnionService,
    {
      urlPluginMetadata: {
        ...metadata(),
        hostname: files.hostname,
        port: 8333,
        ssl: false,
      },
    },
    'bitcoind',
  )
  assert.equal(contents.onions[moved].ports.length, 0)
  await run(deleteUnusedAddresses, { addresses: [moved] })
  assert.equal(contents.onions[moved], undefined)
  assert.equal(await onionHostname(id), null)
})

test('cross-host reuse rejects an address that became disabled after opening the form', async () => {
  const id = 'bitcoind/old-peer/0'
  await seed(id)
  const value = input(id)
  await addOnionService.getInput({
    effects,
    prefill: value,
    caller: 'bitcoind',
  })
  hosts['bitcoind/old-peer'] = { bindings: { 58333: binding(false) } }
  await assert.rejects(
    addOnionService.run({ effects, input: value, caller: 'bitcoind' }),
    /unused onion/,
  )
  assert.ok(contents.onions[id])
})

test('callers cannot list or mutate another package’s addresses', async () => {
  await seed('other/old-peer/0')
  await assert.rejects(
    addOnionService.getInput({
      effects,
      prefill: input('new'),
      caller: 'other',
    }),
    /only manage its own/,
  )
  const form = await addOnionService.getInput({
    effects,
    prefill: input('new'),
    caller: null,
  })
  assert.equal(JSON.stringify(form.spec).includes('other/old-peer/0'), false)

  hosts['other/old-peer'] = { bindings: { 58333: binding() } }
  const value = input('other/old-peer/0', 'old-peer', 'other')
  await addOnionService.getInput({ effects, prefill: value, caller: null })
  value.urlPluginMetadata = metadata()
  await assert.rejects(
    addOnionService.run({ effects, input: value, caller: null }),
    /another service/,
  )
  assert.ok(contents.onions['other/old-peer/0'])
})

test('lookup failure prevents deleting a key selected as unused', async () => {
  const id = 'bitcoind/old-peer/0'
  const files = await seed(id)
  await deleteUnusedAddresses.getInput({ effects, caller: null })
  lookupFails = true
  await assert.rejects(
    deleteUnusedAddresses.run({
      effects,
      input: { addresses: [id] },
      caller: null,
    }),
    /Host lookup failed/,
  )
  assert.ok(contents.onions[id])
  assert.equal(await onionHostname(id), files.hostname)
})

test('an interrupted legacy import preserves absent-host keys and retries without duplication', async () => {
  const files = generateOnionFiles()
  const key = files.secretKey.subarray(32)
  assert.equal(isClamped(key.subarray(0, 32)), true)
  await sdk.volumes.startos.writeFile(
    'onion-migration.json',
    JSON.stringify({
      addresses: [
        {
          packageId: 'missing',
          hostId: 'old-host',
          hostname: files.hostname,
          key: key.toString('base64'),
        },
      ],
    }),
  )
  await fs.mkdir(sdk.volumes.startos.subpath('.onion-migration.json.bak'))
  await assert.rejects(migrateOnionAddresses(effects))
  const id = 'missing/old-host/0'
  assert.deepEqual(contents.onions[id].ports, [])
  assert.equal(await onionHostname(id), files.hostname)
  await fs.rmdir(sdk.volumes.startos.subpath('.onion-migration.json.bak'))
  await migrateOnionAddresses(effects)
  assert.deepEqual(Object.keys(contents.onions), [id])
  assert.equal(await onionHostname(id), files.hostname)
})

async function handOff(...entries) {
  await sdk.volumes.startos.writeFile(
    'onion-migration.json',
    JSON.stringify({ addresses: entries }),
  )
}
function legacyAddress(packageId, hostId, ports) {
  const files = generateOnionFiles()
  return {
    files,
    entry: {
      packageId,
      hostId,
      hostname: files.hostname,
      key: files.secretKey.subarray(32).toString('base64'),
      ...(ports && { ports }),
    },
  }
}

test('a handed-over address keeps its 0.3.5 ports without reading its host', async () => {
  const { files, entry } = legacyAddress('lnd', 'peer', [
    { externalPort: 9735, internalPort: 9735 },
  ])
  await handOff(entry)
  lookupFails = true
  await migrateOnionAddresses(effects)
  const id = 'lnd/peer/0'
  assert.deepEqual(contents.onions[id].ports, [
    {
      externalPort: 9735,
      internalPort: 9735,
      ssl: false,
      nativeProtocol: true,
    },
  ])
  assert.equal(notified.length, 0)

  lookupFails = false
  await renderTorrc(effects)
  assert.equal(torrc.includes('HiddenServicePort 9735'), false)
  hosts['lnd/peer'] = { bindings: { 9735: binding() } }
  addresses['lnd/peer/9735/false'] = 'startos.internal:50001'
  await renderTorrc(effects)
  assert.ok(torrc.includes('HiddenServicePort 9735 startos.internal:50001'))
  assert.equal(await onionHostname(id), files.hostname)
})

test('a handed-over native-TLS port resolves and exports its TLS leg', async () => {
  const { files, entry } = legacyAddress('lnd', 'control', [
    { externalPort: 8080, internalPort: 8080 },
  ])
  await handOff(entry)
  lookupFails = true
  await migrateOnionAddresses(effects)
  lookupFails = false
  const id = 'lnd/control/0'
  await renderTorrc(effects)
  assert.equal(torrc.includes('HiddenServicePort 8080'), false)

  hosts['lnd/control'] = {
    bindings: {
      8080: {
        ...binding(),
        options: {
          preferredExternalPort: 8080,
          secure: { ssl: true },
          addSsl: null,
        },
      },
    },
  }
  addresses['lnd/control/8080/true'] = 'startos.internal:50002'
  await renderTorrc(effects)
  await exportUrls({ effects })
  assert.ok(torrc.includes('HiddenServicePort 8080 startos.internal:50002'))
  assert.equal(exported.length, 1)
  assert.equal(exported[0].hostnameInfo.ssl, true)
  assert.equal(await isServed(effects, id, contents.onions[id]), true)

  await assert.rejects(
    run(addOnionService, {
      ...input(id, 'control', 'lnd'),
      urlPluginMetadata: {
        ...metadata('control', 'lnd'),
        internalPort: 8080,
      },
    }),
    /expected \\"new\\"/,
  )
  await run(deleteOnionService, {
    urlPluginMetadata: {
      ...exported[0].hostnameInfo,
      interfaceId: 'control',
    },
  })
  assert.deepEqual(contents.onions[id].ports, [])
  assert.equal(await onionHostname(id), files.hostname)
})

test('a handed-over plain port never selects OS-added TLS', async () => {
  const { entry } = legacyAddress('bitcoind', 'peer', [
    { externalPort: 8333, internalPort: 58333 },
  ])
  await handOff(entry)
  await migrateOnionAddresses(effects)
  hosts['bitcoind/peer'].bindings[58333].options.addSsl = {
    preferredExternalPort: 443,
  }
  addresses['bitcoind/peer/58333/true'] = 'startos.internal:50003'
  await renderTorrc(effects)
  await exportUrls({ effects })
  assert.ok(torrc.includes('HiddenServicePort 8333 startos.internal:50000'))
  assert.equal(exported[0].hostnameInfo.ssl, false)
})

test('ports derived at import include a disabled binding', async () => {
  await handOff(legacyAddress('bitcoind', 'peer').entry)
  hosts['bitcoind/peer'].bindings[58333].enabled = false
  await migrateOnionAddresses(effects)
  assert.deepEqual(contents.onions['bitcoind/peer/0'].ports, [port])
  assert.equal(notified.length, 0)
})

test('an import that leaves an address unattached reports the unused addresses', async () => {
  const { files, entry } = legacyAddress('lnd', 'peer')
  await handOff(entry)
  await migrateOnionAddresses(effects)
  assert.deepEqual(contents.onions['lnd/peer/0'].ports, [])
  assert.equal(notified.length, 1)
  assert.equal(notified[0].level, 'warning')
  assert.ok(notified[0].data.includes(`\`${files.hostname}\` — lnd/peer`))
})

test('the update reports unused addresses only on a server that imported from 0.3.5', async () => {
  const files = await seed('lnd/peer/0', [])
  await seed('bitcoind/peer/0')
  await v_0_4_9_15_0.options.migrations.up({ effects })
  assert.equal(notified.length, 0)

  await sdk.volumes.startos.writeFile('.onion-migration.json.bak', '{}')
  await v_0_4_9_15_0.options.migrations.up({ effects })
  assert.equal(notified.length, 1)
  assert.ok(notified[0].data.includes(`\`${files.hostname}\` — lnd/peer`))
  assert.equal(notified[0].data.includes('bitcoind/peer'), false)
})

test('a supplied key must be a clamped 64-byte expanded key', () => {
  const { head, prefix } = ed25519.utils.getExtendedPublicKey(
    ed25519.utils.randomSecretKey(),
  )
  const key = Buffer.concat([head, prefix])
  const files = generateOnionFiles(key.toString('base64'))
  assert.equal(files.secretKey.length, 96)
  assert.match(files.hostname, /^[a-z2-7]{56}\.onion$/)

  assert.throws(() => generateOnionFiles('A'.repeat(87) + 'B'), /64-byte/)
  assert.throws(
    () => generateOnionFiles(Buffer.concat([key, key]).toString('base64')),
    /64-byte/,
  )
  const unclamped = Buffer.from(key)
  unclamped[0] |= 1
  assert.throws(
    () => generateOnionFiles(unclamped.toString('base64')),
    /not clamped/,
  )
})
