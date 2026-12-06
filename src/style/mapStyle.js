// 100% Offline MapLibre Style Specification powered by Martin Local Tile Server
// Basemap data: OpenStreetMap + Natural Earth served from data/pmtiles/world.pmtiles
// POI data: PostGIS served from PostgreSQL maps database

export const THEMES = {
  osm: {
    id: 'osm',
    name: 'OpenStreetMap Classic',
    desc: 'Original OpenStreetMap Colors (Oceans, Roads, Forests, Borders)',
    ocean: '#a5bfdd',
    earth: '#f2efe9',
    landuse: '#cdebb0',
    water: '#9ec3de',
    borders: '#7d6184',
    borderWidth: 1.2,
    borderDash: [2, 1],
    roads: '#fea957',
    roadWidth: 1.2,
    countryText: '#2d3748',
    countryHalo: '#ffffff',
    cityText: '#1a202c',
    cityHalo: '#ffffff',
    placeCircle: '#dc2626',
    placeHalo: '#fecaca',
    placeText: '#991b1b',
  },
  dark: {
    id: 'dark',
    name: 'OSM Modern Dark',
    desc: 'Sleek Dark Mode with Glowing Blueprints & Vector Accents',
    ocean: '#080c14',
    earth: '#141d2e',
    landuse: '#1a2a24',
    water: '#0c1524',
    borders: '#2e4168',
    borderWidth: 1.2,
    borderDash: [1, 0],
    roads: '#38bdf8',
    roadWidth: 1.2,
    countryText: '#94a3b8',
    countryHalo: '#080c14',
    cityText: '#e2e8f0',
    cityHalo: '#080c14',
    placeCircle: '#06b6d4',
    placeHalo: '#0891b2',
    placeText: '#38bdf8',
  },
  blueprint: {
    id: 'blueprint',
    name: 'Cyber Blueprint',
    desc: 'Futuristic Grid & Neon Roads',
    ocean: '#04101e',
    earth: '#09213d',
    landuse: '#0c2d3a',
    water: '#05192d',
    borders: '#00f2fe',
    borderWidth: 1.4,
    borderDash: [3, 2],
    roads: '#38ef7d',
    roadWidth: 1.4,
    countryText: '#38ef7d',
    countryHalo: '#04101e',
    cityText: '#fbbf24',
    cityHalo: '#04101e',
    placeCircle: '#f59e0b',
    placeHalo: '#fbbf24',
    placeText: '#fbbf24',
  },
}

export function createMapStyle({
  themeKey = 'osm',
  serverUrl = 'http://localhost:3000',
}) {
  const theme = THEMES[themeKey] || THEMES.osm

  return {
    version: 8,
    name: `MapStack Offline - ${theme.name}`,
    // Martin serves glyphs dynamically from local /data/fonts
    glyphs: `${serverUrl}/font/{fontstack}/{range}`,
    // Martin serves sprite sheets dynamically from local /data/sprites
    sprite: `${serverUrl}/sprite/sprites`,
    sources: {
      // 1. Local OpenStreetMap PMTiles (Earth, Water, Roads, Boundaries, Places)
      world: {
        type: 'vector',
        tiles: [`${serverUrl}/world/{z}/{x}/{y}`],
        minzoom: 0,
        maxzoom: 6,
      },
      // 2. Local PostGIS Countries Table
      countries: {
        type: 'vector',
        tiles: [`${serverUrl}/countries/{z}/{x}/{y}`],
        minzoom: 0,
        maxzoom: 14,
      },
    },
    layers: [
      // Layer 1: Water / Ocean Background
      {
        id: 'osm-ocean',
        type: 'background',
        paint: {
          'background-color': theme.ocean,
        },
      },
      // Layer 2: OSM Earth / Landmass
      {
        id: 'osm-earth',
        type: 'fill',
        source: 'world',
        'source-layer': 'earth',
        paint: {
          'fill-color': theme.earth,
          'fill-opacity': 1,
        },
      },
      // Layer 3: OSM Landuse / Green Areas / Forests
      {
        id: 'osm-landuse',
        type: 'fill',
        source: 'world',
        'source-layer': 'landuse',
        paint: {
          'fill-color': theme.landuse,
          'fill-opacity': 0.8,
        },
      },
      // Layer 4: OSM Water Bodies (Lakes, Inlets, Rivers)
      {
        id: 'osm-water',
        type: 'fill',
        source: 'world',
        'source-layer': 'water',
        paint: {
          'fill-color': theme.water,
          'fill-opacity': 1,
        },
      },
      // Layer 5: OSM Roads / Highways / Motorways
      {
        id: 'osm-roads',
        type: 'line',
        source: 'world',
        'source-layer': 'roads',
        minzoom: 3,
        paint: {
          'line-color': theme.roads,
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.8, 6, 2],
          'line-opacity': 0.9,
        },
      },
      // Layer 6: OSM Country Boundaries
      {
        id: 'osm-boundaries',
        type: 'line',
        source: 'world',
        'source-layer': 'boundaries',
        paint: {
          'line-color': theme.borders,
          'line-width': theme.borderWidth,
          'line-dasharray': theme.borderDash,
          'line-opacity': 0.95,
        },
      },
      // Layer 7: OSM Country Labels
      {
        id: 'osm-country-labels',
        type: 'symbol',
        source: 'world',
        'source-layer': 'places',
        filter: ['==', ['get', 'kind'], 'country'],
        minzoom: 1,
        maxzoom: 6,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Arial Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, 9, 3, 12, 6, 15],
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.12,
          'text-max-width': 8,
        },
        paint: {
          'text-color': theme.countryText,
          'text-halo-color': theme.countryHalo,
          'text-halo-width': 2,
        },
      },
      // Layer 8: OSM City Labels
      {
        id: 'osm-city-labels',
        type: 'symbol',
        source: 'world',
        'source-layer': 'places',
        filter: ['!=', ['get', 'kind'], 'country'],
        minzoom: 3,
        maxzoom: 6,
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
          'text-font': ['Arial Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 9, 6, 12],
        },
        paint: {
          'text-color': theme.cityText,
          'text-halo-color': theme.cityHalo,
          'text-halo-width': 1.5,
        },
      },
    ],
  }
}
