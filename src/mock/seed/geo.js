import { stableId } from './rng';

// [name, code, approx. centre lat, lon, gewogs]. Names match the GeoJSON in
// src/common/bt.json closely enough for the risk map's name normaliser.
const DZONGKHAG_ROWS = [
    ['Bumthang', 'BT33', 27.718, 90.683, ['Chhoekhor', 'Chhumig', 'Tang', 'Ura']],
    ['Chukha', 'BT12', 26.945, 89.461, ['Bjachho', 'Darla', 'Phuentsholing', 'Sampheling']],
    ['Dagana', 'BT22', 26.903, 89.876, ['Drujeygang', 'Karmaling', 'Lhamoi Dzingkha', 'Tsendagang']],
    ['Gasa', 'BTGA', 28.051, 89.838, ['Khamaed', 'Khatoed', 'Laya']],
    ['Haa', 'BT13', 27.326, 89.041, ['Bji', 'Katsho', 'Samar', 'Uesu']],
    ['Lhuentse', 'BT44', 27.845, 91.120, ['Gangzur', 'Jarey', 'Khoma', 'Minjay']],
    ['Mongar', 'BT42', 27.268, 91.209, ['Chaskhar', 'Mongar', 'Ngatshang', 'Saleng']],
    ['Paro', 'BT11', 27.511, 89.326, ['Doteng', 'Lamgong', 'Shapa', 'Wangchang']],
    ['Pemagatshel', 'BT43', 26.933, 91.329, ['Chhimung', 'Dechheling', 'Khar', 'Shumar']],
    ['Punakha', 'BT23', 27.685, 89.833, ['Guma', 'Kabisa', 'Talog', 'Toewang']],
    ['Samdrup Jongkhar', 'BT45', 27.056, 91.900, ['Dewathang', 'Gomdar', 'Orong', 'Pemathang']],
    ['Samtse', 'BT14', 27.062, 89.014, ['Dorokha', 'Norgaygang', 'Samtse', 'Tashicholing']],
    ['Sarpang', 'BT31', 26.913, 90.416, ['Chuzanggang', 'Gelephu', 'Jigmechholing', 'Shompangkha']],
    ['Thimphu', 'BT15', 27.681, 89.462, ['Chang', 'Dagala', 'Kawang', 'Mewang']],
    ['Trashigang', 'BT41', 27.212, 91.812, ['Bartsham', 'Kanglung', 'Radhi', 'Samkhar']],
    ['Trashi Yangtse', 'BTTY', 27.651, 91.566, ['Bumdeling', 'Khamdang', 'Ramjar', 'Yangtse']],
    ['Trongsa', 'BT32', 27.464, 90.459, ['Drakteng', 'Korphu', 'Langthil', 'Nubi']],
    ['Tsirang', 'BT21', 26.985, 90.141, ['Barshong', 'Kilkhorthang', 'Mendrelgang', 'Rangthangling']],
    ['Wangdue Phodrang', 'BT24', 27.649, 90.205, ['Bjena', 'Gangtey', 'Nahi', 'Phangyuel']],
    ['Zhemgang', 'BT34', 27.065, 90.837, ['Bardo', 'Goshing', 'Nangkor', 'Trong']],
];

const VILLAGE_SUFFIXES = ['Toed', 'Maed', 'Gom'];

export const DZONGKHAGS = DZONGKHAG_ROWS.map(([name, code, lat, lon, gewogs]) => {
    const id = stableId(`dzongkhag:${code}`);
    return {
        id, name, code, lat, lon,
        gewogs: gewogs.map((gName, gi) => {
            const gewogId = stableId(`gewog:${code}:${gName}`);
            return {
                id: gewogId,
                name: gName,
                code: `${code}-${String(gi + 1).padStart(2, '0')}`,
                villages: VILLAGE_SUFFIXES.map(suffix => ({
                    id: stableId(`village:${gewogId}:${suffix}`),
                    name: `${gName} ${suffix}`,
                })),
            };
        }),
    };
});

export const dzongkhagById = (id) => DZONGKHAGS.find(d => d.id === id);
export const dzongkhagByName = (name) => DZONGKHAGS.find(d => d.name === name);
export const gewogById = (id) => {
    for (const d of DZONGKHAGS) {
        const g = d.gewogs.find(x => x.id === id);
        if (g) return { ...g, dzongkhag: d };
    }
    return null;
};
export const villageById = (id) => {
    for (const d of DZONGKHAGS) for (const g of d.gewogs) {
        const v = g.villages.find(x => x.id === id);
        if (v) return { ...v, gewog: g, dzongkhag: d };
    }
    return null;
};
