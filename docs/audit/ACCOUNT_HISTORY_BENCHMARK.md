# F18 guest history benchmark

Run the benchmark from the repository root after installing the locked development dependencies. The script reads the source modules directly from the merged Student Workspace commit, so concurrent account changes in the working tree do not affect the baseline. Pass a different local Git revision as the first argument to measure that revision's guest implementation. [Benchmark source](../../scripts/benchmark-account-history.mjs)

```bash
node scripts/benchmark-account-history.mjs
```

The fixture runs the current ten published Pilot lessons through the canonical `LessonEngine`, recording correct answers and staggered unsuccessful submissions and hints. Each fresh Chromium context starts with ten valid lesson cursors, ten first completions and the immutable attempts from 1, 30 or 200 full-curriculum passes. Repeated passes are synthetic workload, with 30 and 200 representing stress points. The script seeds the produced records once in the existing guest IndexedDB store. Each trial reopens the data through the unchanged repository, times ten preference updates and 32 serial writes from another lesson run, and enqueues 32 writes through the actual lesson writer without waiting between actions. The final read verifies that both new runs' submissions are present and first credit is unchanged.

The benchmark ran on headless Chromium 156.0.8078.79 on the Cloud Linux executor, with a two-core CPU quota, 8 GiB cgroup memory limit and concurrent dependency and build activity. Compact JSON bytes describe the fixture before measurement. Timing covers IndexedDB commits through the repository or writer. It excludes user interface rendering, network, disk usage measurement and physical devices. Two fresh contexts per scale show run-to-run variance. [Earlier minimal-cursor probe](BASELINE.md#rendered-measurements)

| Pilot-equivalent passes | Attempts | Compact JSON | Preference median | Lesson median | Lesson p95 | 32-write drain |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 48 | 29,067 B | 4.7–31.5 ms | 17.3–58.3 ms | 79–116.6 ms | 0.65–0.82 s |
| 30 | 1,245 | 436,000 B | 55.1–62.1 ms | 81.3–84.6 ms | 200.2–219.4 ms | 1.39–1.79 s |
| 200 | 8,300 | 2,838,705 B | 177.3–379.3 ms | 238–694.6 ms | 500.4–1,512.9 ms | 22.47–27.27 s |

Ranges give the lower and upper trial results for each measure. Drain is the elapsed time until the last of the 32 writes committed. All six trials restored valid cursors before sample writes and checked persisted attempt counts, first credit and active revision afterward.

Growing history materially increases write and queue cost on this executor. Keep the existing guest store for continuity and carry this finding into a representative-device measurement before any guest migration. The old 2 MiB cloud document limit would also exclude the largest fixture by compact JSON size alone. The new account log supports per-operation bounds and paginated retrieval, so the legacy whole-document ceiling does not apply to the account history. Measure the new local account projection and pending queue with long offline sessions before expanding the rollout. [F18 and F19](FINDINGS.md#f18--p2--saving-one-change-scales-with-the-entire-history)
