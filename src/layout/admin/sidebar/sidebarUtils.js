export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

import { navItems } from './SideBarPages';

const flatNavItems = navItems.flatMap(item => item.children ? [item, ...item.children] : [item]);

export const formatName = (name) => name ? name.replace(/\b\w/g, c => c.toUpperCase()) : name;

export const isNavItemActive = (path, location) => {
  const [itemPath, itemQuery] = path.split('?');
  const currentParams = new URLSearchParams(location.search);

  if (!itemQuery) {
    const pathMatches = location.pathname === itemPath || location.pathname.startsWith(itemPath + '/');
    if (!pathMatches) return false;
    // A bare path (e.g. "/assessments") yields to a sibling item whose query
    // params more specifically match the current URL (e.g. "?inspector_id=me"),
    // so only one nav item is highlighted at a time.
    const hasMoreSpecificMatch = flatNavItems.some(item => {
      const [otherPath, otherQuery] = item.path.split('?');
      if (item.path === path || otherPath !== itemPath || !otherQuery) return false;
      const otherParams = new URLSearchParams(otherQuery);
      return [...otherParams.entries()].every(([k, v]) => currentParams.get(k) === v);
    });
    return !hasMoreSpecificMatch;
  }

  const navParams = new URLSearchParams(itemQuery);
  const paramsMatch = [...navParams.entries()].every(([k, v]) => currentParams.get(k) === v);
  return (location.pathname === itemPath && paramsMatch) ||
    (location.pathname.startsWith(itemPath + '/') && location.state?.from_farm_type === navParams.get('farm_type'));
};
