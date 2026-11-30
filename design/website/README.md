# Kindling website design

Dark, fire-lit mockups of the site's pages, exported from the Claude Design canvas at https://claude.ai/artifact/UtDUGiPixTaf4vo7UphP6o (private to its owner unless shared).

| File | Page |
| --- | --- |
| `Main.dc.html` | `/`: the month's Picks, the pot and the ballot |
| `Project.dc.html` | `/p/[owner]/[repo]`: a nominee's page |
| `Nominate.dc.html` | `/nominate`: the URL check and its results |
| `Hall.dc.html` | `/hall`: past Picks |
| `About.dc.html` | `/about`: how the money works, and subscribing |
| `canvas.json` | Where each page sits on the canvas |

These are design references, not app code. Each page loads `./support.js`, the canvas's own runtime, which isn't in this repo, so the files don't render on their own. Open them on the canvas, or read the inline styles and the `<style>` block for colours, type and animations.

Projects, handles, votes and amounts are sample data.
