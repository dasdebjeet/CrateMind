# Recovering a cleaned-up feature branch

CrateMind stores a permanent recovery ref for each eligible merged feature branch. It prefers an annotated Git tag and falls back to an archive branch when GitHub blocks creation of a tag ref.

## Restore using GitHub Actions

1. Open **Actions → Recoverable branch lifecycle**.
2. Select **Run workflow** on the development branch.
3. Choose restore.
4. Enter the original branch name exactly, such as feature/undo-moves.
5. Type yes in the confirmation field and run the workflow.

The workflow verifies the archive/<original-branch> recovery ref (tag or archive branch), refuses to overwrite an existing branch, recreates the original branch at the archived commit SHA, and updates docs/BRANCH_CLEANUP.md.

## Restore from a local clone

    git fetch origin --tags
    git switch --create feature/undo-moves archive/feature/undo-moves
    git push origin feature/undo-moves

Replace the example branch with the exact original name.

## Recovery guarantees and limits

- The archive tag points to the exact feature-branch commit recorded on the merged PR.
- The original branch is retained for at least 30 minutes after archiving. Cleanup checks run every 30 minutes, so deletion occurs on the first successful scheduled run after the grace period expires.
- Deletion is blocked if the archive SHA differs, the source branch moved, or the source branch has moved since the merged PR.
- Archive tags and archive branches are excluded from automatic deletion.
- Recovery restores the archived commit only; it cannot recover uncommitted local files or commits made after the archived SHA.


## Automation activation note

The merge-event archive handler becomes active as soon as this workflow is merged into development. GitHub runs scheduled workflows only from the repository's default branch, so the 30-minute cleanup and manual workflow-dispatch controls become available after this workflow is promoted to the default branch (currently main) through the normal reviewed PR process. Until then, no scheduled deletion occurs.

A restored branch is marked Restored and is excluded from subsequent automatic cleanup runs. The deletion timestamp remains in the lifecycle register as an audit record.
