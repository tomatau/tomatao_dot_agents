import { access } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { mapping, nonEmpty, parseWith } from '../lib/schema'
import {
  VAULT_YML,
  configWhere,
  localConfigName,
  readConfigYaml,
  resolvePath,
} from './yaml'

const WHERE = configWhere(VAULT_YML)
const NO_VAULT = `no vault declared: set \`dir\` in config/${localConfigName(VAULT_YML)}`

const Vault = mapping(
  v.strictObject({
    /** Where this machine keeps its vault; the local file declares it. */
    dir: v.optional(v.pipe(nonEmpty, v.transform(resolvePath))),
    /** Vault-relative path to the note declaring what is in sync scope. */
    syncConfig: nonEmpty,
    /** Vault-relative path to the note declaring what is searchable. */
    searchConfig: nonEmpty,
  }),
)

export type VaultConfig = Pick<
  v.InferOutput<typeof Vault>,
  'syncConfig' | 'searchConfig'
>

/**
 * What the declared vault offers: the two paths sync and search read, and the
 * location when this machine's local file names one.
 */
export function parseVaultConfig(raw: unknown): v.InferOutput<typeof Vault> {
  return parseWith(WHERE, Vault, raw ?? {})
}

/**
 * Where this machine keeps its vault. The location differs per host, so each
 * machine declares it in its local file. A machine that declares none has no
 * vault.
 */
function declaredVaultDir(): string | undefined {
  return parseVaultConfig(readConfigYaml(VAULT_YML)).dir
}

export function vaultDir(): string {
  const dir = declaredVaultDir()
  if (!dir) throw new Error(NO_VAULT)
  return dir
}

export async function loadVaultConfig(): Promise<VaultConfig> {
  const { syncConfig, searchConfig } = parseVaultConfig(
    readConfigYaml(VAULT_YML),
  )
  return { syncConfig, searchConfig }
}

/**
 * Whether this machine can sync from a vault at all. Both paths are set in
 * config, and both exist inside a vault this machine actually has. A machine
 * without one still wants everything else, so the answer is reported, never
 * thrown.
 */
export type VaultReadiness =
  | { state: 'ok'; vault: string; config: VaultConfig }
  | { state: 'missing'; detail: string }

async function readable(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

export async function vaultReadiness(): Promise<VaultReadiness> {
  const vault = declaredVaultDir()
  if (!vault) return { state: 'missing', detail: NO_VAULT }
  if (!(await readable(vault))) {
    return { state: 'missing', detail: `vault not found: ${vault}` }
  }
  const config = await loadVaultConfig()
  for (const [key, rel] of Object.entries(config)) {
    if (!(await readable(join(vault, rel)))) {
      return { state: 'missing', detail: `${key} not found: ${rel}` }
    }
  }
  return { state: 'ok', vault, config }
}
