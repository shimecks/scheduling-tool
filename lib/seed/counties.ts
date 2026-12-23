type Town = [name: string, lat: number, lng: number]

export type SeedCounty = {
  id: string // Census county code
  name: string
  state: string
  stateName: string
  tz: string
  areaCode: string
  towns: Town[]
}

const ET = 'America/New_York'
const CT = 'America/Chicago'
const MT = 'America/Phoenix'
const PT = 'America/Los_Angeles'

function county(
  id: string, name: string, state: string, stateName: string, tz: string, areaCode: string, towns: Town[],
): SeedCounty {
  return { id, name, state, stateName, tz, areaCode, towns }
}

export const COUNTIES: SeedCounty[] = [
  county('36047', 'Kings', 'NY', 'New York', ET, '718', [
    ['Park Slope', 40.672, -73.977], ['Bay Ridge', 40.626, -74.012], ['Flatbush', 40.641, -73.962],
    ['Williamsburg', 40.708, -73.953], ['Canarsie', 40.642, -73.903], ['Bensonhurst', 40.611, -73.994]]),
  county('36081', 'Queens', 'NY', 'New York', ET, '347', [
    ['Astoria', 40.764, -73.92], ['Flushing', 40.759, -73.817], ['Jamaica', 40.702, -73.789],
    ['Forest Hills', 40.718, -73.844], ['Bayside', 40.763, -73.774], ['Ozone Park', 40.68, -73.843]]),
  county('36059', 'Nassau', 'NY', 'New York', ET, '516', [
    ['Hempstead', 40.706, -73.619], ['Mineola', 40.749, -73.641], ['Hicksville', 40.768, -73.525],
    ['Freeport', 40.657, -73.583], ['Valley Stream', 40.664, -73.7], ['Massapequa', 40.681, -73.474]]),
  county('34003', 'Bergen', 'NJ', 'New Jersey', ET, '201', [
    ['Hackensack', 40.886, -74.043], ['Paramus', 40.944, -74.071], ['Fort Lee', 40.851, -73.975],
    ['Teaneck', 40.897, -74.016], ['Mahwah', 41.083, -74.15], ['Garfield', 40.881, -74.108]]),
  county('34013', 'Essex', 'NJ', 'New Jersey', ET, '973', [
    ['Newark', 40.736, -74.182], ['Montclair', 40.826, -74.212], ['Livingston', 40.796, -74.315],
    ['Bloomfield', 40.807, -74.186], ['Irvington', 40.732, -74.235], ['West Orange', 40.799, -74.239]]),
  county('34023', 'Middlesex', 'NJ', 'New Jersey', ET, '732', [
    ['New Brunswick', 40.486, -74.452], ['Edison', 40.519, -74.412], ['Woodbridge', 40.558, -74.285],
    ['Old Bridge', 40.415, -74.345], ['Piscataway', 40.55, -74.46], ['Perth Amboy', 40.515, -74.275]]),
  county('42101', 'Philadelphia', 'PA', 'Pennsylvania', ET, '215', [
    ['South Philadelphia', 39.923, -75.171], ['Germantown', 40.038, -75.176], ['Bustleton', 40.08, -75.03],
    ['West Philadelphia', 39.959, -75.224], ['Roxborough', 40.038, -75.222], ['Kensington', 39.998, -75.125]]),
  county('42091', 'Montgomery', 'PA', 'Pennsylvania', ET, '610', [
    ['Norristown', 40.121, -75.34], ['Lansdale', 40.235, -75.284], ['Pottstown', 40.248, -75.64],
    ['King of Prussia', 40.101, -75.375], ['Abington', 40.121, -75.125], ['Collegeville', 40.186, -75.452]]),
  county('12086', 'Miami-Dade', 'FL', 'Florida', ET, '305', [
    ['Little Havana', 25.774, -80.222], ['Hialeah', 25.858, -80.278], ['Kendall', 25.669, -80.357],
    ['Homestead', 25.475, -80.478], ['Doral', 25.819, -80.355], ['North Miami', 25.895, -80.19]]),
  county('12011', 'Broward', 'FL', 'Florida', ET, '954', [
    ['Fort Lauderdale', 26.122, -80.16], ['Hollywood', 26.018, -80.165], ['Pembroke Pines', 26.012, -80.296],
    ['Coral Springs', 26.265, -80.265], ['Plantation', 26.127, -80.233], ['Weston', 26.1, -80.39]]),
  county('13121', 'Fulton', 'GA', 'Georgia', ET, '404', [
    ['Midtown Atlanta', 33.77, -84.39], ['Roswell', 34.023, -84.352], ['Alpharetta', 34.075, -84.284],
    ['East Point', 33.68, -84.445], ['Sandy Springs', 33.924, -84.379], ['Union City', 33.58, -84.542]]),
  county('13089', 'DeKalb', 'GA', 'Georgia', ET, '770', [
    ['Decatur', 33.775, -84.296], ['Dunwoody', 33.94, -84.32], ['Tucker', 33.855, -84.217],
    ['Stone Mountain', 33.808, -84.17], ['Lithonia', 33.712, -84.105], ['Chamblee', 33.888, -84.299]]),
  county('17031', 'Cook', 'IL', 'Illinois', CT, '312', [
    ['Oak Park', 41.885, -87.784], ['Evanston', 42.045, -87.695], ['Cicero', 41.846, -87.754],
    ['Oak Lawn', 41.711, -87.758], ['Schaumburg', 42.04, -88.08], ['Hyde Park', 41.795, -87.602]]),
  county('17043', 'DuPage', 'IL', 'Illinois', CT, '630', [
    ['Naperville', 41.785, -88.148], ['Wheaton', 41.866, -88.107], ['Downers Grove', 41.796, -88.01],
    ['Elmhurst', 41.895, -87.945], ['Lombard', 41.88, -88.008], ['Bloomingdale', 41.95, -88.081]]),
  county('48201', 'Harris', 'TX', 'Texas', CT, '713', [
    ['Houston Heights', 29.798, -95.398], ['Pasadena', 29.685, -95.2], ['Humble', 29.985, -95.262],
    ['Spring', 30.065, -95.41], ['Cypress', 29.969, -95.697], ['Bellaire', 29.706, -95.459]]),
  county('48157', 'Fort Bend', 'TX', 'Texas', CT, '281', [
    ['Sugar Land', 29.6, -95.62], ['Richmond', 29.582, -95.761], ['Rosenberg', 29.55, -95.809],
    ['Missouri City', 29.59, -95.54], ['Fulshear', 29.69, -95.89], ['Needville', 29.405, -95.83]]),
  county('04013', 'Maricopa', 'AZ', 'Arizona', MT, '602', [
    ['Phoenix', 33.448, -112.074], ['Mesa', 33.415, -111.831], ['Glendale', 33.539, -112.186],
    ['Chandler', 33.306, -111.841], ['Scottsdale', 33.494, -111.926], ['Surprise', 33.629, -112.368]]),
  county('04021', 'Pinal', 'AZ', 'Arizona', MT, '520', [
    ['Casa Grande', 32.88, -111.757], ['Florence', 33.031, -111.387], ['Maricopa City', 33.058, -112.02],
    ['San Tan Valley', 33.17, -111.54], ['Coolidge', 32.978, -111.518], ['Eloy', 32.756, -111.555]]),
  county('06037', 'Los Angeles', 'CA', 'California', PT, '213', [
    ['Pasadena', 34.148, -118.144], ['Long Beach', 33.8, -118.17], ['Burbank', 34.181, -118.309],
    ['Torrance', 33.836, -118.34], ['Downey', 33.94, -118.133], ['Santa Clarita', 34.392, -118.543]]),
  county('06059', 'Orange', 'CA', 'California', PT, '714', [
    ['Anaheim', 33.836, -117.914], ['Santa Ana', 33.746, -117.868], ['Irvine', 33.684, -117.8],
    ['Fullerton', 33.875, -117.925], ['Huntington Beach', 33.7, -117.99], ['Mission Viejo', 33.6, -117.66]]),
]
