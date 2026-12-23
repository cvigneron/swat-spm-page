# A job application that runs: Senior Product Manager at Swat.io

The source of https://christopher-vigneron-swat-spm.web.app, Christopher Vigneron's application for the Senior Product
Manager role at Swat.io. An independent application, not affiliated with or endorsed by Swat.io.

Plain HTML, CSS and JavaScript. No build step, no dependencies for the page.

## What's in it

- `src/`: the page. An agent trial on a café's inbox, eval results, a cycle planner, and a train that pulls into
  Wien Hauptbahnhof.
- `src/js/train.js`, `station.js`, `crowd.js`, `concourse.js`, `drips.js`: the drawings and animation, all generated in
  code.
- `src/js/departures.js`: the departure board, filled with real trains from Wien Hbf.
- `eval/`: two comment sets with answer keys, the run script and the raw results. The café and comments are invented,
  and were drafted by Claude Code. Running `eval/run.mjs` needs your own Anthropic API key and spends money.
- `design/og.html`: the source of the preview image.

## Run it

```bash
cd src && python3 -m http.server 8775
```

## Data and credits

- Departures: fetched by the visitor's browser from [Transitous](https://transitous.org/)
  ([sources](https://transitous.org/sources/)). Data source: Mobilitätsverbünde Österreich OG -
  [data.mobilitaetsverbuende.at](https://data.mobilitaetsverbuende.at/). Please follow their terms if you reuse it.
- Route shapes (`src/js/route-data.js`): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  ODbL.

## Licence

The code is under the MIT licence. The writing, screenshots and images are not: see [LICENSE](LICENSE).
