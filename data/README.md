# Data folder

Phase 1 contains no real landslide dataset. Nothing here may be used to claim accuracy or
real-world predictive skill.

## Layout

```
data/
├── raw/          downloaded source files, kept unchanged (created in Phase 2)
├── processed/    merged point table and splits (created in Phase 2)
└── sample/
    └── synthetic_dev_sample.csv   20 invented development rows
```

The `raw/` and `processed/` folders will be created when real sources are downloaded. Do
not edit raw files by hand; record each download and its checksum.

## Synthetic development sample

`sample/synthetic_dev_sample.csv` has 20 rows. Every value is invented, the labels are
arbitrary, and the file exists only to test loading and column handling. It is labelled
`synthetic` in its `data_source` column and must never be presented as observed data or
used for evaluation.

Columns mirror the planned point table:

`location, state, latitude, longitude, observation_date, elevation_m, slope_deg,
rainfall_same_day_mm, rainfall_3day_mm, rainfall_7day_mm, soil_moisture_pct,
landslide_history_5km, label, data_source`

## Metadata rule (mandatory for real data)

Every dataset placed in `raw/` or `processed/` must be recorded in the table below (add a
row per file) with source, access date, resolution, licence and processing steps.

| File | Source and version | Accessed | Resolution | Licence / terms | Processing | Gaps / exclusions |
|---|---|---|---|---|---|---|
| (example) `coolr_events_ne.csv` | NASA COOLR export vX | YYYY-MM-DD | point events | verify and record | filtered to 8 states | undated records removed |

No file may be committed if its licence does not allow it. When in doubt, keep it local and
document the access terms.

## Source plan

See `docs/dataset_plan.md` for sources, label construction, leakage controls, evaluation and
known biases.
