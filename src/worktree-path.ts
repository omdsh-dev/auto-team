import paths from 'node:path'

import type { FileSystem } from '@deepseek-ai/dsh-fs'

function getToolFilePath(args: unknown): string | undefined {
  if (args === null || typeof args !== 'object' || !('file_path' in args)) {
    return undefined
  }
  const { file_path: path } = args
  if (typeof path === 'string' && path.trim() !== '') {
    return path
  }
  return undefined
}

function absoluteFilePath(args: unknown): string | undefined {
  const path = getToolFilePath(args)
  if (path === undefined || !paths.isAbsolute(path)) {
    return undefined
  }
  if (
    process.platform === 'win32'
    && paths.win32.parse(path).root.length <= 1
  ) {
    return undefined
  }
  return path
}

async function isPathInsideWorktree(
  fs: FileSystem,
  file: string,
  options: { cwd: string; signal: AbortSignal },
): Promise<boolean> {
  const { cwd, signal } = options
  const [root, marker, target] = await Promise.all([
    fs.resolve(cwd, options),
    fs.resolve('.git', options),
    fs.resolve(file, options),
  ])
  if (
    paths.relative(cwd, fs.processPath(root)) !== ''
    || !fs.contains(root, target)
    || !fs.contains(root, marker)
    || fs.contains(marker, target)
  ) {
    return false
  }
  const [directory, gitLink] = await Promise.all([
    fs.lstat(cwd, options, signal),
    fs.lstat('.git', options, signal),
  ])
  return (
    directory?.type === 'directory'
    && gitLink?.type === 'file'
    && !fs.contains(target, root)
  )
}

function getInstructionFilePath(
  cwd: string,
  file: string | undefined,
): string | undefined {
  if (file === undefined) {
    return undefined
  }
  const { root } = paths.parse(file)
  if (
    process.platform === 'win32'
    && root !== ''
    && (root.length <= 1 || !paths.isAbsolute(file))
  ) {
    return undefined
  }
  // Match path components, not prefixes. Native linked checkouts are not instructions.
  const target = paths.resolve(cwd, file)
  const parts = paths.relative(cwd, target).split(paths.sep)
  if (
    process.platform === 'win32'
    && parts.some((part) => /[ .:]$|:/u.test(part))
  ) {
    return undefined
  }
  const [first, second] = parts.map((part) => {
    if (process.platform === 'win32') {
      return part.toLowerCase()
    }
    return part
  })
  if (parts.length === 1) {
    const instructions = paths.join(cwd, 'AGENTS.md')
    if (paths.relative(instructions, target) === '') {
      return target
    }
  }
  if (first === '.agents' && second !== undefined && second !== 'worktrees') {
    return target
  }
  return undefined
}

async function resolvesToInstruction(
  fs: FileSystem,
  { rawPath, candidate }: { rawPath: string; candidate: string },
  options: { cwd: string; signal: AbortSignal },
): Promise<boolean> {
  try {
    const [root, target] = await Promise.all([
      fs.resolve(options.cwd, options),
      fs.resolve(rawPath, options),
    ])
    return (
      paths.relative(options.cwd, fs.processPath(root)) === ''
      && fs.contains(root, target)
      && paths.relative(candidate, fs.processPath(target)) === ''
    )
  } catch {
    return false
  }
}

export {
  absoluteFilePath,
  getToolFilePath,
  isPathInsideWorktree,
  getInstructionFilePath,
  resolvesToInstruction,
}
