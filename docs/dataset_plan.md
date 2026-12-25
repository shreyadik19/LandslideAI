# LandslideAI Dataset Plan (Phase 1)

Status: planning document. No model is trained in Phase 1, and no real dataset has been
downloaded or merged yet. The only file in `data/sample/` is synthetic and must never be
used to report accuracy.

## 1. Goal and scope

Build a reproducible point dataset for the eight northeastern states of India:

Arunachal Pradesh, Assam, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura.

Each row represents one **location and date**, with terrain, rainfall, soil-moisture and
historical-event features, plus a binary label:

- `label = 1`: a landslide event at that point on that date (from a catalogue)
- `label = 0`: a sampled non-event point (pseudo-absence), not a confirmed "no landslide"

The dataset supports a future binary classifier. It does **not** produce a calibrated
real-world probability of a landslide without further field validation.

## 2. Point-table schema

| Column | Type | Source | Notes |
|---|---|---|---|
| `location` | text | event catalogue or sampler | nearest named place, for readability |
| `state` | text | boundary overlay / catalogue | one of the eight states |
| `latitude`, `longitude` | double precision | event catalogue / sampler | WGS84 |
| `observation_date` | date | event catalogue / sampler | date the features describe |
| `elevation_m` | numeric | Copernicus GLO-30 DEM | metres above sea level |
| `slope_deg` | numeric | DEM-derived | degrees, 0-90 |
| `rainfall_same_day_mm` | numeric | CHIRPS / IMD | daily total |
| `rainfall_3day_mm` | numeric | CHIRPS / IMD | inclusive 3-day total |
| `rainfall_7day_mm` | numeric | CHIRPS / IMD | inclusive 7-day total |
| `soil_moisture_pct` | numeric | ERA5-Land / SMAP | converted to percent, units recorded |
| `landslide_history_5km` | integer | derived from catalogue | events strictly before the sample date |
| `label` | 0/1 | catalogue or sampler | see section 4 |
| `data_source` | text | processing script | e.g. "COOLR + CHIRPS + GLO-30 v1" |

Additional internal columns (not model features): `event_id`, `catalogue_source`,
`sampling_method`, `split` (`train` / `validation` / `test`).

## 3. Sources

| Need | Primary source | Alternative | What must be recorded |
|---|---|---|---|
| Landslide events | NASA Global Landslide Catalog / COOLR, filtered to the eight states | Geological Survey of India inventory (Bhukosh / NLSM) where accessible | export date, catalogue version, licence/terms, number of usable rows |
| Elevation and slope | Copernicus GLO-30 DEM | SRTM 30 m | tile list, resolution, DEM version, slope algorithm |
| Rainfall | CHIRPS daily (~5 km) | IMD gridded rainfall | product version, units, time zone used for daily aggregation |
| Soil moisture | ERA5-Land volumetric soil water | NASA SMAP | variable name, layer depth, unit conversion, timestamp convention |
| State boundaries | Survey of India GeoJSON via National Water Data Portal (obtained) | - | file version, date obtained, licence/terms |
| District/location names | Survey of India / administrative reference | - | version and date |

Access terms and licences differ by source and must be checked before publication or
redistribution. Do not assume that a public download implies permission to redistribute
derived data.

## 4. Label construction

### Positives

Use catalogue records that have:

1. coordinates inside one of the eight states,
2. a usable event date (at least day-level; records with only a year are excluded or handled
   separately and documented),
3. no duplicate of the same event reported by multiple catalogues.

Where catalogues disagree, keep one authoritative record per event and log the resolution
rule. Events whose coordinates are clearly town centroids rather than slope locations are
flagged and may be excluded.

### Negatives (pseudo-absences)

Random points inside the eight-state boundary are sampled with these constraints:

- minimum distance from any known event (for example 5 km) and, where possible, from the
  event's date neighbourhood,
- different dates from the positive event being compared,
- stratified across elevation and slope bands so that the model sees both gentle and steep
  terrain,
- not on water bodies or outside the state mask.

Negatives are **not confirmed absence**. Reported metrics therefore describe how well the
model separates catalogue events from sampled background points, not real forecast skill.

### Leakage controls

- `landslide_history_5km` counts only events strictly before `observation_date`.
- No feature may be derived from the label event itself.
- Coordinates are not used directly as model features; if needed, only coarse spatial
  aggregates are allowed.
- Deduplicate events near-duplicated across catalogues before sampling negatives.

## 5. Feature processing

- Reproject all rasters to a common CRS (WGS84 / EPSG:4326 for storage; equal-area or
  metric CRS for distance and slope calculations where appropriate).
- Compute slope from the DEM with GDAL/Rasterio; record the algorithm and any smoothing.
- Aggregate rainfall to the local calendar day explicitly; document the time zone.
- Compute 3-day and 7-day cumulative rainfall from the daily series, including the current
  day, and reject windows with missing days rather than silently filling them.
- Convert ERA5-Land volumetric soil water (m3/m3) to percent and document the layer depth.
- Store the raw download separately from processed tables. Processing must be repeatable
  from a script, never by hand-editing a spreadsheet.

## 6. Splits and evaluation

Use a temporal or spatial split, never a random row split:

- Temporal: train on earlier years, test on later years.
- Spatial: hold out entire districts or a buffered region.

Report:

- precision, recall, F1 and a confusion matrix at a stated threshold,
- ROC-AUC,
- class balance and the number of positives/negatives in each split,
- a Random Forest baseline against XGBoost,
- SHAP explanations later, described as model behaviour rather than physical causation.

A model trained on pseudo-absences with catalogue-only positives must not be presented as a
calibrated landslide probability or as an official warning.

## 7. Known biases and limitations

- **Reporting bias**: events near roads, towns and settlements are more likely to be
  reported; remote slopes are under-represented.
- **Sparse records**: remote parts of Arunachal Pradesh and Mizoram have few catalogue
  entries, so the model may generalise poorly there.
- **Date inaccuracies**: many catalogue records have approximate dates; day-level features
  may be misaligned.
- **Catalogue heterogeneity**: different agencies use different definitions, coordinate
  precision and severity scales.
- **Pseudo-absence assumption**: sampled negatives may include unrecognised landslides.
- **Resolution mismatch**: point events against ~5 km rainfall and 30 m terrain data.
- **No field validation** in this academic phase.

## 8. Metadata and reproducibility

For every dataset record, `data/README.md` must list:

- source name and version,
- access date,
- spatial and temporal resolution,
- licence / terms of use,
- processing steps and script path,
- known gaps or exclusions.

The 20-row synthetic file in `data/sample/` is development-only. Its values are invented,
its labels are arbitrary, and any model metric computed on it is meaningless.

## 9. Phase 1 boundary

Phase 1 delivers this plan, the empty `data/raw` / `data/processed` layout documentation and
the synthetic development sample. Downloading, merging, training and evaluating on the real
dataset are Phase 2 tasks.
