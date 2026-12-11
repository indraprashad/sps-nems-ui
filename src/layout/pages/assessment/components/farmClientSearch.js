import { farmList } from '../../../../services/farmServices';

const FARM_SEARCH_LIMIT = 100;

let farmsPromise = null;

const loadFarms = (limit) => {
  if (!farmsPromise) {
    farmsPromise = farmList('GET', { limit, page: 1 })
      .then(res => res.data?.items ?? [])
      .catch(err => { farmsPromise = null; throw err; });
  }
  return farmsPromise;
};

const matchesFarm = (f, term) => {
  const haystack = [
    f.profile?.farm_specification,
    f.profile?.owner_name,
    f.application_no,
    f.location?.dzongkhag,
    f.location?.gewog,
    f.location?.village,
  ].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(term);
};

export const createFarmFetcher = (mapItem, limit = FARM_SEARCH_LIMIT) => async (query) => {
  const all = await loadFarms(limit);
  const term = query?.trim().toLowerCase();
  const filtered = term ? all.filter(f => matchesFarm(f, term)) : all;
  return { items: filtered.map(mapItem), hasMore: false };
};
