# New York Capital Region Logic Group

[Visit the seminar website](https://rairlab.github.io/logic-group/).

GitHub Pages builds the Jekyll site from `main`. The About page is `index.md`. The shared layout, navigation, and theme toggle follow the [RAIR Lab website](https://github.com/RAIRLab/RAIR-Website).

## Updating the archive

- Add talks to `_data/talks.json` with an ISO date, one or more speaker IDs, and the title. Use `url` for slides or a paper and `notes` for a reading credit or other detail. Notes support Markdown. The archive groups talks by year and the homepage shows the three latest entries.
- Add speakers in surname order to `_data/speakers.json`. Keep existing IDs stable so profile bookmarks and filtered archive links continue to work. The speaker grid shuffles on each page load, weighting every speaker by one plus their archived talk count (including co-presentations), multiplied by 2.5 for professors or 0.45 for M.S. students. Everyone retains a positive chance to appear early. Without JavaScript the list remains in surname order.
- Each entry in `links` maps a platform key from `_data/platforms.json` to a public URL. Local portraits live in `assets/portraits/`. Wikidata entity links document identity matches for newly added scholarly IDs; ambiguous names are not matched by name alone. John Slowik’s labelled portrait comes from the [RPI Fall 2020 CS1 teaching staff page](https://www.cs.rpi.edu/academics/courses/fall20/csci1100/index.html). The lab links and menu are in `_config.yml`.

The header marks and several portraits come from [RAIR Lab](https://github.com/RAIRLab/RAIR-Website/tree/main/public). Additional portraits are from [CATS Lab](https://github.com/CaTS-laboratory/catslab/tree/main/public/portraits), [Michael Giancola](https://github.com/mjgiancola/mjgiancola.github.io), and the [Cyber Crypto Lab](https://github.com/CyberCryptoLab/CyberCryptoLab.github.io). Remote portraits use URLs from speakers’ websites, institutions, or the original directory. The speakers grid uses the original robot illustration for missing portraits. The Labs page uses the RAIR wordmark and the typographic mark from the CATS Lab website.
