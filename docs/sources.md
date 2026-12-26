# Data and attribution

[Open the globe](https://meanwhile.aidenjang.com/) · [Exploration guide](explore.md) · [Limits](#limits)

| Layer | Source |
| --- | --- |
| Satellite basemap | NASA Earth Observatory [Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/) (August 2004 terrain) and [Black Marble](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) (2016 night lights), lit for the displayed solar time |
| Live earthquakes | USGS HTTPS feeds and EMSC WebSocket / catalogue |
| Archived earthquakes | USGS and EMSC FDSN endpoints |
| Live storms, volcanoes, wildfires, floods | GDACS, retaining the credited reporting agency |
| Archived hazards | NASA EONET |
| Float Dive | [Argo profile data](https://doi.org/10.17882/42182) via the [Marine Institute’s North Atlantic subset](https://erddap.marine.ie/erddap/info/argoFloats/) |
| Storm Radar | [RainViewer international radar network](https://www.rainviewer.com/) ([API terms](https://www.rainviewer.com/api.html), [limits](https://www.rainviewer.com/api/transition-faq.html)) · [NOAA MRMS US detail](https://mapservices.weather.noaa.gov/eventdriven/rest/services/radar/radar_base_reflectivity_time/ImageServer) |
| Orbital Pass | [CelesTrak ISS orbital elements](https://celestrak.org/NORAD/elements/) with [Where the ISS at?](https://wheretheiss.at/) as a fallback, and SGP4 predictions |
| Tide Watch and River Pulse | [NOAA water levels and tide predictions](https://api.tidesandcurrents.noaa.gov/api/dev) and [USGS continuous streamflow](https://api.waterdata.usgs.gov/) |
| Seafloor Flight | [GEBCO 2026 elevation and source-type grid](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid), resampled regional cutaway with labelled exaggeration; not for navigation |
| Close Encounter / Earth’s Shadow | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) apparent positions and [NASA’s March 2025 lunar eclipse](https://eclipse.gsfc.nasa.gov/LEplot/LEplot2001/LE2025Mar14T.pdf); eclipse red tint is illustrative |
| Glacier Flow | [NASA ITS_LIVE](https://its-live.jpl.nasa.gov/) annual Greenland velocity mosaics v2.1 |
| Atmospheric River | [NOAA GFS](https://www.nco.ncep.noaa.gov/pmb/products/gfs/) through [NSF Unidata](https://thredds.ucar.edu/); bounded current and dated forecasts |
| El Niño Pulse | [NOAA PMEL TAO/TRITON](https://www.pmel.noaa.gov/gtmba/) daily buoy temperatures, aggregated by month |
| Ocean Bloom / Spring Wave | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) Aqua MODIS chlorophyll/natural color and Terra MODIS 16-day NDVI |
| Reef Heat | [NOAA Coral Reef Watch](https://coralreefwatch.noaa.gov/product/5km/index.php) daily heat stress through [PolarWatch](https://polarwatch.noaa.gov/erddap/) and Florida Keys sea-surface temperature through [Pacific Islands OceanWatch](https://oceanwatch.pifsc.noaa.gov/erddap/info/CRW_sst_v3_1/index.html) |
| Vanishing Sea | [European Commission JRC Global Surface Water](https://global-surface-water.appspot.com/download), Landsat-derived annual classification; original data credits JRC / Google |
| Wind Atlas | [NOAA GFS](https://www.nco.ncep.noaa.gov/pmb/products/gfs/) via [NSF Unidata](https://www.unidata.ucar.edu/data/nsf-unidatas-thredds-data-server) for the current 10 m surface forecast and a dated 250 hPa forecast |
| Rainbelt and Lightning Live | [NASA IMERG precipitation imagery](https://gpm.nasa.gov/data/visualization/worldview) and [NOAA GOES-East GLM](https://www.star.nesdis.noaa.gov/goes/) |
| Air Watch | [EPA AirNow hourly PM₂.₅ observations](https://www.airnow.gov/about-the-data/) |
| Current Rider | [NOAA Global Drifter Program](https://www.aoml.noaa.gov/global-drifter-program/) recorded trajectories |
| Smoke Crossing and Tsunami Arrival | [NOAA GOES-East wildfire observations](https://www.weather.gov/bgm/pastNonPrecipJune05072023), NOAA ETOPO bathymetry, and [NOAA DART buoy readings](https://www.ncei.noaa.gov/products/natural-hazards/tsunamis-earthquakes-volcanoes/tsunamis/recent-significant-events/chile-feb-2010-dart-summary) |
| Aurora forecast | NOAA SWPC OVATION |
| Sun Watch | NOAA SWPC real-time solar wind, primary GOES X-ray flux, NASA/GSFC Solar Dynamics Observatory |
| Tonight’s Sky | Local solar and lunar calculations, [JPL planetary elements](https://ssd.jpl.nasa.gov/planets/orbits/), [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) reference checks |
| Shadow Chase | NASA GSFC 2027 eclipse path table and interactive-map Besselian elements, predictions by Fred Espenak. Both sources are linked in the view. |
| Lights Return | [NASA Scientific Visualization Studio Black Marble HD](https://svs.gsfc.nasa.gov/4658/), using Suomi NPP VIIRS observations, and the [Román et al. recovery study](https://doi.org/10.1371/journal.pone.0218883) |
| Moonfall | [NASA LRO global mosaic](https://svs.gsfc.nasa.gov/4720/), [LRO stereo elevations and imagery via USGS](https://astrogeology.usgs.gov/search/map/moon_apollo_17_lroc_nac_landing_site_orthomosaic_50cm), and the [Apollo 17 rover routes reconstructed by Haase et al.](https://doi.org/10.1029/2018EA000408) |
| Meteor Nights | [International Meteor Organization 2026 and 2027 calendars](https://www.imo.net/calendar/), with calculated local radiant and moonlight geometry |
| Midnight Sun | [NOAA solar calculation details](https://gml.noaa.gov/grad/solcalc/calcdetails.html). Calculated geometric solar elevation and bearing at Tromsø, with an enlarged solar disc and an illustrated fjord. |
| Star Trails | [Yale Bright Star Catalogue](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html). The bundled star positions rotate with local sidereal time over illustrated landscapes in Tromsø and Ushuaia. |
| Million-Mile View | NASA EPIC / NOAA DSCOVR [Moon transit archive](https://epic.gsfc.nasa.gov/galleries/2015/lunar_transit) and [natural-color imagery API](https://epic.gsfc.nasa.gov/about/api) |
| Deep Time | [Müller et al. (2019) EarthByte plate model](https://zenodo.org/records/11601026) (CC BY 4.0), continental reconstructions sampled through the GPlates Web Service |
| Swell Lines | NOAA NCEP GFS-Wave through [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api) (CC BY 4.0, sampled display) and measured [Scripps CDIP wave data](https://cdip.ucsd.edu/) |
| Tōhoku recorded waves | [EarthScope waveform archive](https://service.earthscope.org/fdsnws/dataselect/docs/1/help/), Global Seismographic Network [IU](https://www.fdsn.org/networks/detail/IU/) and [II](https://www.fdsn.org/networks/detail/II/) channels |
| Coastlines and replay cities | Natural Earth, public domain |
| Plate boundaries | PB2002, Bird (2003), simplified for display |
| Tōhoku rupture and shaking | USGS finite-fault model and preferred ShakeMap Atlas MMI contours |
| Katrina replay | NOAA National Hurricane Center Atlantic HURDAT2 best track, NASA Terra MODIS imagery |
| Tonga replay | NOAA GOES-17 ABI bands 13 and 8, one-minute ASOS via Iowa Environmental Mesonet, Wright et al. (2022) |
| Kīlauea replay | USGS lower East Rift Zone chronology, HVO helicopter footage, 3DEP reference relief, Hawaiʻi Statewide GIS historic coast |
| Iceberg Drift | UK Polar Data Centre A-68A and descendant tracks, NASA Earth Observatory images from Terra MODIS, Landsat 8 and NOAA-20 VIIRS |
| Megaflash | GOES-16 ABI infrared, Peterson et al. GOES-16 GLM reanalysis, and U.S. Census state boundaries |
| Stars | Yale Bright Star Catalogue, BSC5 |
| Constellation figures | d3-celestial, copyright (c) 2015 Olaf Frohn, BSD 3-Clause |

Storm Radar defaults to RainViewer’s international network, with two hours of observed composites at
ten-minute intervals. Coverage varies by country and excludes much of the ocean; striped areas mark
where the provider lists no radar coverage. The mask is approximate and does not report station outages.
Frame times describe composite generation, so individual contributing radars can be older. NOAA MRMS
remains available for detailed contiguous-US scans. Neither mode predicts future rain. RainViewer is
used under its free personal/educational API terms, with visible attribution and bounded requests.

The sun, moon, planets, and eclipse geometry are calculated locally. The 8 April 2024 replay uses
NASA’s two-minute path predictions from 16:40 to 19:54 UTC, with approximate shading.
[Bundled path samples and NASA source](../src/geo/aprilEclipseData.ts).

The Tōhoku view compresses the modeled rupture times and exaggerates depth by four to make the
fault visible. The shaking contours show estimated intensity for the event. [USGS Tōhoku record](https://earthquake.usgs.gov/earthquakes/eventpage/usc0001xgp).

Katrina’s replay interpolates the storm center and available 34- and 64-knot quadrant radii between
published fixes. The readout keeps each fix’s estimated maximum sustained winds and central
pressure. The radii are missing at the Buras fix, so that view omits the overlays.
[NHC Katrina report](https://www.nhc.noaa.gov/data/tcr/AL122005_Katrina.pdf) ·
[NASA Terra MODIS opening image](https://science.nasa.gov/earth/earth-observatory/hurricane-katrina-15395/).

Tonga’s satellite views use colorized crops of the original infrared scans and differences
between consecutive water-vapor scans. The scan labels use UTC start times. The globe’s ring
estimates the first atmospheric Lamb wave using the published origin time and travel time to the
antipode. The station charts retain the measured minute-by-minute pressure, converted to hPa.
[NOAA GOES archive](https://registry.opendata.aws/noaa-goes/) ·
[ASOS archive](https://mesonet.agron.iastate.edu/request/asos/1min.phtml) ·
[Wright et al.](https://doi.org/10.1038/s41586-022-05012-5).

Kīlauea’s map dates use Hawaiʻi Standard Time. Lava entered Kapoho Bay late on June 3. The
June 4 evening snapshot is the first dated map in the replay with the new delta. The comparison
uses the Hawaiʻi Statewide GIS coastline derived from 1983 USGS maps and the final mapped 2018
Fissure 8 deposit. The shaded relief provides a fixed reference surface across the dates.
[USGS lava maps](https://doi.org/10.5066/P9S7UQKQ) ·
[Historic coastline metadata](https://files.hawaii.gov/dbedt/op/gis/data/coastline.pdf) ·
[HVO June 4 overflight](https://www.usgs.gov/media/videos/kilauea-volcano-lava-entering-kapoho-bay).

Iceberg Drift covers November 5, 2020 through April 16, 2021. It smooths movement between
consecutive positions in the source catalogue and leaves missing dates as gaps. The catalogue
interpolated some isolated cloudy days. A hollow marker shows the last position available at the
selected date. A-68A’s area appears only on dates with a Sentinel-1 radar measurement. [Smith and Bigg, UK Polar Data Centre](https://doi.org/10.5285/d56d9e3f-80d2-4076-9e70-24f662c0e362) ·
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) ·
[NASA approach](https://science.nasa.gov/earth/earth-observatory/iceberg-a-68a-nears-south-georgia-147535/) ·
[NASA breakup](https://science.nasa.gov/earth/earth-observatory/iceberg-goes-with-the-flow-147715/) ·
[NASA fragments](https://science.nasa.gov/earth/earth-observatory/pieces-of-iceberg-a-68a-147785/).

Megaflash’s infrared backdrop is a false-color GOES-16 scan from 08:52 UTC. The animation
samples the time-coded optical trace in the published GOES-16 reanalysis in approximate
250 ms bins. Occluded or ambiguous colors can leave gaps. The 829 ± 8 km extent and
7.39-second duration come from the study.
[Peterson et al.](https://doi.org/10.1175/BAMS-D-25-0037.1) ·
[NOAA GOES-16](https://www.nesdis.noaa.gov/news/noaa-satellites-help-certify-worlds-longest-lightning-flash) ·
[WMO certification](https://wmo.int/news/media-centre/wmo-certifies-megaflash-lightning-record-usa).

Sun Watch follows SWPC’s active upstream spacecraft and the primary GOES 0.1–0.8 nm band.
Each plot shows its own observation time. The solar disk is an archived image from September
10, 2025, and the motion of the schematic stream reflects the latest wind sample. The separate
OVATION view shows the aurora forecast.
[NOAA solar wind](https://www.swpc.noaa.gov/products/solar-wind) ·
[GOES X-rays](https://www.swpc.noaa.gov/products/goes-x-ray-flux) ·
[NASA/GSFC/SDO image](https://www.jpl.nasa.gov/images/pia26681-image-of-sun-from-nasas-solar-dynamics-observatory/).

Colour represents magnitude. Other hazards use distinct shapes, with neutral interface controls.

Under **Earthquake display & sky guides**, **Regional cutaway** opens the pinned earthquake's region, or the
centre of the view. Orbit to inspect events at their reported depths. The neutral well has 300 km
reference guides down to 900 km; it does not represent geological layers. Switch the cutaway off
in the same menu, or turn depth off. The flat map temporarily hides the opening. Constellations
trace on enable, and camera coordinates appear briefly while you move the view. Reduced motion
keeps all actions available with these effects skipped.

## Limits

The reconciliation rule can combine nearby aftershocks with a mainshock. Both agencies'
readings remain visible; [reconciliation policy](../SYSTEM.md#reconciliation) explains the tradeoff.
An unanswered feed is shown separately from a feed that reports no events.

Historical coverage is uneven, especially before 1970. Archived hazards use EONET rather than
the live GDACS catalogue, and aurora is only a forecast. Eclipse shadows are approximate
illustrations. This is an exploration tool, not an emergency alert or eclipse forecast service.

The default week window downloads a larger earthquake seed than the daily window. Optional
slab, plate-motion, and constellation data load when requested. WebGL is required for the globe;
if it cannot start, the event list and filters remain available.
