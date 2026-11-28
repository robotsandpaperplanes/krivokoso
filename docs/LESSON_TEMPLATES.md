# Lesson templates and validation records

Open `/playground`, select a reference configuration, edit JSON, then choose Validate & preview. All five templates are configurations of one renderer. They are exported from [lesson-content.js](../ui/src/lesson-content.js) and supplied as [editable JSON snapshots](lesson-examples/). Templates use the recovered C → E example to demonstrate structure. They do not establish a course taxonomy, duration, prerequisites or mastery rules.

| Template | Example composition | Editable JSON |
| --- | --- | --- |
| Theory-focused | Introduction → explanation with disclosure → semitone demonstration → summary | [Theory](lesson-examples/template-theory.json) |
| Guided practice | Instructions → supported practice → explanation → summary | [Guided](lesson-examples/template-guided.json) |
| Ear training | Audio → interval choice check → explanation | [Ear](lesson-examples/template-ear.json) |
| Knowledge review | Knowledge check → summary; explicit example assessment threshold | [Review](lesson-examples/template-review.json) |
| Mixed | Independent practice → explanation → audio → demonstration → summary | [Mixed](lesson-examples/template-mixed.json) |

## Recovered curriculum validation slices

The repository has runnable prototype lessons rather than an approved course catalog. These existing examples validate different objectives without revising their original records or routes:

| Source | Objective / coverage | Adapter |
| --- | --- | --- |
| `music.js`: Meet the notes, all three steps | Find C, D and E; repeated explanation and guided practice; one exercise implementation with three answers | [Notes](lesson-examples/prototype-notes.json) |
| `music.js`: A little distance, all three steps | Play major second, third and fifth above C; definitions, listening and exact ordered MIDI answers | [Intervals](lesson-examples/prototype-intervals.json) |
| Existing C-major room plus legacy chord explanations | Construct C major; playable demonstration, instructions, set validation accepting octaves, hints, summary and completion | [Chord](lesson-examples/prototype-chord.json) |

Recovered explanatory wording is read from its existing source. The adapters label prototype status and source paths. New structural titles, objectives, exercise configuration and explanatory feedback are framework fixtures, not curriculum approvals. Exact ordered interval evaluation is explicit in the adapter and does not change the original legacy controller's behavior. Rhythm was excluded from configurable assessment because its current scoring is embedded in a widget and no curriculum timing contract is approved.

To add a lesson using existing capabilities, duplicate a JSON template and supply its own copy, IDs, exercise answers and completion requirements. Importing it into the Playground requires no renderer or UI Kit changes. Publishing a production content catalog is a separate integration task. JSON snapshots can be regenerated with the pattern documented in [authoring](CONTENT_AUTHORING.md).
