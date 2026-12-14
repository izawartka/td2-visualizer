# td2-visualizer

Narzędzie do przeglądania plików scenerii symulatora Train Driver 2 (.SC) w przeglądarce. Umożliwia szybkie podejrzenie układu torowego dowolnej scenerii, jej szlaków zewnętrznych, semaforów, wskaźników, spawnów, numerów rozjazdów i wiele więcej, a także eksport mapy do SVG. Z powodów praw autorskich wersja git nie posiada dołączonych plików scenerii.

A tool for viewing Train Driver 2 simulator scenery files (.SC) directly in the browser. It allows for quick lookup of the track layout of any scenery, its external routes, signals, signs, spawns, switch numbers, and much more, as well as exporting the map to SVG. Due to copyright reasons, the git version does not include scenery files.

Wątek na forum / Forum thread:
https://td2.info.pl/narzedzie-tools/nowy-td2-visualizer!/

## Controls

- **Mouse wheel** - przybliżanie/oddalanie **/** zoom in/out
- **Mouse drag** - przesuwanie widoku **/** move the view
- **ALT + Mouse drag** - obracanie widoku **/** rotate the view
- **Mouse right click on track** - dostosowanie obrotu widoku do toru **/** align the view to the track

## Online demo

https://maseuko.pl/soft/td2-visualizer-2/

## Development

1. Install the required prerequisites: `Node.js`, `npm`, optionally `Python 3` for tools.

2. Clone the repository and navigate to its directory.

    ```bash
    git clone https://github.com/izawartka/td2-visualizer
    cd td2-visualizer
    ```
3. Install dependencies.

    ```bash
    npm install
    ```

4. Start the development server.

    ```bash
    npm run dev
    ```

    The application will be available at `http://localhost:5173/`.

Scenery files (`.lite.sc`) and their list (`sceneries.json`) go to `public/sceneries/`.

Build the production version with:
```bash
npm run build
```

## Tools

Python scripts in `tools/`. Run any of them with `-h` to see all options. Helper modules used by these scripts are in `tools/internal/` and are not meant to be run directly.

- `lite_export.py <input_dir> <output_dir>` - exports `.sc` files to `.lite.sc` files to reduce their size by skipping the data unnecessary for the visualizer.
- `list.py <input_dir> -o <output_file.json>` - generates the `sceneries.json` list of `.lite.sc` files to be placed in `public/sceneries/`.
- `batch_parse_test.py <input_dir>` - parses all `.sc` files in a directory and summarizes parser warnings and errors.
- `parse_switch_prefabs.py <input_dir>` - generates switch definitions (`defined-switches.js`, `defined-switches-v2.js`) from TD2 track structure prefabs exported with [AssetRipper](https://github.com/AssetRipper/AssetRipper).
- `glb_bounds.py <input> <output_file.json>` - extracts bounding boxes from GLB meshes for `defined-platforms.js`.
- `scp.py <input_dir> <output_dir>` - deprecated, use `lite_export.py` instead.

## Known issues

- Not all signs have their icons
- Electrification resolution fails with some sceneries (not to be fixed)

## Authors

[masuo / izawartka](https://github.com/izawartka/)<br>
[dominik-korsa](https://github.com/dominik-korsa/)
