# Feature branch cleanup register

This file is the ordered queue for removing feature branches after their pull requests have been merged into `development`.

## Deletion order

| Order | Branch | PR | PR status | Branch status |
|---:|---|---:|---|---|
| 1 | `feature/foundation-scaffold` | [#1](https://github.com/dasdebjeet/CrateMind/pull/1) | Merged | Deleted |
| 2 | `feature/pages-enable` | [#2](https://github.com/dasdebjeet/CrateMind/pull/2) | Merged | Deleted |
| 3 | `feature/performance-splitting` | [#3](https://github.com/dasdebjeet/CrateMind/pull/3) | Merged | Deleted |
| 4 | `feature/rl-state-isolation` | [#4](https://github.com/dasdebjeet/CrateMind/pull/4) | Merged | Deleted |
| 5 | `feature/product-ui-docs` | [#5](https://github.com/dasdebjeet/CrateMind/pull/5) | Merged | Deleted |
| 6 | `feature/deadlock-detection` | [#7](https://github.com/dasdebjeet/CrateMind/pull/7) | Merged | Deleted |
| 7 | `feature/undo-moves` | [#10](https://github.com/dasdebjeet/CrateMind/pull/10) | Merged | Deleted |
| 8 | `feature/advanced-deadlock-detection` | [#11](https://github.com/dasdebjeet/CrateMind/pull/11) | Merged | Active |
| 9 | `feature/reference-color-theme` | [#12](https://github.com/dasdebjeet/CrateMind/pull/12) | Merged | Active |
| 10 | `feature/visible-training-and-agent-diagnostics` | [#13](https://github.com/dasdebjeet/CrateMind/pull/13) | Merged | Active |
| 11 | `feature/level-progression` | [#14](https://github.com/dasdebjeet/CrateMind/pull/14) | Merged | Active |
| 12 | `feature/fast-training-mode` | [#15](https://github.com/dasdebjeet/CrateMind/pull/15) | Open | Active |

## Cleanup rules

1. Add a feature branch here as soon as its PR is opened; keep rows in merge order.
2. `PR status` records whether the PR is Open or Merged; `Branch status` records only **Active** or **Deleted**.
3. Verify the live GitHub branch list before changing a branch to **Deleted**; absence from the list is the confirmation.
4. Delete only merged feature branches after confirming they have no unique commits needed elsewhere. Never delete `main` or `development`.
5. After deletion, change `Branch status` to **Deleted** and retain the PR link as an audit trail.
6. Do not delete an open, unmerged feature branch.

The cleanup register itself is maintained on `development`; it is not a feature branch and is not part of this deletion queue.
