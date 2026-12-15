# UI implementation decisions

The [architecture decisions](../architecture/DECISIONS.md) and [inventory](COMPONENT_AUDIT.md) describe the shared implementation. Use React composition for views and data flow. Native elements retain their pointer capture, keyboard handling, input timing and material rendering. Faders and knobs expose live input separately from committed changes. The light-DOM boundary keeps the existing CSS and native event contracts.

Use the [single theme](FOUNDATIONS.md) in both hosts. The protected Storybook build uses local fonts and bundled fixtures. It needs no storage substitution, path alias or page stylesheet. The [sound service](INTERACTION_SOUND.md) is the only runtime synthesizer. See [verification](VERIFICATION.md) for behavioral checks and manual acceptance limits.
