import { actions } from '../actions'
import { restoreInit } from '../backups'
import { dependencies } from '../dependencies'
import { setInterfaces } from '../interfaces'
import { exportUrls, registerUrlPlugin } from '../plugin/url'
import { sdk } from '../sdk'
import { versionGraph } from '../versions'
import { applyTorrc } from './applyTorrc'
import { migrateOnionAddresses } from './migrateOnionAddresses'
import { renderTorrc } from './renderTorrc'
import { seedFiles } from './seedFiles'

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  seedFiles,
  setInterfaces,
  actions,
  dependencies,
  registerUrlPlugin,
  migrateOnionAddresses,
  exportUrls,
  renderTorrc,
  applyTorrc,
)

export const uninit = sdk.setupUninit(versionGraph)
