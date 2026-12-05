# Map and Explore hotfix

- Map tiles now use standard OpenStreetMap tiles instead of CARTO Voyager tiles that were returning `API KEY REQUIRED`.
- Explore destination cards now link using a normalized destination slug derived from the destination name, so known detail records such as `Manali` and `Kerala` are loaded instead of passing a MongoDB object ID to the detail page.
- This patch does not guarantee worldwide geocoding or live booking provider integration; those require runtime/API verification.
