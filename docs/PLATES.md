# Provincial plates

Open **Garage → Customise**. Select **Plate** and use the arrows or click the row. **Front plate** overrides the suggested fit for the selected province. Switching provinces restores that province’s default. The selection follows the driver between cars. Restore original resets the plate to Alberta along with the selected car’s paint and trim.

The game draws original illustrations at 768 × 384 pixels. The serials are fictional. These are stylized passenger plates for a game, with simplified emblems and lettering. Provincial sites and passenger plate photographs informed the artwork. Each row describes the design depicted in the game.

| Province | Visual reference | Default mounting |
| --- | --- | --- |
| [Alberta](https://www.alberta.ca/alberta-standard-licence-plate) | Moraine Lake, pink wild rose and Strong and Free | Rear |
| [British Columbia](https://bcpl8s.ca/Passenger-2025.html) | Beautiful British Columbia, flag, red baseline | Both |
| [Manitoba](https://www.mpi.mb.ca/licence-plates/) | [Prairie, river, bison and Friendly Manitoba](https://news.gov.mb.ca/news/index.html?item=22661&posted=1996-09-17) | Both |
| [New Brunswick](https://plateatlas.org/countries/ca/region/new-brunswick/) | Bilingual header, gold sweep, dark red serial | Rear |
| [Newfoundland and Labrador](https://plateatlas.org/countries/ca/region/newfoundland-and-labrador/) | Pitcher plant and black lower wordmark | Rear |
| [Nova Scotia](https://novascotia.ca/sns/rmv/registration/plate.asp) | [Blue schooner and ocean playground motto](https://www.plateshack.com/y2k/Nova_Scotia2/ns2y2k.html) | Rear |
| [Ontario](https://plateatlas.org/countries/ca/region/ontario/) | Crown, blue lettering and Yours to Discover | Both |
| [Prince Edward Island](https://www.princeedwardisland.ca/en/publication/types-of-pei-license-plates) | Green serial, island shield and Canada footer | Rear |
| [Quebec](https://plateatlas.org/countries/ca/region/quebec/) | Fleur-de-lis, blue frame and Je me souviens | Rear |
| [Saskatchewan](https://plateatlas.org/countries/ca/region/saskatchewan/) | Wheat sheaves, green lettering and Land of Living Skies | Rear |

## Rendering

The shell uses material 12 for the printed face. Its 304.8 × 152.4 mm rectangle is sampled in rest coordinates, so the artwork follows the rear carrier through a dent. Front coordinates flip horizontally. The optional front carrier follows a bumper vertex and uses the body shader. The garage updates one canvas texture shared between the driver and puddle reflection. Traffic uses a separate texture.

Run `node tools/inspect.mjs nose plate` for front and rear mount close-ups. Run `npm run build` and `node tools/check-garage.mjs` to test the selectors, a stale save, a real reload and responsive layouts. Set `CHROME` to an alternate Chromium executable if required.
