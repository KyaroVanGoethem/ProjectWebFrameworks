import { createClient } from "@supabase/supabase-js";

const YEAR = 2026;
const API_BASE = `https://f1api.dev/api/${YEAR}`;

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    "Zet SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY als omgevingsvariabelen.",
  );
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function fetchApi(path, key) {
  const response = await fetch(`${API_BASE}${path}`);

  if (!response.ok) {
    throw new Error(
      `F1 API-fout voor ${path}: ${response.status} ${response.statusText}`,
    );
  }

  const body = await response.json();
  const rows = body?.[key];

  if (!Array.isArray(rows)) {
    throw new Error(`De API-respons voor ${path} bevat geen lijst "${key}".`);
  }

  return rows;
}

async function upsert(table, rows, onConflict) {
  if (rows.length === 0) {
    console.log(`${table}: niets om op te slaan`);
    return;
  }

  const { error } = await supabase.from(table).upsert(rows, { onConflict });

  if (error) {
    throw new Error(`Opslaan van ${table} mislukt: ${error.message}`);
  }

  console.log(`${table}: ${rows.length} rijen opgeslagen`);
}

function toSqlDate(value) {
  if (!value) return null;

  const dayFirst = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (dayFirst) {
    const [, day, month, year] = dayFirst;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  throw new Error(`Onbekend datumformaat voor geboortedatum: ${value}`);
}

function parseLengthKm(value) {
  if (value == null) return null;

  const parsed = Number.parseFloat(String(value).replace(",", "."));
  if (!Number.isFinite(parsed)) return null;

  return parsed > 100 ? parsed / 1000 : parsed;
}

function toTimestamp(slot) {
  if (!slot?.date || !slot?.time) return null;

  const timestamp = new Date(`${slot.date}T${slot.time}`);
  if (Number.isNaN(timestamp.getTime())) {
    throw new Error(
      `Ongeldige sessiedatum of -tijd: ${slot.date} ${slot.time}`,
    );
  }

  return timestamp.toISOString();
}

const [apiRaces, apiDrivers, apiTeams, apiDriverStandings, apiTeamStandings] =
  await Promise.all([
    fetchApi("", "races"),
    fetchApi("/drivers", "drivers"),
    fetchApi("/teams", "teams"),
    fetchApi("/drivers-championship", "drivers_championship"),
    fetchApi("/constructors-championship", "constructors_championship"),
  ]);

const teamById = new Map(apiTeams.map((team) => [team.teamId, team]));
const driverById = new Map(
  apiDrivers.map((driver) => [driver.driverId, driver]),
);

const teams = apiTeams.map((team) => ({
  id: team.teamId,
  name: team.teamName,
  nationality: team.teamNationality ?? null,
  first_appearance: team.firstAppearance ?? null,
  constructors_championships: team.constructorsChampionships ?? null,
  drivers_championships: team.driversChampionships ?? null,
}));

const drivers = apiDrivers.map((driver) => ({
  id: driver.driverId,
  name: driver.name,
  surname: driver.surname ?? null,
  nationality: driver.nationality ?? null,
  birthday: toSqlDate(driver.birthday) || null,
  number: driver.number ?? null,
  short_name: driver.shortName ?? null,
  image_url: driver.image || null,
  team_id: teamById.has(driver.teamId) ? driver.teamId : null,
  team: teamById.get(driver.teamId)?.teamName ?? driver.teamId ?? null,
}));

const circuitsById = new Map();

for (const race of apiRaces) {
  const circuit = race.circuit;

  if (!circuit?.circuitId) {
    throw new Error(`Race ${race.raceId} heeft geen circuitId.`);
  }

  circuitsById.set(circuit.circuitId, {
    id: circuit.circuitId,
    name: circuit.circuitName,
    country: circuit.country,
    city: circuit.city ?? null,
    length_km: parseLengthKm(circuit.circuitLength),
    laps: race.laps ?? null,
    image_url: null,
    lap_record: circuit.lapRecord || null,
    first_participation_year: circuit.firstParticipationYear ?? null,
    corners: circuit.corners ?? null,
    fastest_lap_driver_id: circuit.fastestLapDriverId || null,
    fastest_lap_team_id: circuit.fastestLapTeamId || null,
    fastest_lap_year: circuit.fastestLapYear ?? null,
  });
}

const races = apiRaces.map((race) => ({
  id: race.raceId,
  season: YEAR,
  round: race.round,
  name: race.raceName,
  date: race.schedule?.race?.date || null,
  laps: race.laps ?? null,
  circuit_id: race.circuit.circuitId,
  winner_driver_id: driverById.has(race.winner?.driverId)
    ? race.winner.driverId
    : null,
  winner_team_id: teamById.has(race.teamWinner?.teamId)
    ? race.teamWinner.teamId
    : null,
}));

const sessionTypes = [
  ["fp1", "FP1"],
  ["fp2", "FP2"],
  ["fp3", "FP3"],
  ["qualy", "Qualifying"],
  ["sprintQualy", "SprintQualifying"],
  ["sprintRace", "SprintRace"],
  ["race", "Race"],
];

const sessions = [];

for (const race of apiRaces) {
  for (const [scheduleKey, type] of sessionTypes) {
    const startsAt = toTimestamp(race.schedule?.[scheduleKey]);

    // De API kan sessies zonder datum of tijd teruggeven.
    if (!startsAt) continue;

    sessions.push({
      race_id: race.raceId,
      type,
      starts_at: startsAt,
    });
  }
}

const driverStandings = apiDriverStandings.map((standing) => {
  const driver = driverById.get(standing.driverId);
  const team = teamById.get(standing.teamId);

  if (!driver) {
    throw new Error(
      `Coureur ${standing.driverId} uit de standen ontbreekt in de coureurslijst.`,
    );
  }

  return {
    season: YEAR,
    position: standing.position,
    driver_id: standing.driverId,
    driver_name: `${driver.name} ${driver.surname ?? ""}`.trim(),
    team: team?.teamName ?? standing.teamId,
    team_id: team ? standing.teamId : null,
    points: standing.points,
    wins: standing.wins ?? 0,
  };
});

const teamStandings = apiTeamStandings.map((standing) => ({
  season: YEAR,
  position: standing.position,
  team: teamById.get(standing.teamId)?.teamName ?? standing.teamId,
  team_id: teamById.has(standing.teamId) ? standing.teamId : null,
  points: standing.points,
  wins: standing.wins ?? 0,
}));

await upsert("teams", teams, "id");
await upsert("circuits", [...circuitsById.values()], "id");
await upsert("drivers", drivers, "id");
await upsert("races", races, "id");
await upsert("sessions", sessions, "race_id,type");
await upsert("driver_standings", driverStandings, "season,position");
await upsert("team_standings", teamStandings, "season,position");

console.log(`F1-seed voor ${YEAR} voltooid.`);
