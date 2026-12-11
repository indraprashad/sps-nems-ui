import { DZONGKHAGS } from './geo';
import { createRng, stableId } from './rng';

const FIRST = ['Karma', 'Pema', 'Sonam', 'Tashi', 'Dorji', 'Ugyen', 'Kinley', 'Tshering', 'Dechen', 'Namgay', 'Jigme', 'Choki', 'Yeshi', 'Phuntsho', 'Sangay', 'Rinzin'];
const LAST = ['Wangchuk', 'Dorji', 'Lhamo', 'Choden', 'Tshering', 'Wangmo', 'Penjor', 'Zangmo', 'Tenzin', 'Gyeltshen', 'Dema', 'Norbu'];
const SPECS = {
    pig_farm: ['Pig Breeding', 'Pig Fattening', 'Pig Breeding & Fattening'],
    poultry_farm: ['Layer', 'Broiler', 'Layer & Broiler'],
};
const CATEGORIES = ['commercial', 'semi_commercial', 'subsistence'];
const OWNERSHIP = ['own_land', 'private_lease_land', 'government_lease_land'];
const LITERACY = ['uneducated', 'primary', 'secondary', 'degree', 'none_formal_education'];

export const FARM_COUNT = 72;

export const buildFarms = () => {
    const rng = createRng(7);
    const farms = [];
    for (let i = 0; i < FARM_COUNT; i++) {
        const dz = DZONGKHAGS[i % DZONGKHAGS.length];
        const gewog = rng.pick(dz.gewogs);
        const village = rng.pick(gewog.villages);
        const farmType = rng.chance(0.55) ? 'poultry_farm' : 'pig_farm';
        const registered = i < 64;
        const deregistered = i >= 60 && i < 62;
        const id = stableId(`farm:${i}`);
        const owner = `${rng.pick(FIRST)} ${rng.pick(LAST)}`;
        const cid = `1${String(rng.int(1000000000, 9999999999)).slice(0, 10)}`;
        const year = rng.int(2008, 2024);
        const capacity = farmType === 'poultry_farm' ? rng.int(5, 60) * 100 : rng.int(2, 40) * 10;
        const hasCoords = rng.chance(0.9);
        const lat = hasCoords ? (dz.lat + (rng.next() - 0.5) * 0.22).toFixed(6) : null;
        const lon = hasCoords ? (dz.lon + (rng.next() - 0.5) * 0.3).toFixed(6) : null;
        const createdAt = `${year}-0${rng.int(1, 9)}-1${rng.int(0, 9)}T08:00:00Z`;
        const regStatus = !registered ? 'non_registered' : deregistered ? 'deregistered' : 'registered';
        const state = !registered ? 'pending' : deregistered ? 'deregistered' : 'registered';
        farms.push({
            id,
            application_no: registered ? `PPFRS/${dz.code}/${year}/${String(1000 + i)}` : null,
            farm_type: farmType,
            location: { dzongkhag: dz.name, gewog: gewog.name, village: village.name },
            dzongkhag_id: dz.id, gewog_id: gewog.id, village_id: village.id,
            farm_registration_type: registered ? (rng.chance(0.6) ? 'old' : 'new') : null,
            remark: null,
            deregistration_reason: deregistered ? 'Owner stopped farming' : null,
            is_draft: false,
            state,
            de_register_status: deregistered ? 'approved' : 'pending',
            re_register_status: 'pending',
            update_status: 'pending',
            current_action: registered ? 'registration' : null,
            user_id: null,
            creator_id: null,
            is_inspected: false,
            farmer_cid: cid,
            farm_specification: rng.pick(SPECS[farmType]),
            latitude: lat,
            longitude: lon,
            location_name: `${village.name}, ${gewog.name}`,
            registrar_approved_date: registered ? createdAt : null,
            year_of_establishment: String(year),
            created_at: createdAt,
            updated_at: '2026-11-01T08:00:00Z',
            profile: {
                id: stableId(`profile:${i}`),
                farm_id: id,
                farm_category: rng.pick(CATEGORIES),
                farm_specification: rng.pick(SPECS[farmType]),
                carrying_capacity: capacity,
                land_ownership_type: rng.pick(OWNERSHIP),
                literacy_level: rng.pick(LITERACY),
                state: null,
                year_of_establishment: String(year),
                location_name: `${village.name}, ${gewog.name}`,
                owner_name: owner,
                owner_cid: cid,
                owner_contact: `17${rng.int(100000, 999999)}`,
                cid_verified: registered,
                registration_status: regStatus,
                registration_date: registered ? createdAt.slice(0, 10) : null,
                deregistration_date: deregistered ? '2026-06-30' : null,
                total_animals: Math.round(capacity * (0.5 + rng.next() * 0.45)),
                ppfrs_synced_at: registered ? '2026-11-01T08:00:00Z' : null,
                created_at: createdAt,
                updated_at: '2026-11-01T08:00:00Z',
            },
        });
    }
    return farms;
};
