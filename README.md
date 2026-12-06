# New York Capital Region Logic Group

[Visit the seminar website](https://rairlab.github.io/logic-group/).

GitHub Pages builds the Jekyll site from `main`. The About page is `index.md`. The shared layout, navigation, theme toggle, and directory tables follow the [RAIR Lab website](https://github.com/RAIRLab/RAIR-Website).

## Updating the archive

- Add talks to `_data/talks.json` with an ISO date, one or more speaker IDs, and the title. Use `url` for slides or a paper and `notes` for a reading credit or other detail. Notes support Markdown. The archive groups talks by year and the homepage shows the three latest entries.
- Add speakers in surname order to `_data/speakers.json`. Keep existing IDs stable so profile bookmarks and filtered archive links continue to work. The number of talks is calculated from the archive and credits each co-presenter.
- Each entry in `links` maps a platform key from `_data/platforms.json` to a public URL. Local portraits live in `assets/portraits/`. The lab links and menu are in `_config.yml`.

The header marks and several portraits come from [RAIR Lab](https://github.com/RAIRLab/RAIR-Website/tree/main/public). Additional portraits are from [CATS Lab](https://github.com/CaTS-laboratory/catslab/tree/main/public/portraits), [Michael Giancola](https://github.com/mjgiancola/mjgiancola.github.io), and the [Cyber Crypto Lab](https://github.com/CyberCryptoLab/CyberCryptoLab.github.io). Remote portraits use URLs from the speaker's institution or the original directory.
