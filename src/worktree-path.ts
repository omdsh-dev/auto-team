import paths from 'node:path'

import type { FileSystem } from '@deepseek-ai/dsh-fs'

function absoluteFilePath(args: unknown): string | undefined {
  if (args === null || typeof args !== 'object' || !('file_path' in args)) {
    return undefined
  }
  const { file_path: path } = args
  if (typeof path !== 'string' || !paths.isAbsolute(path)) {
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

async function insideWorktree(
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

export { absoluteFilePath, insideWorktree }
