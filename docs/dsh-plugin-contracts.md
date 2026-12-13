# Auto Team host contract

This is the maintainer contract for the native-execution rewrite. The
[approved plan](plans/native-execution/README.md) owns R1–R6; the
[architecture](plans/native-execution/design/architecture.md) and [execution
rules](plans/native-execution/design/execution.md) identify the upstream seams.
The [English](../README.md) and [Chinese](../README.zh.md) guides own user
operation and migration steps. None of these documents is a runtime test report.

## Entry and ownership

- `@oh-my-dsh/auto-team` is an ESM Cordis **function plugin** with a host entry and an optional Web client face.
  Its namespace exposes the named exports `name` (`auto-team`), `inject`,
  Schemastery `Config`, and `apply`. No default export: Loader can unwrap a
  default instead of using the namespace. The host entry registers no custom tool or command. The Web face contributes to `conversation.session.header.actions`; it does not replace any native header actions.
- The entry owns Loader assembly and fiber-scoped registrations. The execution
  policy owns the shared live decision for prompt and tool execution. DSH owns
  team membership and delegation, messages and progress, native goal state and
  continuation, permissions/approvals, and the official worktree lifecycle.
- The only configuration field is the startup diagnostic `message` (string).
  The shipped bundle sets it to `auto-team loaded`. It is not an activation
  switch. There are no scores, team/solo decisions, report agents, independent
  goal rounds, task scheduling rules, or Git tuning parameters.
- Dispose the prompt section, guard and dispatch listener with the owning fiber.
  Disposal stops new plugin contributions but does not undo an approved write,
  terminate DSH agents, migrate durable state, or clean up any Git resources.
  DSH may log the assembled system prompt; the plugin owns no separate store
  and never edits or deletes session history.

## Dependencies

The selected profile supplies the live services in the plugin's Cordis scope.
Keep runtime APIs host-owned; use the published registry packages/declarations
and the local lockfile for development. Declare used required services in
`inject`; probe any intentionally optional service via Cordis rather than
assuming it has been mounted. Do not bundle a second provider, reach into the
host installation, use local checkout links, or start worktree services from
inside Auto Team.

| Service | Host package | Use |
| --- | --- | --- |
| `agentTeams` | `@deepseek-ai/dsh-agent-team` | Read whether team mode is enabled for the live root. |
| `goals` | `@deepseek-ai/dsh-goal` | Read the root's goal phase and activation. |
| `subagents` | `@deepseek-ai/dsh-subagent` | Establish live local root and member identity. |
| `systemPrompt` | `@deepseek-ai/dsh-system-prompt` | Register a dynamic role section. |
| `tools` | `@deepseek-ai/dsh-tools` | Register a synchronous execution guard; use the public dispatch seam for async checks. |
| `sessionProjections` | `@deepseek-ai/dsh-session-projection` | Read the exact session's native `worktree` projection. |
| `workingDirectory` | `@deepseek-ai/dsh-working-directory` | Read the session's effective cwd. |
| `fs` | `@deepseek-ai/dsh-fs` | Verify the checkout and target in the host's file provider. |

Cordis and Schemastery are shared runtime dependencies from the host. The
[manifest](../package.json) is authoritative for declared dependencies and
versions. The official `worktree` and `tool-worktree` composition must be
available to the execution agent for Git work; Auto Team observes its projection
and does not need to command its service. Use any worktree type through a
published package export, not private module paths or a second projection
registration. A missing required provider can prevent activation entirely;
that is not isolation. If the plugin is active and a known execution agent cannot
prove its workspace, the supported writes fail closed.

## Live decision and write dispatch

1. Read the explicit local Agent from the prompt context or `exec.agent`.
   Resolve its current host-recognized root with `ctx.subagents.rootOf(agent)`.
   Object identity with that root signifies Lead; otherwise the host must
   establish that it is a local member of the same live root. Do not infer role
   from task ownership, display names, fork lineage, cached creation events or
   remote branches.
2. The exact root must have `ctx.agentTeams.isEnabled(root)` and a current
   `ctx.goals.get(root)` result with `phase === 'active'` and
   `activation === 'armed'`. Team availability is not team enablement, and
   enablement does not require a roster. Missing or inactive prerequisites
   contribute no role policy. Let DSH handle resume, activation, round limits
   and the terminal goal state.
3. `ctx.systemPrompt.section` computes one role section as the prompt is
   assembled. Lead coordinates and accepts work. Local execution agents create
   and verify their own worktree before writing. Return no section text when
   inapplicable. Neither a prior prompt nor a message authorizes a write. The
   next evaluation sees new facts; old session history or in-flight requests
   are not forcibly rewritten or withdrawn.
4. `ctx.tools.guard` evaluates the same policy synchronously for native
   `write` and `edit`. Except for candidate guidance paths, reject an applicable
   Lead or a known execution agent without valid workspace evidence. A passing guard only advances the native
   tool pipeline; it does not confer permission. In the public `tools/execute`
   dispatch, reject failed path checks before the original body; delegate with
   `next()` only on the permitted or inapplicable path. Do not alter tool
   inputs, reverse a guard denial, or replace native approval decisions.
5. Read `ctx.sessionProjections.snapshot(agent.session, ['worktree'])` and
   `ctx.workingDirectory.get(agent.session)`. Require a single matching
   `owned: true` worktree entry for that session and its current cwd. A fork's
   inherited record, a parent's checkout passed as cwd, a normal Git directory
   or entering an existing worktree is not ownership. The projection alone is
   not proof of a current checkout or of permissions.
6. Exempt the effective cwd’s top-level `AGENTS.md` and files under its
   `.agents/`, excluding `.agents/worktrees/`. The synchronous guard only
   identifies candidates; dispatch uses the original path and the native FS
   to verify that the resolved target is the expected in-scope path and the
   cwd is still current. Native permissions and approvals are unchanged.
7. For writes outside that exception, require an absolute `file_path`. Use the same host `ctx.fs` provider's
   `resolve`, `processPath`, `lstat` and `contains` to check that the recorded
   checkout is still the same directory, its `.git` file is present without
   following a replacement link, and the target is inside the checkout. The
   `.git` marker itself is not writable through the protected tools. Do not
   compare display string prefixes or parse opaque target keys. Recheck live
   evidence around asynchronous path verification; cancellation or a changed
   proof must not allow that dispatch to reach the write body.

The only write guarantee is scoped to those two native tool execution paths.
It does not cover shell, terminals, arbitrary programmatic execution, other
write entry points, Git metadata, or a link replaced after validation. Its
policy is additive to the host's sandbox, never a substitute for it. Worktree
creation is an organizational boundary even where process isolation is absent.
If official creation is unavailable or resume leaves cwd at the original
project, do not use the shared directory as a fallback for an execution agent.
Use read-only work or a separately verified manual native Workspace when
appropriate. See the [Git version and platform notes](plans/native-execution/research-git.md).

## Manifest and compatibility

The manifest declares `dsh.manifestVersion: 1` and
`engines.dsh: >=0.3.0-rc.1 <0.4.0`. Development uses DSH `0.3.0-rc.1` and
Node `^24.22.3 || >=26.13.1`. Import slot types and augment the locale namespace
through `@deepseek-ai/dsh-client-ui-slots/client`. The host supplies React 19.
Use `enter_worktree` with a new name and explicit local base for creation.
The default `apply_patch` exposure does not change the two-tool write guard.
Verify runtime behavior separately for each provider and platform.

Auto Team still guards only native `write` and `edit`; DSH `apply_patch` is a
separate write path and is outside that guard.

The retained manifest description/keywords and script names are identity and
workflow metadata, not a specification for restoring retired behavior. The
rewrite has no host patch and requires no consumer install-time build. Do not
change R6-protected fields to reconcile older registry fallback copy.

## Bundle composition

The baseline profile supplies the native services and the official worktree
composition. Auto Team's [shipped patch](../cordis.patch.yml) inserts exactly
one row, `id: auto-team`, resolving `name: '@oh-my-dsh/auto-team'` with
`config.message: auto-team loaded`. It does not enable team mode, create a goal,
insert privileged providers, or modify the host. Use existing provider rows
without inserting duplicates. Confirm the effective row in the selected profile,
not just the package installation. For a profile-local id override, review the
complete effective `config`; an id-targeted override replaces that value
rather than deep-merging it. Keep credentials out of profile patches.

## Web parallelism advisory

The optional Web client lives in the session-scoped `conversation.session.header.actions`
slot, after native title-adjacent actions. Its non-modal popover uses the browser
top layer to avoid the title row’s clipping and anchors to its invoking button. The host registers an owner-only
pair of exact routes under `/api/auto-team/parallelism/` when the official
Connection is available; headless profiles do not depend on it. Requests
identify an exact live local root, with no fallback to the active session.

Settings default to off, lower 0 and upper 8 per root session. The optional
public `profileContext.dir` locates a plugin-owned `auto-team/sessions/`
sidecar directory. Each hashed root session ID has its own atomically updated
file; no native log or model surface is modified. Without a profile directory
the store is in memory. A new root or fork starts with defaults.
The live count follows the native Agent Registry and root relationship rather
than the total number of agents shown by session history. Dragging previews the bounds locally; releasing the slider or adjusting it
with the keyboard applies the bounds automatically. The public Agent `inject` API
sends a neutral reminder into the next model context. During `wait_agent`, the
dispatch wrapper checks for advice every 100 ms. If triggered, it aborts only
the active wait through its composed signal. Natural successful completion also
checks once, as do successful `read`, `write`, and `edit` calls. The reminder never discloses that
bounds exist and never replaces native tool output. The same root settings hold a separate write-restriction switch, off by
default. Previously saved preferences are preserved. It gates the native tool guard and dispatch checks and removes the
corresponding mandatory prompt text when off; it never changes DSH permissions.

At `agent/turn-stopping`, the same advisory, Team and active/armed goal gates
apply independently of the bounds. With a running local descendant, an empty
next-step and next-turn inbox and no cancellation, the Lead receives `steer`
once per turn at most. The host rechecks the inbox before closing the turn. This
hook never schedules follow-ups or changes goal state.

## Display metadata and icon

The package exposes `./locale/en.json`, `./locale/zh.json` and `./icon`.
The locale files use `meta.title` and `meta.description` for Plugin Manager;
they are package-display metadata, not browser runtime dictionaries. The icon is
an original, self-contained SVG (one branch splitting into two checkouts) under
this repository's [BSD 3-Clause license](../LICENSE). The manifest `files`
includes all three resources. Verify both locales and the icon in the consuming
host rather than inferring UI rendering from exports alone.

## Verification and delivery

Use the repo's Node/pnpm versions. The [CI gate](../.github/workflows/check.yml)
checks a frozen install, formatting, lint, build and tests. The intended local
artifact is a **prebuilt tarball**; compare its entries with the package's
exports and files list, including `lib/index.js`, `lib/index.d.ts`, the patch,
locale assets and icon. A local tarball or registry metadata is not a publication.

| Requirement | Evidence to obtain |
| --- | --- |
| R1 | Review the new graph and build it using this repository's dependencies, without old implementation or a host patch. |
| R2 | Observe the live root with a team but no members, then test inactive, pause/resume, restart/fork and independent roots. |
| R3 | Observe native delegation, progress and goal lifecycle with no plugin-owned changes or retired registrations. |
| R4 | Exercise Lead denial, two independent local worktrees and real target-path checks, including cross-worktree paths, Windows links and changing in-flight evidence. |
| R5 | Prove official creation and no shared-directory fallback or unauthorized Git changes; check native archive behavior separately. |
| R6 | Inspect the effective row and rendered resources, verify type/runtime entries and uninstall/reinstall, and preserve data in an isolated upgrade/rollback. |

Use the [acceptance checklist](plans/native-execution/acceptance.md) for the
complete matrix. Core acceptance needs a real Loader/profile, a disposable Git
repo and authorized execution tools; check Windows explicitly and do not claim
another platform without evidence. Preserve a minimal automated success path
within the plan's test budget and use temporary reproductions for the full
matrix until stability. Report actual commands, host versions, permissions,
observations and gaps. Never modify user profiles, publish, or turn a skipped
verification into a pass.
