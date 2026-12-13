# Auto Team

[简体中文](README.zh.md)

Auto Team is a host plugin for DeepSeek Harness (DSH). It helps a Lead coordinate
parallel implementation **after you enable native Agent Teams and set an active
goal**. The Lead keeps the main checkout; local execution agents work in separate
DSH-created Git worktrees. DSH still owns delegation, conversations, progress,
and the goal lifecycle. Auto Team adds a Web composer-dock control, but no separate tools or scheduler.

## Set up an isolated profile

- Use a local Git repository and a DSH profile with native Agent Teams,
  subagents and goals. Compose DSH's official Git worktree provider and worktree
  tool before Auto Team; installing Auto Team does not enable them. Use one
  official composition, not duplicate worktree rows.
- The manifest declares DSH `>=0.2.2-rc.5 <0.3.0`. **The acceptance baseline
  is `0.2.2-rc.5`**, not every release admitted by that range. The worktree
  tool names and sandbox behavior below are based on the
  [version comparison](docs/plans/native-execution/research-git.md). This guide
  does not certify any release/platform combination as runtime-tested.
- To build a local tarball, use Node.js `>=24.9.0` and pnpm `11.28.5`:

  ```sh
  pnpm install --frozen-lockfile
  pnpm run build
  pnpm pack --pack-destination "<existing temporary directory>"
  ```

Use the selected host's plugin manager to add that **local tarball** to a
separate development profile under a temporary DSH home. Confirm the exact CLI
with that host's help. For hosts with the following profile CLI, keep
`--profile` before forwarded package-manager arguments:

```sh
dsh plugin --profile "<isolated profile>" add "<absolute tarball path>"
dsh --profile "<isolated profile>" --dump-config
```

In the effective configuration, check for the required native providers and the
`auto-team` row loading `@oh-my-dsh/auto-team`. Its sole setting is
`message` (string), a startup diagnostic. The shipped bundle supplies
`auto-team loaded`; this message neither switches on the team nor proves that
the write checks apply. If the release or provider combination is not compatible,
stop rather than bypassing the compatibility check. These instructions do not
install to a live profile or imply that a new version is available on npm.

## Run a goal

1. **Enable Agent Teams in the local root session, then set a goal** using
   DSH's native controls. No members are required yet. The goal must be active
   and armed for execution. If DSH retains an active goal after a resume or fork
   but disarms it, explicitly continue it through DSH; Auto Team does not rearm
   it. Pausing, blocking or finishing the goal, or turning the team off, ends
   the assistance at the next evaluation. A request already assembled or in
   flight is not necessarily withdrawn.
2. **Lead:** Keep the main checkout. Delegate independent work through DSH;
   specify a deliverable, a local base commit and acceptance criteria so each
   agent can verify its own result. Review and coordinate integration instead
   of implementing directly while the policy applies. No split is required if
   the work cannot be delegated independently.
3. **Execution agent:** In your own local session, create a worktree using
   DSH's official tool. On `0.2.2-rc.5` use `create_worktree` with a unique
   `name` and an agreed local `from` commit. Later hosts that offer
   `enter_worktree` need the **creation** path (pass a new name and an explicit
   local `from`); entering someone else's checkout does not qualify. Verify
   the effective working directory and branch before editing. A worktree starts
   at the selected commit, so uncommitted changes in the main checkout are not
   copied. Use absolute `file_path` values for native `write` and `edit`.
4. **Handoff and cleanup:** Report the branch, commit or diff, tests and
   remaining issues through DSH. The Lead reviews and accepts the work, then
   integrates only as authorized. Auto Team does not create or remove worktrees,
   commit, merge, push, or archive. Before authorized manual cleanup or native
   session archival, stop processes using the worktree and check everything to
   retain, including untracked and ignored files. Check the official host's
   archive policy (including `retainOnArchive`) if the checkout must be kept.

## Parallelism in Web

In a local root session, select **Parallelism** at the end of the title-row actions. Hover to preview the popover next to the button, or click to keep it open. Click outside it or press Escape to dismiss it.
The number on the slider track shows how many subagents are running; the two handles set
an inclusive lower and upper bound from 0 to 8. Changes apply automatically on
drag release or keyboard adjustment. The display shows the actual
count even when it exceeds the scale. The switch defaults to off independently
for each session. In a DSH profile, settings are restored when the same session
is reopened, even after a host restart.

With the advisory enabled, native Agent Teams on, and a goal active, Auto Team
checks while the Lead’s `wait_agent` is running. If advice becomes applicable,
it ends the wait without waiting for the timeout. It also checks after successful
`read`, `write`, and `edit` calls
and after a successful wait. Advice enters the next model context through the
DSH context injector, not the tool result. It does not disclose the bounds or
automatically delegate, stop an agent, or delete Git resources.

With the same switches and goal active, if the Lead is about to finish a turn
with no pending input while local subagents are still running, Auto Team sends
one steering message per turn at most, even within the configured range. It asks
the Lead to continue independent work or wait for reports and review them. This
check leaves an ongoing wait alone and does not restart an idle session.

## What the write checks cover

In the same pop-up, **Enable write restrictions** appears below the parallelism
switch. It defaults to off for local root sessions without a saved preference
and is independent of parallelism guidance. Turning it off removes only Auto Team’s write restrictions
for that root and its subagents; native DSH permissions and approvals still apply.
The switch is saved with the other per-session settings. Files live under
`auto-team/sessions/` in the active DSH profile, separate from the native session
log. An embedded host without a DSH profile keeps settings in memory only.

The current session's working directory has two exceptions: its top-level
`AGENTS.md` and files under `.agents/`. Both the Lead and execution agents
can use native `write` / `edit` on those files without an owned worktree,
subject to DSH permissions. `.agents/worktrees/` and links to targets outside
the exception do not qualify.

For other files, the policy rejects the Lead's native `write` and `edit` calls.
For an execution agent, the same tools require a worktree created by
that session, an effective working directory that matches that checkout, and a
verified target inside it. A normal Git directory, inherited records, entering
another agent's worktree, and a path that cannot be verified do not qualify.
Native permissions and approvals still apply. Other roots are evaluated
independently; sessions that do not meet the activation criteria retain native
DSH behavior.

**This is not a security sandbox.** The promise covers only the native
`write` and `edit` execution paths checked by the plugin. It does not extend
to shells, terminals, arbitrary `run_code` or `pwsh` operations, other write
tools, Git metadata, or paths changed concurrently after validation. Do not
switch tools to bypass a rejection. On `0.2.2-rc.5`, changing the session's
current directory does not narrow the host's original `workspace-write`
root. On Windows, file-tool checks do not imply process or Git permission to
write shared worktree metadata. If you require hard isolation across all
entry points, use independently enforced writable roots and a verified host
sandbox.

If a worktree cannot be created or verified (for example, the official module is
missing, the directory is not a Git repository, a branch conflicts, permissions
are denied, or resume falls back to the project directory), keep the affected
execution agent on read-only implementation work rather than writing project
files in the shared checkout.
Resolve the native issue and recheck ownership and the working directory. If
needed, a person can prepare and verify a separate native Workspace for a
manual handoff; it does not become the existing agent's owned worktree.

## Upgrade or roll back

1. Back up the deployment configuration and note the installed package version.
   Review and remove only obsolete Auto Team options and integrations from the
   replacement configuration: score/threshold settings, report-agent names,
   plugin-specific goal round settings, and dependencies on retired tools.
   Review old host patches separately; do not apply one for this rewrite or
   blindly reverse changes that other plugins rely on.
2. First replace the old bundle with the local tarball in an isolated profile
   and inspect the effective row and native providers. Keep native team and goal
   configuration and state, session history, worktrees, branches and
   uncommitted changes. Old score records are ignored; there is no migration or
   replay. Do not remove old sessions to make the new behavior activate.
3. To return to native DSH alone, disable or remove only the Auto Team bundle
   and any profile-local Auto Team overrides. Keep the native providers and
   user data. To restore earlier plugin behavior, use only an explicitly
   approved, compatible old artifact and its saved configuration; do not copy
   obsolete options into the rewritten bundle. Recheck the effective config
   and keep worktree cleanup separate from plugin removal.

See the [host contract](docs/dsh-plugin-contracts.md) and
[acceptance checklist](docs/plans/native-execution/acceptance.md) for provider,
packaging and real-profile checks. Build and package checks alone do not prove
activation, worktree ownership, or isolation. The original Auto Team icon is
covered by the repository's [BSD 3-Clause license](LICENSE).
