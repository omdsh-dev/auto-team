import { createHash, randomUUID } from 'node:crypto'
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'

interface SessionIdentity {
  readonly id: string
  readonly session: object
}

/** Use the public profileContext.dir when hosted by the DSH profile launcher. */
function getAutoTeamSettingsDirectory(profile: unknown): string | undefined {
  if (
    typeof profile !== 'object'
    || profile === null
    || !('dir' in profile)
    || typeof profile.dir !== 'string'
    || !path.isAbsolute(profile.dir)
  ) {
    return undefined
  }
  return path.join(profile.dir, 'auto-team', 'sessions')
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

function settingsFilePath(dir: string, id: string): string {
  const key = createHash('sha256').update(id).digest('hex')
  return path.join(dir, `${key}.json`)
}

interface SettingsStore<Value> {
  get: (root: SessionIdentity) => Value
  set: (root: SessionIdentity, value: Value) => void
}

/**
 * Cache by live instance; the durable namespace uses the stable session
 * identity.
 */
function createSettingsStore<Value>(
  directory: string | undefined,
  defaults: Value,
  parse: (data: unknown) => Value | undefined,
): SettingsStore<Value> {
  const cache = new WeakMap<object, Value>()
  return {
    get(root) {
      const cached = cache.get(root.session)
      if (cached !== undefined) {
        return cached
      }
      let value = defaults
      if (directory !== undefined) {
        try {
          const stored: unknown = JSON.parse(
            readFileSync(settingsFilePath(directory, root.id), 'utf8'),
          )
          const decoded = parse(stored)
          if (decoded === undefined) {
            throw new Error('Invalid Auto Team session settings')
          }
          value = decoded
        } catch (error) {
          if (!isMissingFileError(error)) {
            throw error
          }
        }
      }
      cache.set(root.session, value)
      return value
    },
    set(root, value) {
      if (directory !== undefined) {
        const file = settingsFilePath(directory, root.id)
        const temp = `${file}.${randomUUID()}.tmp`
        mkdirSync(directory, { recursive: true })
        try {
          writeFileSync(temp, `${JSON.stringify(value)}\n`, {
            flag: 'wx',
            mode: 0o600,
            flush: true,
          })
          renameSync(temp, file)
        } catch (error) {
          rmSync(temp, { force: true })
          throw error
        }
      }
      cache.set(root.session, value)
    },
  }
}

export { createSettingsStore, getAutoTeamSettingsDirectory }
