import { stableId } from './rng';

// Demo staff. Any password signs in. Mr. Indra Adhikari (admin) is the
// default signed-in user; the others let you see the other roles' views.
const ROWS = [
    ['indra.adhikari', 'Indra Adhikari', 'admin', 'BFDA-0001', 'Thimphu', 'BFDA Head Office'],
    ['karma.dorji', 'Karma Dorji', 'supervisor', 'BFDA-0102', 'Paro', 'Paro Regional Office'],
    ['pema.wangmo', 'Pema Wangmo', 'focal_officer', 'BFDA-0203', 'Sarpang', 'Gelephu Regional Office'],
    ['sonam.tshering', 'Sonam Tshering', 'inspector', 'BFDA-0304', 'Thimphu', 'Thimphu Dzongkhag Office'],
    ['tashi.lhamo', 'Tashi Lhamo', 'inspector', 'BFDA-0305', 'Chukha', 'Phuentsholing Office'],
    ['dorji.wangchuk', 'Dorji Wangchuk', 'inspector', 'BFDA-0306', 'Mongar', 'Mongar Regional Office'],
    ['deki.choden', 'Deki Choden', 'read_only', 'BFDA-0407', 'Thimphu', 'BFDA Head Office'],
    ['ugyen.dorji', 'Ugyen Dorji', 'inspector', 'BFDA-0308', 'Punakha', 'Punakha Dzongkhag Office'],
];

export const DEFAULT_USERNAME = 'indra.adhikari';
export const DEMO_PASSWORD = 'Demo@1234';

export const buildUsers = () => ROWS.map(([username, full_name, role, employee_id, dzongkhag, office], i) => ({
    id: stableId(`user:${username}`),
    username,
    email: `${username}@bfda.gov.bt`,
    full_name,
    employee_id,
    role,
    dzongkhag,
    office,
    phone: `177${String(10101 + i * 1111).padStart(5, '0')}`,
    is_active: username !== 'ugyen.dorji',
    created_at: `2025-0${(i % 8) + 1}-1${i}T09:00:00Z`,
    updated_at: '2026-11-20T09:00:00Z',
}));
