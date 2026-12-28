# Regional tide residual interpolation (December 28, 2026)

## Method
Retain the NOAA MLLW astronomical prediction as the baseline. At each eligible live gauge, subtract its contemporaneous NOAA harmonic prediction from the observation (both in feet at that gauge's local MLLW). The regional correction solves a small Dirichlet graph Laplacian with those residuals as fixed anchors. Each unobserved node is the conductance-weighted average of adjacent nodes, where conductance is inverse conceptual link distance. A pivoted direct solve avoids slow iteration in weakly connected cases. Influence shares derive from unit-anchor basis solutions. The existing nine-hour exponential future decay is unchanged.

The graph uses five measured gauges (Clearwater Beach 8726724, Cedar Key 8727520, St Petersburg 8726520, Port Manatee 8726384, Old Port Tampa 8726607), three virtual junctions (off Egmont, Tampa Bay entrance, central Tampa Bay), and a virtual leaf for Honeymoon Island 8726809 linked to Clearwater. The original five-gauge topology was tested below. The Honeymoon leaf changes no other equilibrium; it transfers Clearwater's regional residual, not a measurement at Honeymoon. These are approximate water-connected conceptual links, not surveyed routes or a hydrodynamic model. See [NOAA TCARI interpolation background](https://www.nauticalcharts.noaa.gov/learn/docs/ellipsoidally-referenced-surveys/riley-greenaway-wood-poor-mans-vdatum.pdf#page=8).

Only known prediction sites Clearwater, Honeymoon, St Petersburg, Port Manatee and Old Port Tampa with pin within 5 km use the regional correction. Other places retain the statewide method. The user-facing estimate remains one curve. No new mode or toggle. The correction pertains to the official prediction site rather than an arbitrary pin. NOAA fallback applies where there are no qualifying observations, substantial disagreement (>1.25 ft spread), large measured departure (>2 ft absolute), or insufficient anchor coverage. A fresh directly linked gauge (including Clearwater for Honeymoon) has 100% graph influence and remains usable independently of distant gauges; a single remote anchor alone does not establish regional coverage. Observations must be fresh (<66 min), quality-flag eligible, and matched to harmonic predictions; a 30–66 min per-anchor taper reduces that anchor's correction contribution when its reading ages. These operational guards are conservative design choices rather than independently calibrated thresholds.

## Back-test, not prospective validation
Using NOAA hourly_height and predictions interval=h at each of the five gauges (GMT, English feet, MLLW), mask one station at a time and estimate its same-time measured-minus-predicted residual from the other four. Three independent date windows: Nov 14–27 2026 (335 complete hours), Jul 10–23 2026 (335), and Oct 7–13 2024 (167). 4,185 withheld station-hours, not independent observations. The fixed topology was selected conceptually, not trained on target data.

| Method | Overall MAE (ft) | p90 absolute error (ft) |
| --- | ---: | ---: |
| NOAA astronomical only | .680 | 1.154 |
| V2 (same-five-gauge subset) | .309 | .812 |
| nearest, all five permitted | .161 | .367 |
| regional harmonic graph | .150 | .340 |
| geographically damped graph | .239 | .507 |

Clearwater MAE V2 .619 / nearest .219 / graph .177 ft. Regional graph improved 51.5% vs the restricted V2 simulation, 6.8% vs nearest. No claim of improving every station, the full statewide live V2, or a particular ungauged shore. Maximum error in raw graph 4.397 ft. Operational guards, live six-minute data quality/timing, nearby-pin boundary, and the ungauged Honeymoon leaf are not part of these headline metrics. Six-hour persistence improved mean error in this sample but worsened tails in severe weather; the previous nine-hour decay was retained. Independent prospective tests and actual survey/model evidence are still needed for accuracy claims. Do not use as a navigation, flood or beach-access safety decision tool.

Source API: https://api.tidesandcurrents.noaa.gov/api/prod/datagetter with station, begin_date, end_date, product=hourly_height or predictions&interval=h, datum=MLLW, time_zone=gmt, units=english, format=json. [NOAA Tampa Bay operational model](https://tidesandcurrents.noaa.gov/ofs/tbofs/tbofs.html) offers useful regional guidance but its validated output should not be assumed at Honeymoon. The application does not add model water-level output to the residual.

## Regression tests
Run `node tests/regional-graph.cjs` and `node tests/regional-entry.cjs`. The latter executes both actual inline entry scripts with deterministic mock NOAA responses and minimal DOM; it does not verify pixel rendering, Leaflet, or real-time NOAA availability.
