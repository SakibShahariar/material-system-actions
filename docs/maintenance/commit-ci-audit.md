# Commit CI Audit Ledger

Persistent repository-specific record of commit-level CI checks and red-cross investigations.

## How to use this ledger

1. Read this file before auditing commit checks.
2. Check only commits newer than the checkpoint, plus older **red**, **pending**, or explicitly unresolved entries.
3. Record exact commit SHAs and observed results; never infer from missing badges or empty API responses.
4. Preserve failures and append diagnosis, fix, rerun, and final-outcome evidence.
5. Advance the checkpoint only after reviewing the range; carry unresolved entries forward.

## Result meanings

| Result | Meaning |
|---|---|
| **green** | Completed successful check/run directly observed. |
| **red** | Completed failing check/run directly observed. |
| **pending** | Check/run exists but is unfinished. |
| **unavailable** | Available evidence did not expose a result; not a pass or failure. |
| **not applicable** | Workflow configuration confirms no relevant check is triggered. |

## Checkpoint

- Repository: `SakibShahariar/material-system-actions`
- Default branch: `main`
- Checkpoint SHA: `5f630396abfa32ed2a8712927c0adfed77d8c232`
- Initialized: 2026-11-02
- Baseline: latest branch tip queried through combined commit-status endpoint; empty status list recorded as **unavailable**, not green/red. Older history was not retroactively audited during setup.
- Last audited: 2026-12-28 incremental audit through `5f630396abfa32ed2a8712927c0adfed77d8c232` (80 commits after `220a08f612b0ed9d07555d8d66a279a8f7e23e9a`: 15 green, 65 red; all 80 had completed push workflows).
- Next session: review commits after this checkpoint; carry forward the unavailable entries `d63b594705f9f9ff30698dcf071a2b2ac6bbd1ed` and `a05f58c458ba200a632edf144003e2193e13ae93` until run evidence exists; investigate any older red/pending commit specifically identified by the owner.

## Initial baseline

| Commit SHA | Subject | CI result | Checked | Follow-up |
|---|---|---|---|---|
| `0b3ee9538fbfbe59f349ce2e2050421b71125305` | Default-branch tip at ledger initialization | unavailable | 2026-11-02 | Combined status lookup returned no entries. Revisit if new run or visible failure evidence appears. |

## Red-cross investigation log

No red result was confirmed from the status data retrieved during setup.

### Failure record template

- Commit SHA:
- Commit subject:
- First observed (date):
- Workflow / run URL:
- Failed job / step:
- Failure summary:
- Classification: regression / pre-existing / inconclusive
- Fix commit(s):
- Rerun attempt(s) and result:
- Final verified outcome:
- Remaining follow-up:

## Session history

| Date | Reviewed range / checkpoint | Result summary |
|---|---|---|
| 2026-11-02 | Initial checkpoint: `0b3ee9538fbfbe59f349ce2e2050421b71125305` | Latest commit queried; empty status response recorded as unavailable. Earlier history not retroactively audited. |



## 2026-11-06 incremental audit

Reviewed every commit after the prior checkpoint `0b3ee9538fbfbe59f349ce2e2050421b71125305` through `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81`: 51 commits, each with an observed completed push workflow. Results: 37 green and 14 red. All 14 red runs and their job logs were inspected; the later corrective commits listed below have green runs. The historical red records remain red and are not rewritten as green. The latest corrective commit `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81` passed run [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934), including all 69 Node tests, strict schema compilation, package creation, and archive validation.

| Failed commit SHA | Subject | Failed run / step | Diagnosis | Corrective commit and observed green run |
|---|---|---|---|---|
| `4a462acff5d731b0b1dd3333afa0f9afccae5abe` | `fix(packaging): validate inputs and emit SHA-256 checksum (#85, #86)` | [41497442637](https://github.com/SakibShahariar/material-system-actions/actions/runs/41497442637), archive validation | ZIP output was structurally invalid. | `3b19c6dde30cb8e5e2abdd90d8f08f008c720b85` removes the empty archive placeholder; [41497518965](https://github.com/SakibShahariar/material-system-actions/actions/runs/41497518965) passed. |
| `d774409eae2f78a33c676ce2b2741e5272f01cbe` | `test(packaging): cover preflight and checksum output (#85, #86)` | [41497466037](https://github.com/SakibShahariar/material-system-actions/actions/runs/41497466037), archive validation | Same invalid ZIP placeholder failure. | `3b19c6dde30cb8e5e2abdd90d8f08f008c720b85`; [41497518965](https://github.com/SakibShahariar/material-system-actions/actions/runs/41497518965) and [41497593034](https://github.com/SakibShahariar/material-system-actions/actions/runs/41497593034) passed. |
| `12a3a5bc5fbd39aa58ccd94abbba26a69e917143` | `fix(theme): support short and alpha hex colors (#78)` | [41498055877](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498055877), theme color test | Test expected an eight-digit hex string, while implementation correctly returned equivalent RGBA; follow-up preserved opaque hex values where possible. | `aeba98775cd4ce4c7cec9ac84fbef41dadfde524`; [41498084609](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498084609) passed. |
| `23236ad3ca4adf7ec4d0614070915c8796a6c385` | `test(custom-actions): cover hostile configuration limits (#71)` | [41498670844](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498670844), custom-action validation test | Invalid icon fixture did not exercise the intended length boundary. | `c9a7b8a92ba2345eb8c15ffec2c6d43a4c225293` corrects the fixture; [41498780033](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498780033) passed. |
| `3b3e8b291f64003c9d8241c684de089e20bab2d4` | `chore(metadata): add issue tracker link (#69)` | [41498734798](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498734798), custom-action validation test | Inherited the same invalid icon-length fixture failure; metadata change was unrelated. | `c9a7b8a92ba2345eb8c15ffec2c6d43a4c225293`; [41498780033](https://github.com/SakibShahariar/material-system-actions/actions/runs/41498780033) passed. |
| `d4653830d8dee86afae674bbda28d8558e67bd81` | `fix(ui): unify focus and pressed-state timing (#73)` | [41499802566](https://github.com/SakibShahariar/material-system-actions/actions/runs/41499802566), accessibility test | Source assertion used an incorrectly escaped regex for the pressed-timeout property. | `ce50cf02dcbf42be093d07c477eae3c642bc346f` corrected the shared timing contract test; [41499853725](https://github.com/SakibShahariar/material-system-actions/actions/runs/41499853725) passed. |
| `b96d25125ac2a0e34416688e075bd07308cd85f4` | `fix(packaging): make extension archives reproducible (#84)` | [41500501588](https://github.com/SakibShahariar/material-system-actions/actions/runs/41500501588), relative-output archive validation | ZIP validation reported an invalid temporary archive. Exact initiating cause is inconclusive from the available job output; do not overstate the diagnosis. | Subsequent packaging commit `1751ca5bc03e9911eb5e9868fd5f0bb0f9a0324a` passed [41500687967](https://github.com/SakibShahariar/material-system-actions/actions/runs/41500687967); later packaging runs also passed. |
| `82a33a5f29d000651ab6b3ba8f6a917914cda2ae` | `feat(switch-user): confirm before session activation (#83)` | [41501606994](https://github.com/SakibShahariar/material-system-actions/actions/runs/41501606994), switch-user test | Test expected `destructive: false`; implementation marked switch-user actions destructive to route them through confirmation. | `bfce2ab38c3523854e08c4fac03d1ac732149d4d` updated the test expectation; [41502086539](https://github.com/SakibShahariar/material-system-actions/actions/runs/41502086539) passed. |
| `2946bb6ebc42f3c298fbbd3850d51e447fe8bb07` | `feat(ui): show recovery state when all actions are hidden (#35)` | [41502518075](https://github.com/SakibShahariar/material-system-actions/actions/runs/41502518075), accessibility test | Test expected the old `allHidden:` source shape after implementation had changed to a computed `const allHidden`. | `10fedbd1b38148ff39f35a17c726e5d52333b8c0` corrected the assertion; [41502541623](https://github.com/SakibShahariar/material-system-actions/actions/runs/41502541623) passed. |
| `c6cef2f9084381e437990c7f32bc39015fcc5464` | `fix(actions): clean up subprocess wait tracking on disable (#54)` | [41505371119](https://github.com/SakibShahariar/material-system-actions/actions/runs/41505371119), process lifecycle contract test | Test asserted the old cancellation call location in `process.js`; lifecycle tracking had been extracted to its own tracker module. | `58b768982f10a668dd0596fe06892bac1ac65bef` added tracker-focused contract coverage; [41505561058](https://github.com/SakibShahariar/material-system-actions/actions/runs/41505561058) passed. |
| `8417abb31542f22e2fdd5d7c74cbe3b509b7acea` | `fix(a11y): respect reduced motion in sheet transitions (#34)` | [41505769127](https://github.com/SakibShahariar/material-system-actions/actions/runs/41505769127), accessibility test | Test expected the old literal duration interpolation instead of the computed reduced-motion-aware `stateDuration`. | `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81` corrected the assertion; [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934) passed. |
| `fc9bb8b70f3192a7935a82f130dc5261a0565c1e` | `docs: define issue triage categories` | [41573430196](https://github.com/SakibShahariar/material-system-actions/actions/runs/41573430196), accessibility test | Inherited the same stale reduced-motion duration assertion; documentation change was unrelated. | `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81`; [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934) passed. |
| `7c46e88cfbd16d4114f2895ec3171b6c345805e3` | `docs(agents): define administrative commit hygiene` | [41598011564](https://github.com/SakibShahariar/material-system-actions/actions/runs/41598011564), accessibility test | Inherited the same stale reduced-motion duration assertion; documentation change was unrelated. | `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81`; [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934) passed. |
| `32405789216b249df0d9b877d7ac4f346f488e52` | `docs(agents): clarify acceptance criteria evidence` | [41864139558](https://github.com/SakibShahariar/material-system-actions/actions/runs/41864139558), accessibility test | Inherited the same stale reduced-motion duration assertion; documentation change was unrelated. | `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81`; [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934) passed. |

- Corrective commit for the repeated reduced-motion assertion: `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81`; exact run [42200133934](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200133934) completed successfully.
- Audit checkpoint advanced to `d5f8bd9520018b9a93ed5dca93a6ed366fcd2b81` after all 51 commits and their workflow results were reviewed.
- Remaining runtime limitation: no live GNOME Shell / Orca session was available in this maintenance environment.


## 2026-11-06 structured layout metadata CI follow-up

Two consecutive commits for issue #89 were checked and both failed at the JavaScript syntax step because the new Preferences metadata import contained a literal escaped newline between import statements. This is a source syntax defect introduced by the metadata integration, not an environment failure. The next corrective commit replaces that literal sequence with a real line break. Both failed runs are preserved as red; the corrective commit's CI must pass before the metadata work is considered verified.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Classification / follow-up |
|---|---|---|---|---|---|
| `e29b9887e8da4fb72e8188c251d85f7be654d6be` | `feat(layouts): centralize structured layout metadata (#89)` | red | [42200578522](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200578522) | Validate JavaScript syntax | Literal escaped newline in the new Preferences import. The commit also initially omitted the metadata module and had escaped README row separators; those were addressed in the following correction. |
| `c668d1fd523d67d45a42093bfdde355eb3f7a1f6` | `fix(layouts): add shared metadata source and repair catalog (#89)` | red | [42200713785](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200713785) | Validate JavaScript syntax | Same uncorrected Preferences import escape; corrected in the next commit. |

- Corrective change: replace the literal `\\n` between import statements in `prefs.js` with an actual newline.
- Corrective commit and final CI result: pending.


## 2026-11-06 structured layout metadata verification

Reviewed the three commits after the previous checkpoint through `37c8ee19d31aa2dea1ffbcee617759ac90cf299c`. Both initial metadata commits failed JavaScript syntax validation due a literal escaped newline in the Preferences import; the final corrective commit fixed the import and passed the complete workflow. The two failed runs remain recorded as red.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `e29b9887e8da4fb72e8188c251d85f7be654d6be` | `feat(layouts): centralize structured layout metadata (#89)` | red | [42200578522](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200578522) | Literal escaped newline in `prefs.js` import; initial commit also omitted `metadata.js` and used literal README separators. |
| `c668d1fd523d67d45a42093bfdde355eb3f7a1f6` | `fix(layouts): add shared metadata source and repair catalog (#89)` | red | [42200713785](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200713785) | Same escaped newline remained in `prefs.js`; fixed in the next commit. |
| `37c8ee19d31aa2dea1ffbcee617759ac90cf299c` | `fix(prefs): separate layout metadata import statement (#89)` | green | [42200836907](https://github.com/SakibShahariar/material-system-actions/actions/runs/42200836907) | JavaScript syntax, Node tests, strict schema compilation, archive build, and archive validation all passed. |

Issue #89 was re-fetched after its implementation evidence was added, then closed as completed. Live GNOME visual validation is not part of this metadata issue's acceptance criteria.


## 2026-11-06 grouped reset controls verification

Reviewed the commit after the prior checkpoint. Issue #67's grouped reset implementation uses `Gio.Settings.reset()` for schema-defined defaults and passed all 78 Node tests, strict schema compilation, syntax checks, package build, and archive validation.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `e1440d99a3c264918cc7085875b11caa04812c77` | `feat(prefs): add grouped reset-to-defaults controls (#67)` | green | [42201104316](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201104316) | Category B; live GTK/libadwaita reset-dialog and control-refresh checks remain open in issue #67. |


## 2026-11-06 D-Bus status implementation verification

Reviewed the commit after the previous checkpoint. The new read-only `GetStatus()` method is documented as returning version, effective layout ID, and preview state; the source-level D-Bus contract tests and full CI run passed. Live session-bus introspection remains an issue-level Category B check.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `c5b133ca4e937473f1ea54daaf75918a65b75c03` | `feat(dbus): expose extension status to integrations (#87)` | green | [42201381119](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201381119) | Category B; live GetStatus calls in closed/open/preview states remain pending in issue #87. |


## 2026-11-06 live testing guide CI follow-up

The initial documentation commit for issue #63 passed syntax validation but failed one new documentation test: the test looked for every version number as a literal substring, while the guide correctly documented the contiguous declared range `45–51`. The guide's range is consistent with `metadata.json`; the test is being corrected to compare each declared version numerically against the documented range. This is a test assertion defect, not a runtime failure.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `a8d49dce0e39e79bac07dd45050f65e329cfdc3c` | `docs: add live GNOME testing guide (#63)` | red | [42201552997](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201552997) | `node --test tests/*.test.mjs` | Version-range test incorrectly expected literal `46` in `45–51`; corrected in the next commit. |

- Corrective test commit and final CI result: pending.


The first correction attempt `950d10fd7e0232ddef5b6c6bde21cd713d607a64` also failed the same documentation test because its regular expression was over-escaped. The next test revision avoids escaped Markdown delimiters and compares the numeric range on the guide's compatibility line with the actual `metadata.json` versions.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `950d10fd7e0232ddef5b6c6bde21cd713d607a64` | `test(docs): validate declared Shell version range (#63)` | red | [42201628643](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201628643) | `node --test tests/*.test.mjs` | The replacement regex was over-escaped and did not match the valid `45–51` range; corrected with numeric range parsing. |

- Corrective commit and final CI result: pending.


## 2026-11-06 live GNOME guide verification

Reviewed the three commits after the previous checkpoint. The initial guide and first test correction had red test runs caused by documentation-test assertion mistakes; the final numeric range comparison passed all 80 tests and the full package workflow.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `a8d49dce0e39e79bac07dd45050f65e329cfdc3c` | `docs: add live GNOME testing guide (#63)` | red | [42201552997](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201552997) | Initial test incorrectly required literal version `46` in the compact range `45–51`. |
| `950d10fd7e0232ddef5b6c6bde21cd713d607a64` | `test(docs): validate declared Shell version range (#63)` | red | [42201628643](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201628643) | First correction over-escaped the Markdown delimiter regex. |
| `f3c79263d7a2f6f34d365e000c8827be567fcde2` | `test(docs): compare documented Shell compatibility range (#63)` | green | [42201715400](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201715400) | 80 tests passed; syntax, strict schema, package, and archive checks passed. Issue #63 was then closed. |


## 2026-11-06 custom-action audit logging syntax follow-up

The initial implementation commit for issue #52 failed JavaScript syntax validation because the generated logging statements contained escaped template-literal delimiters outside a template literal. The corrective change uses ordinary string concatenation; it does not change the logging scope or process lifecycle behavior.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `23543584a364c1bf8a2cf793f8f0780e04157548` | `feat(actions): add opt-in custom command audit logs (#52)` | red | [42201916502](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201916502) | Validate JavaScript syntax | Invalid escaped template-literal delimiters in `lib/process.js`; corrected in the next commit. |

- Corrective commit and final CI result: pending.


The first syntax correction commit `46751b4f27d57f0f66c98fa6a39b87b4a2761b08` passed JavaScript syntax validation but exposed one more stale source-contract assertion in `tests/accessibility-and-preview.test.mjs`, which still expected the previous one-argument `spawnCommand(cmd)` call. The test is updated to require forwarding the action label and custom-action audit flag.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `46751b4f27d57f0f66c98fa6a39b87b4a2761b08` | `fix(actions): correct custom-action audit log syntax (#52)` | red | [42202082240](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202082240) | `node --test tests/*.test.mjs` | Existing test expected the old one-argument spawn call; updated to assert label and audit-flag forwarding. |

- Corrective test commit and final CI result: pending.


## 2026-11-06 custom-action audit logging verification

Reviewed the three commits after the previous checkpoint. The initial logging commit had a JavaScript syntax defect; its first correction exposed an outdated test assertion for the shared process invocation. The final test correction passed the complete workflow.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `23543584a364c1bf8a2cf793f8f0780e04157548` | `feat(actions): add opt-in custom command audit logs (#52)` | red | [42201916502](https://github.com/SakibShahariar/material-system-actions/actions/runs/42201916502) | Escaped template-literal delimiters caused JavaScript syntax failure. |
| `46751b4f27d57f0f66c98fa6a39b87b4a2761b08` | `fix(actions): correct custom-action audit log syntax (#52)` | red | [42202082240](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202082240) | Existing test still expected the old one-argument `spawnCommand` call. |
| `63e4023715a5d1eb0207c7aa5a055b6d254fdceb` | `test(actions): cover custom audit metadata forwarding (#52)` | green | [42202183972](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202183972) | 82 tests passed; JavaScript syntax, schema, package, and archive checks passed. Issue #52 remains Category B for live journal verification. |


## 2026-11-06 confirmation focus restoration verification

Reviewed the commit after the previous checkpoint. Issue #55 now restores focus to the originating action after destructive and suspend-inhibitor confirmation cleanup, with a preferred-focus fallback if the original widget is no longer on the stage. The automated contract test and full CI passed; live keyboard focus validation remains pending.
| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `b1eae7c3b44582a7d7c7c6d2b02451ba795716cd` | `fix(a11y): restore focus after confirmation (#55)` | green | [42202443168](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202443168) | 83 tests passed; issue #55 remains Category B for live focus checks. |


## 2026-11-06 coverage-report first CI attempt

The initial coverage-report commit for issue #62 passed syntax validation but failed two tests:
- The custom-action test used `not-symbolic`, which is actually a valid symbolic icon name under the parser's documented suffix rule. The invalid fixture is corrected to `not-an-icon`.
- The live-guide contract test still expected the pre-coverage workflow command. It now checks the exact coverage-enabled Node 22 command, and the guide is updated to match.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `c448256cebc1d54d2324d48e9352df8be972694e` | `test: add Node module coverage reporting and baseline (#62)` | red | [42202752132](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202752132) | `node --test --experimental-test-coverage` | Invalid fixture and stale workflow-command assertion; corrected in the next commit. |

- Corrective commit and final coverage baseline: pending.


The first corrective coverage commit `d9c52cb36c8617b46c472f487ed0c50154c3519a` fixed the invalid custom-action fixture and updated the workflow assertion, but the guide assertion itself still expected the old plain Node test command. The guide contract now checks the exact coverage-enabled command in both `DEVELOPING.md` and the workflow.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `d9c52cb36c8617b46c472f487ed0c50154c3519a` | `test: correct coverage fixtures and CI guide (#62)` | red | [42202872383](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202872383) | `node --test --experimental-test-coverage` | Guide contract still expected the old non-coverage test command; corrected in the next commit. |

- Corrective commit and final coverage baseline: pending.


## 2026-11-06 coverage reporting verification

Reviewed the three commits after the previous checkpoint. The first coverage commit and its first correction exposed invalid test fixtures and stale command assertions; the final correction passed. The successful report is now recorded in `docs/maintenance/coverage-baseline.md`.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `c448256cebc1d54d2324d48e9352df8be972694e` | `test: add Node module coverage reporting and baseline (#62)` | red | [42202752132](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202752132) | Invalid symbolic-icon fixture and stale workflow assertion. |
| `d9c52cb36c8617b46c472f487ed0c50154c3519a` | `test: correct coverage fixtures and CI guide (#62)` | red | [42202872383](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202872383) | Guide assertion still expected the pre-coverage command. |
| `75f6b1a7bc2bfe5c50a0ee720d80aefa4c85cee6` | `test(docs): align guide with coverage command (#62)` | green | [42203018612](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203018612) | 93 tests passed; line 99.17%, branch 95.41%, function 97.87%. Baseline recorded in `docs/maintenance/coverage-baseline.md`. |


The baseline-documentation commit `3c521efe164beabf28f1dcd4a97035651530a2ec` failed the new documentation test because its regular-expression literal was malformed. The assertion is replaced with literal content checks, and an accidental HTML-like wrapper is removed from the Markdown baseline.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `3c521efe164beabf28f1dcd4a97035651530a2ec` | `docs: record Node coverage baseline (#62)` | red | [42203190179](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203190179) | `node --test --experimental-test-coverage` | Malformed regex in coverage-baseline documentation test; corrected with literal assertions. |

- Corrective commit and final coverage baseline: pending.


## 2026-11-06 Node coverage baseline verification

Reviewed the four commits after the previous checkpoint. The coverage command, custom-action tests, and baseline documentation are now in place. The final green run reports 94/94 tests and preserves the initial module metrics recorded in `docs/maintenance/coverage-baseline.md`.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `c448256cebc1d54d2324d48e9352df8be972694e` | `test: add Node module coverage reporting and baseline (#62)` | red | [42202752132](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202752132) | Invalid symbolic-icon fixture and stale workflow command assertion. |
| `d9c52cb36c8617b46c472f487ed0c50154c3519a` | `test: correct coverage fixtures and CI guide (#62)` | red | [42202872383](https://github.com/SakibShahariar/material-system-actions/actions/runs/42202872383) | Guide assertion still expected the old plain Node test command. |
| `3c521efe164beabf28f1dcd4a97035651530a2ec` | `docs: record Node coverage baseline (#62)` | red | [42203190179](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203190179) | Malformed regex in the baseline consistency test. |
| `3a10eecae37204d898a389096ef41042c8813faa` | `test(docs): validate coverage baseline with literal checks (#62)` | green | [42203296487](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203296487) | 94 tests passed; line 99.17%, branch 95.41%, function 97.87%. Baseline is recorded and linked from README/DEVELOPING. |


## 2026-11-06 keyboard-navigation extraction CI follow-up

The first refactor commit passed JavaScript syntax validation but one new confirmation-mode test used a fixed fake focus target. The implementation correctly chose the Cancel button because the fake focus object was neither confirmation button. The test now models focus changes when `grab_key_focus()` is called; a minor duplicate semicolon in the dialog hookup is also removed.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `1ad20095cdae7817f516c29d09d29bb04725e787` | `refactor(dialog): extract keyboard navigation module (#65)` | red | [42203668873](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203668873) | `node --test --experimental-test-coverage` | Confirmation-mode test fixture did not update its focused widget after the focus call; corrected in the next commit. |

- Corrective commit and final CI result: pending.


The focus-model correction `3b5e40a0cccf3129e42191f12d1223c64f4a5b43` still expected the focus-call event to remain in the array after the test explicitly cleared it before Enter activation. The expected sequence is corrected to contain only the activation flash and click events.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `3b5e40a0cccf3129e42191f12d1223c64f4a5b43` | `test(dialog): model confirmation focus changes (#65)` | red | [42203824724](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203824724) | `node --test --experimental-test-coverage` | Test expected the pre-reset focus event after clearing the event array; corrected in the next commit. |

- Corrective commit and final CI result: pending.


## 2026-11-06 keyboard navigation extraction verification

Reviewed the three commits after the previous checkpoint. The first extraction commit and its first test correction had a mismatched fake-focus expectation; the final correction passed all 103 tests and the full package workflow. The new `keyboard-navigation.js` module has 100% line/function coverage and 85% branch coverage in that run.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `1ad20095cdae7817f516c29d09d29bb04725e787` | `refactor(dialog): extract keyboard navigation module (#65)` | red | [42203668873](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203668873) | Confirmation test fake did not track focus changes after grab_key_focus. |
| `3b5e40a0cccf3129e42191f12d1223c64f4a5b43` | `test(dialog): model confirmation focus changes (#65)` | red | [42203824724](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203824724) | Expected event list retained an entry after the test cleared it. |
| `224e0615dc0139e58550a9c5d5a5a3507912a9c9` | `test(dialog): correct confirmation activation expectation (#65)` | green | [42203941198](https://github.com/SakibShahariar/material-system-actions/actions/runs/42203941198) | 103 tests passed; keyboard-navigation module line/function coverage 100%, branch 85%. Issue #65 was closed. |


## 2026-11-06 shared confirmation overlay CI follow-up

The first extraction commit for issue #66 revealed three stale test expectations: accessible button names moved from `BaseStyle` into the new shared component, focus restoration is now centralized in `_showConfirmation` rather than duplicated twice, and the new contract test used over-escaped regular expressions. The tests are updated to verify the new ownership boundaries directly.

| Commit SHA | Subject | CI result | Workflow run | Failed step | Diagnosis / follow-up |
|---|---|---|---|---|---|
| `cdf8cf1c99aed01aeb8db3d2e5fc9525cacf30af` | `refactor(a11y): share confirmation overlay component (#66)` | red | [42204162372](https://github.com/SakibShahariar/material-system-actions/actions/runs/42204162372) | `node --test --experimental-test-coverage` | Stale accessible-name/focus assertions and malformed regex in new source-contract test; corrected in the next commit. |

- Corrective commit and final CI result: pending.

## 2026-11-06 shared confirmation overlay verification

Reviewed the two commits after the previous checkpoint. The initial extraction commit exposed stale source-contract assertions after moving accessible names and focus cleanup into the shared component; the correction updated those assertions. Final run passed all 105 tests and the full packaging workflow.

| Commit SHA | Subject | CI result | Workflow run | Diagnosis / resolution |
|---|---|---|---|---|
| `cdf8cf1c99aed01aeb8db3d2e5fc9525cacf30af` | `refactor(a11y): share confirmation overlay component (#66)` | red | [42204162372](https://github.com/SakibShahariar/material-system-actions/actions/runs/42204162372) | Accessible-name/focus assertions still expected the pre-extraction ownership; new contract test used malformed regex. |
| `45cfc1ee8b906da968558a413a7c8b6acf4bce05` | `test(a11y): align confirmation contracts with shared component (#66)` | green | [42204334557](https://github.com/SakibShahariar/material-system-actions/actions/runs/42204334557) | 105 tests passed; all syntax, schema, packaging, and archive checks passed. Issue #66 remains Category B for live Orca/keyboard checks. |


## 2026-12-15 incremental audit through v0.2.0

Reviewed every commit after the prior covered checkpoint `45cfc1ee8b906da968558a413a7c8b6acf4bce05` through `27f822bf94595b9337ca488063587845080aa663` (the `v0.2.0` tag target): 108 commits checked against their `main` push workflow runs on 2026-12-15. Results: 100 green, 6 red, 0 pending, 2 unavailable. All 6 red runs were inspected at the failed step; the corrective commits after each red chain have green runs. Historical red records remain red and are not rewritten as green. The `v0.2.0` tag push of the same HEAD commit also completed successfully ([49527966991](https://github.com/SakibShahariar/material-system-actions/actions/runs/49527966991)). This ledger update ships in the metadata-version fix commit, which sits after the new checkpoint and belongs to the next incremental review. Remaining runtime limitation: no live GNOME Shell / Orca session was available in this maintenance environment.

| Failed commit SHA | Subject | Failed run / step | Diagnosis | Corrective commit and observed green run |
|---|---|---|---|---|
| `69c80b0fa0288d12e495827e8cbd6332e1ebaad7` | `docs: streamline Material System Actions README` | [42516025182](https://github.com/SakibShahariar/material-system-actions/actions/runs/42516025182), Test action preference ordering and visibility with coverage | README rewrite removed the generated layout catalog and other exact contract wording asserted by the documentation tests (run log shows the catalog expectation against the rewritten README). | Iterative corrections `cecaf05…`, `54ea5d4…`, `6da6c2b…`, `c3dae4b…` (also red, below); final corrective `451bcf0c3e2982295b2019bac58b66b3f953b79a`; [42519080656](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519080656) passed. |
| `cecaf052f6e686aa2c3252a16118c7156c83f72c` | `docs: restore README contract and generated layout catalog` | [42516577873](https://github.com/SakibShahariar/material-system-actions/actions/runs/42516577873), Test action preference ordering and visibility with coverage | Restoration still missed exact D-Bus/developing-guide wording asserted by the same contract tests. | Same corrective chain through `451bcf0c3e2982295b2019bac58b66b3f953b79a`; [42519080656](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519080656) passed. |
| `54ea5d41089e0c437277ac75004f9faf8a5d7945` | `docs: complete documented D-Bus API contract` | [42518899886](https://github.com/SakibShahariar/material-system-actions/actions/runs/42518899886), Test action preference ordering and visibility with coverage | Documented D-Bus wording still did not match the exact README contract assertions. | Same corrective chain through `451bcf0c3e2982295b2019bac58b66b3f953b79a`; [42519080656](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519080656) passed. |
| `6da6c2bb1aab8c51e08a7ebf18b39d31efb01dd0` | `docs: match D-Bus preview contract wording` | [42518911096](https://github.com/SakibShahariar/material-system-actions/actions/runs/42518911096), Test action preference ordering and visibility with coverage | Preview contract wording still differed from the exact assertions. | Same corrective chain through `451bcf0c3e2982295b2019bac58b66b3f953b79a`; [42519080656](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519080656) passed. |
| `c3dae4b354694bfaaa54a538e04e72cd607b8d84` | `docs: align D-Bus method signature with contract test` | [42519004188](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519004188), Test action preference ordering and visibility with coverage | Method-signature wording still missed the exact contract string (run log inspected). | `451bcf0c3e2982295b2019bac58b66b3f953b79a` (`docs: satisfy exact D-Bus README contract`); [42519080656](https://github.com/SakibShahariar/material-system-actions/actions/runs/42519080656) passed. |
| `e255c3a01be86b07dd02e052e5ee8cab0693172f` | `docs: trim Material System Actions README` | [42556170151](https://github.com/SakibShahariar/material-system-actions/actions/runs/42556170151), Test action preference ordering and visibility with coverage | Trimmed README dropped the exact DEVELOPING-link contract wording (run log shows the rewritten Documentation section against the expectation). | `165227de1dc6a22d6fe06b0222b3e0d683a6f4af` (`docs: retain development guide link contract`); [42556212624](https://github.com/SakibShahariar/material-system-actions/actions/runs/42556212624) passed. |

Unavailable entries carried forward (no CI evidence exposed; not passes or failures):

| Commit SHA | Subject | CI result | Follow-up |
|---|---|---|---|
| `d63b594705f9f9ff30698dcf071a2b2ac6bbd1ed` | `fix(ui): improve preferences and confirmation dialogs` | unavailable | No Actions run or check-run record found for this SHA on 2026-12-15 (run list and commits check-runs API both empty). Its consecutive successor is likewise unavailable; the next commit `78a9c126f049ec8a173524155c52c7df031654dd` has green run [44240043274](https://github.com/SakibShahariar/material-system-actions/actions/runs/44240043274), but that covers only that tip and is not inferred onto these two. Carry forward. |
| `a05f58c458ba200a632edf144003e2193e13ae93` | `fix(confirmation): use compatible z-order API for overlay` | unavailable | Same as above: no run/check-run record exposed. Carry forward. |

- Audit checkpoint advanced to `27f822bf94595b9337ca488063587845080aa663` after all 108 commits in the range were reviewed: 100 green, 6 red (all with observed green correctives), 0 pending, 2 unavailable carried forward above.


## 2026-12-15 metadata-version fix verification

Reviewed the commit after the previous checkpoint. The commit carrying the 108-commit audit above declared `metadata.json` `version` so `GetStatus()` reports the release version; its own CI result is recorded here and it rides along in the following radial solid-fallback commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `e7b4e117db5443edf42d57270a0ead55e0c7fa06` | `fix(dbus): declare metadata version so GetStatus reports the release` | green | [49528772042](https://github.com/SakibShahariar/material-system-actions/actions/runs/49528772042) | 227 tests passed; audit checkpoint advanced to this commit. The already-published v0.2.0 zip predates the version field and still reports `unreleased`. |


## 2026-12-15 style-class API fix verification

Reviewed the commit after the previous checkpoint. Live Shell 51.2 testing showed `toggle_style_class_name` does not exist on `St.Widget` (popup construction threw a `TypeError`); the corrective commit switches to add/remove style-class APIs, which are used throughout the codebase. This ledger update rides along in the following inline solid-fallback commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `a3b2b7019df9c206cf461b253b5b98e82d964ec6` | `fix(radial): use add/remove style class API for the no-blur fallback` | green | [49531842279](https://github.com/SakibShahariar/material-system-actions/actions/runs/49531842279) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 inline solid-fallback verification

Reviewed the commit after the previous checkpoint. Portal screenshots on Shell 51.2 (BMS off) drove this change: the Radial disc went solid via the inline background-token swap, while Card's panel exposed that the nested-`var()` `!important` rule on `.sa-panel` surfaces is invalid in St and overrides inline backgrounds with unset. This ledger update rides along in the following un-nested-var CSS fix.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `cd15326a27e17a5ac4df753142ad3b848afb83eb` | `fix(panels): paint solid fallback backgrounds inline when no blur provider` | green | [49537143041](https://github.com/SakibShahariar/material-system-actions/actions/runs/49537143041) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 un-nested var verification

Reviewed the commit after the previous checkpoint. Live portal screenshots on Shell 51.2 (BMS off, bright wallpaper) proved the un-nested `var(--sa-panel-surface, …)` rule still does not paint: `var()` backgrounds are invalid in St here, and as `!important` the declaration overrides the inline solid color with unset. The following commit drops the `bms-*` classes in no-blur mode so the inline background paints; the BMS-on path is unchanged. This ledger update rides along in that commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `996bc6f14b74f2246fc0057ebfae5a9c7b3788b0` | `fix(theme): un-nest panel surface var so panel backgrounds paint without BMS` | green | [49557833923](https://github.com/SakibShahariar/material-system-actions/actions/runs/49557833923) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 no-blur bms-class drop verification

Reviewed the commit after the previous checkpoint. Live portal screenshots on Shell 51.2 (BMS off, bright wallpaper) proved dropping the `bms-*` classes plus a normal inline background still does not paint Card's panel: the stylesheet's cascaded invalid-`var()` declaration on `.sa-panel` wins over a non-important inline style set via `set_style()` (Radial's constructor-styled wrapper and post-open focus styles do paint). The following commit promotes the no-blur inline backgrounds to `!important`. This ledger update rides along in that commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `7eb0e8a173ee2140a5c184375fcba69ed65b3788` | `fix(panels): drop bms classes in no-blur mode so inline solid backgrounds paint` | green | [49558321890](https://github.com/SakibShahariar/material-system-actions/actions/runs/49558321890) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 inline-!important verification

Reviewed the commit after the previous checkpoint. Live portal screenshots on Shell 51.2 (BMS off) proved inline `!important` backgrounds on Card's box/frame still do not paint, while all-custom-property inline strings (dialog theme vars), all-regular inline strings (Radial wrapper, focus buttons), and plain-hex stylesheet rules do paint — isolating mixed custom-property + regular declarations in one `set_style()` string as the failure. The following commit keeps no-blur inline styles regular-only. This ledger update rides along in that commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `704e4eb39b815946bc5ae737f237d73bb389b030` | `fix(panels): paint no-blur solid backgrounds with inline !important` | green | [49561485286](https://github.com/SakibShahariar/material-system-actions/actions/runs/49561485286) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 unmixed-inline-style verification

Reviewed the commit after the previous checkpoint. Live portal screenshots on Shell 51.2 (BMS off) verified the regular-only inline styles paint Card's panel solid; Radial remained solid. The following commit suppresses panel `box-shadow` while a surface is a BMS blur target, because BMS sizes its blur actor from transformed extents (which include shadow overflow), producing a halo outside the panel. This ledger update rides along in that commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `3fb99342b786bd204f6885d9b93dad0077626b52` | `fix(panels): keep no-blur inline styles free of custom properties` | green | [49562896894](https://github.com/SakibShahariar/material-system-actions/actions/runs/49562896894) | 228 tests passed; audit checkpoint advanced to this commit. |


## 2026-12-15 blur-target shadow suppression verification

Reviewed the commit after the previous checkpoint. Live portal screenshots on Shell 51.2 (BMS on, bright wallpaper) verified suppressing panel `box-shadow` while a surface is a BMS blur target confines the blur to the panel; it also removes the shadow penumbra that read as an outside halo in no-blur mode. The following commit removes panel shadows entirely per owner direction. This ledger update rides along in that commit.

| Commit SHA | Subject | CI result | Workflow run | Follow-up |
|---|---|---|---|---|
| `220a08f612b0ed9d07555d8d66a279a8f7e23e9a` | `fix(theme): suppress panel shadow while surface is a BMS blur target` | green | [49565938179](https://github.com/SakibShahariar/material-system-actions/actions/runs/49565938179) | 229 tests passed; audit checkpoint advanced to this commit. |

## 2026-12-28 incremental audit

Reviewed every commit after the prior checkpoint 220a08f612b0ed9d07555d8d66a279a8f7e23e9a through 5f630396abfa32ed2a8712927c0adfed77d8c232. All 80 commits had a completed push workflow: 15 green and 65 red. The red results are preserved as historical intermediate failures; they were caused by in-progress source-contract/test updates or formatting corrections. Each workstream below has a later green corrective/final run. No run in this range was pending or unavailable.

| Workstream | Representative red-run diagnosis | Corrective/final green evidence |
|---|---|---|
| #94 Lock & Suspend | The existing source-contract test still encoded lock-before-inhibitor ordering; subsequent assertions also sliced the method at the wrong boundary and expected the old Promise handler. | Commit 3d2998722f5bcd6326aa5d9b1c5107e909066834, run [52238056231](https://github.com/SakibShahariar/material-system-actions/actions/runs/52238056231), green. |
| #101 Preferences import | Early runs inherited the #94 failing test. The layout-ID and delayed GSettings implementation later passed the complete suite. | Same corrective run [52238056231](https://github.com/SakibShahariar/material-system-actions/actions/runs/52238056231), green; later full-head run [52265604218](https://github.com/SakibShahariar/material-system-actions/actions/runs/52265604218), green. |
| #96 Process and notification lifecycle | Existing source-contract assertions expected action IDs to be passed for built-ins and expected the old notification recheck shape; the concurrent-process test also needed formatting correction. | Commit 3ac2ecaec14b651f7de7978feac539f69a3b93bd, run [52238352230](https://github.com/SakibShahariar/material-system-actions/actions/runs/52238352230), green. |
| #100 Keyboard shortcuts | The final reserved-key behavior and Preferences error text passed; intermediate red runs were in the overlapping #95 test/formatting chain, not a remaining shortcut defect. | Commits 2d9c103665612dbec44b19ca5932133e53c8d63d and 107f893b7bbb9f44b5a6dde372926a9495fe4760, runs [52263198452](https://github.com/SakibShahariar/material-system-actions/actions/runs/52263198452) and [52263203363](https://github.com/SakibShahariar/material-system-actions/actions/runs/52263203363), green. |
| #95 Dynamic action refresh | Initial refresh/cache assertions were updated as the cache became stale-while-refreshing and logind failures preserved last-known-good session/power actions. The Hybrid Sleep source-contract test was updated for the explicit unknown/error state. | Commit e824ba36d817b60d48a1a70950fdca0b57cd209f, run [52263358573](https://github.com/SakibShahariar/material-system-actions/actions/runs/52263358573), green; latest refresh/signal changes and tests passed in [52265604218](https://github.com/SakibShahariar/material-system-actions/actions/runs/52265604218), green. |
| #102 Banner wallpaper | The layout test still expected clipping on bannerContent after clipping moved to wallpaperLayer; formatting and fallback assertions were corrected. | Run [52265537222](https://github.com/SakibShahariar/material-system-actions/actions/runs/52265537222), green, covering the GNOME wallpaper implementation and tests. |
| #97 Preferences action groups | Several iterations of new test fixtures failed formatting. The final implementation and wildcard/built-in metadata contract tests were consolidated into the existing action-cache test suite. | Run [52265537222](https://github.com/SakibShahariar/material-system-actions/actions/runs/52265537222), green. |

### Historical red commit SHAs

The following exact commit SHAs remain recorded as red; they are not reclassified as green. Their corrective evidence is in the workstream table above.

- #94: ecef03df50b70d763840b956ab2c3de1da578a0a; e193c048a7984ea7784e00ff10db9e022fed479c; fdfceb2a8a661b1987ab28c0164dfe06e1c981cf; 3c21d4e28790b8664454982be01f357f54033fc2; 3e08808a0652bf8be87a10d4da2a7b278b99940d.
- #101: 7591dd74365f8efb579e1f3be42e64bd6035deee; bd9eb72be40b55fbacbc98a15bc1c24402205ea0; 7007e0f64e7caea3e931c2231375d081f2f8d5f2; 2033790a93545156a00c5561113b192f7e79f206; d202688a14263f4a724674b06a73b888c7b7d7ca.
- #96: 2abde120fd0c1d0a3fe783ca4ba7c14f0a252470; 904a5ec44be07f736ab47c37ca58fcf7c291c4d6; c5ac87e383078938265cceac99929932700509f4; 2aa41e0c39bb7ea1e611ce5f669a3c15e9066f27; 982d03e1aac0a01960ae6f81a9896100bfcc866a; 6df9ca917c46c8f0c33e981ff21cf386ff8c9f13; 6ef17a52688612c3f2cfde41c0e973c59760b33b.
- #95: 99599617422b9199abf8deab4b93940b911580cd; 7851b35aa92cc1dd238c06117f588b3165e2bf22; 30df3075b7369f9fe018b6ddef81ceb40708de94; 28713c8598df4130229b730921d26161d1bba9e0; 2735d27bced2e7ac8df8d66d9829ee02c50e0159; f8c5e91ef522ce86cc52d0466af3bd65e3f5b765; 5a9945ee69d8746fe7c33791aea4dfee7c8c0d54; dc7ac9b2ea5d11da48dcaffcd78d2cbade791c7f; 55ba1c73b1b4772ab3b1ee39003fd1dd6d05895a; 2cf6c47ec8a9d6e12426fd1d05c7b3f844ff3ad2.
- #100: cf5cd5837febbc6401298a182ebef9a93c3def73; 0f9dbb024a05ea6430d89b6c6bb513bb0ad06749.
- #102: 19382f005d4b8cf4fd20bfed6fb8421317692990; ac1968495356250e31ee57147d9e9be3792a40c3; 804ba3400a29b148392d3273f93d1e07baf2bfd1; 2bf5686d3b33ca2bb9452f72225675da1488ea25; 601f204446e1385131cabf360df5b6f39b3b6529; 215bb19dbe3a64ce7dafb699245504389217b012; 417c5b6e8a92721256bc57274379c33aebdc1984; ff8066363400ed447793b73d77b3b1346f6fb0dc.
- #97: 9a9f5e49efd108012908afc461ed6da15042f546; e978269dcbea6cd32651e8db91c7448e9ada5b28; 68b50d0e6ef25cab24e87247fc7e367e782663ee; 39b3aed7dca3db42a00793db10ad99324b308988; 7a061a6d9bba33e422613b7519590b4312c1f805; 458aed1b7e5e4f5ec4267833f37d627f040625dd; 57ee6c0590110a7f469f95784dbcd08595f2f156; 0816bcac0daf4dd2507b2ab00475177b54b02170; fc14986979f7c187b91b3ade7b33716b0d668230; 3c7e31f3aa8c497703d5b26f11e7ffd3e576045a; f3fa8a4a90005b1992847620a442f47c3b09555c; 9149386437471780b995f62702835e6a9fe64e3e; 0af9af45ea1912b55e3fa8d8c78e5bfba9c4b45d; 0c9c2ff897c5565757460b8cc4e880b4030921b1; c14ab120ff07f79fb6aa2d74bb808a9e4ca57f7f; 2d026cc89d813463e6fd09690dae6bbca4120fac; 921ee8b65b5b2918d3c48e26c757c82faaede59b; 5f36ff8dacd2011eac561f062b0ffdb52e12ead5; 96009a045a1534a2f55b32f69ab25327de6365a8; 4a340fe0a77394dda7191e20a59bcffed8669e8f; b44e55639abd5127536bc71de2fb64473083e081; 898f073a556b2f9fda22398275f94401c62a3696; 2746d6428d739c9ce2fea3cdcb4d2e588185744a; 3bd1eb813547e970f6a127847fc95cd049284f28; 8beaff307448a9127ef45389381e1b87e128aba0; 4e395a7c15ee2f901eda30fe8f64fceeb4212681; be9ecbecfde4a42e4d05d8efdfcfd25ac3d37259; 6dd9f8f631dfdad57a8fe73fbfaa0b50e192ff34.

### Final verified state

- Current branch head: 5f630396abfa32ed2a8712927c0adfed77d8c232.
- Latest full CI: [52265604218](https://github.com/SakibShahariar/material-system-actions/actions/runs/52265604218), completed green. Lint, formatting, packaging preflight/checksum, JavaScript syntax, all tests, strict GSettings schema compilation, archive creation, and archive integrity passed.
- Remaining verification is runtime-only: live GNOME checks for Lock & Suspend, process notifications/cancellation, dynamic logind refresh, Preferences grouping, and Banner wallpaper changes. Multi-monitor/Orca/screenshot issues #10, #13, #15, and #17 remain separate.
- Older unavailable entries d63b594705f9f9ff30698dcf071a2b2ac6bbd1ed and a05f58c458ba200a632edf144003e2193e13ae93 remain carried forward.

