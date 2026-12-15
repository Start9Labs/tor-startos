import { sdk } from '../sdk'
import { addOnionService } from './addOnionService'
import { connectViaBridges } from './connectViaBridges'
import { deleteOnionService } from './deleteOnionService'
import { setOnionTarget } from './setOnionTarget'
import { deleteUnusedAddresses } from './deleteUnusedAddresses'
import { resetConnection } from './resetConnection'
import { automaticRecovery } from './automaticRecovery'
import { powDefense } from './powDefense'
import { stopUsingBridges } from './stopUsingBridges'

export const actions = sdk.Actions.of()
  .addAction(addOnionService)
  .addAction(deleteOnionService)
  .addAction(setOnionTarget)
  .addAction(deleteUnusedAddresses)
  .addAction(resetConnection)
  .addAction(automaticRecovery)
  .addAction(powDefense)
  .addAction(connectViaBridges)
  .addAction(stopUsingBridges)
