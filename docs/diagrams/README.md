# Diagrams

These are the source files, not exports. Every diagram is text, so it survives a
`git diff`, and a reviewer can change one line and re-render instead of opening a
draw.io account.

| File | View | What it answers |
|------|------|-----------------|
| `sitemap.mmd` | Information architecture | Which page exists, and how a visitor reaches it |
| `use-cases.puml` | Scope | Who uses the site and what they are trying to do |
| `sequence-ride.mmd` | Behaviour over time | Exactly what happens between two stations |
| `components.mmd` | Structure | Which module imports which, and what leaves the device |
| `classes.mmd` | Data model | The shape of a line, a station, and the module contracts |
| `../design.md` section 3 | Wireframes | Box layout of the landing page and a line page, drawn as text |

## Rendering

Mermaid files need no install. Either paste the content into
https://mermaid.live, or render to SVG locally:

```
npx @mermaid-js/mermaid-cli -i docs/diagrams/sitemap.mmd -o docs/evidence/sitemap.svg
```

The PlantUML file needs a Java runtime, or https://www.plantuml.com/plantuml:

```
java -jar plantuml.jar docs/diagrams/use-cases.puml
```

## The one diagram worth reading closely

`sequence-ride.mmd` is the honest one. It mirrors `goTo()` in `assets/js/ride.js`
step by step, including the branch that skips the animation when the visitor's
system asks for reduced motion, and the two lines that write to localStorage and
dispatch `sm:ridden`. If the code changes and the diagram stops matching, the
diagram is wrong and should be edited.
