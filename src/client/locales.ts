/** Locale namespace owned by the Auto Team composer control. */
const LOCALE = 'auto-team.parallelism'

const zh = {
  title: '子 Agent 并行度',
  pill: '并行度',
  toggle: '启用并行度提示',
  restrictWrites: '启用写入限制',
  restrictWritesNote: '仅控制 Auto Team；DSH 原生权限不变。',
  description: '设定提示中的并行子 Agent 数量范围，不限制原生调度。',
  lower: '下限',
  upper: '上限',
  range: '并行度范围',
  running: '运行中的子 Agent：{count}',
  loading: '正在读取会话的并行度…',
  unavailable: '当前会话的并行度暂不可用。',
  updateFailed: '保存失败，请重试。',
  saving: '正在保存…',
  apply: '保存范围',
  close: '关闭',
}

type ParallelismKey = keyof typeof zh

const en = {
  title: 'Subagent parallelism',
  pill: 'Parallelism',
  toggle: 'Enable parallelism guidance',
  restrictWrites: 'Enable write restrictions',
  restrictWritesNote:
    'Controls Auto Team only. Native DSH permissions are unchanged.',
  description:
    'Set the suggested range for concurrent subagents. This does not limit native scheduling.',
  lower: 'Lower bound',
  upper: 'Upper bound',
  range: 'Parallelism range',
  running: 'Running subagents: {count}',
  loading: 'Reading session parallelism…',
  unavailable: 'Parallelism is unavailable for this session.',
  updateFailed: 'Could not save. Please try again.',
  saving: 'Saving…',
  apply: 'Save range',
  close: 'Close',
} satisfies Record<ParallelismKey, string>

export { LOCALE, en, zh, type ParallelismKey }
