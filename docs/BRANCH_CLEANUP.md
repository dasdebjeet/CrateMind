# Feature branch cleanup register

This file is the ordered queue for removing feature branches after their pull requests have been merged into `development`.

## Deletion order

| Order | Branch | PR | Status | Action |
|---:|---|---:|---|---|
| 1 | `feature/foundation-scaffold` | [#1](https://github.com/dasdebjeet/CrateMind/pull/1) | Merged | Ready to delete |
| 2 | `feature/pages-enable` | [#2](https://github.com/dasdebjeet/CrateMind/pull/2) | Merged | Ready to delete |
| 3 | `feature/performance-splitting` | [#3](https://github.com/dasdebjeet/CrateMind/pull/3) | Merged | Ready to delete |
| 4 | `feature/rl-state-isolation` | [#4](https://github.com/dasdebjeet/CrateMind/pull/4) | Merged | Ready to delete |
| 5 | `feature/product-ui-docs` | [#5](https://github.com/dasdebjeet/CrateMind/pull/5) | Merged | Ready to delete |
| 6 | `feature/deadlock-detection` | [#7](https://github.com/dasdebjeet/CrateMind/pull/7) | Merged | Ready to delete |
| 7 | `feature/undo-moves` | [#10](https://github.com/dasdebjeet/CrateMind/pull/10) | Merged | Ready to delete |
| 8 | `feature/advanced-deadlock-detection` | [#11](https://github.com/dasdebjeet/CrateMind/pull/11) | Merged | Ready to delete |
| 9 | `feature/reference-color-theme` | [#12](https://github.com/dasdebjeet/CrateMind/pull/12) | Merged | Ready to delete |
| 10 | `feature/visible-training-and-agent-diagnostics` | [#13](https://github.com/dasdebjeet/CrateMind/pull/13) | Merged | Ready to delete |
| 11 | `feature/level-progression` | [#14](https://github.com/dasdebjeet/CrateMind/pull/14) | Merged | Ready to delete |

## Cleanup rules

1. Add a feature branch here as soon as its PR is merged into `development`.
2. Keep branches in merge order (oldest first) so the cleanup queue is deterministic.
3. Before deletion, confirm the PR is merged and the branch has no unique commits needed elsewhere.
4. Delete only feature branches listed as ready. Never delete `main` or `development`.
5. After deletion, change the row to **Deleted** and retain the PR link as an audit trail.
6. Do not delete an open, unmerged, or still-active feature branch.

The cleanup register itself is maintained on `development`; it is not a feature branch and is not part of this deletion queue.
