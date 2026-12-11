import { NavLink, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { navItems } from '../SideBarPages';
import { isNavItemActive } from '../sidebarUtils';
import { ROLE_ADMIN } from '../../../pages/users/userConstants';

const SidebarNav = ({ userRole, onNavigate }) => {
  const location = useLocation();

  return (
    <div className="flex-1 overflow-y-auto px-4" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
      <div className="mb-2 mt-3 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-forest-2/50">
        Navigation
      </div>
      <nav className="space-y-0.5 pb-4">
        {navItems.filter(item =>
          (!item.adminOnly || userRole === ROLE_ADMIN) &&
          (!item.allowedRoles || item.allowedRoles.includes(userRole))
        ).map(({ id, label, icon: Icon, path, children, hideParentLink }) => {
          const isActive = isNavItemActive(path, location);
          const isChildActive = children?.some(child => isNavItemActive(child.path, location)) ?? false;
          const highlighted = isActive || isChildActive;

          if (children) {
            const parentContent = (
              <>
                <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 ${highlighted ? 'bg-white/15' : 'bg-[#C5D8CB]/50 group-hover:bg-[#C5D8CB]'}`}>
                  <Icon className="h-4 w-4 flex-shrink-0" />
                </div>
                <span className="flex-1 text-left text-[13px] font-semibold">{label}</span>
              </>
            );
            return (
              <div key={id}>
                <div
                  className={`group relative flex w-full items-center gap-1 rounded-2xl transition-all duration-200 ${highlighted
                    ? 'bg-forest text-white shadow-lg shadow-forest/20'
                    : 'text-ink/60 hover:bg-[#D6E8DB] hover:text-ink'
                    }`}
                >
                  {highlighted && (
                    <div className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-white/60" />
                  )}
                  {hideParentLink ? (
                    <div className="flex flex-1 items-center gap-3 rounded-2xl px-3 py-2.5">
                      {parentContent}
                    </div>
                  ) : (
                    <NavLink
                      to={path}
                      onClick={onNavigate}
                      className="flex flex-1 items-center gap-3 rounded-2xl px-3 py-2.5"
                    >
                      {parentContent}
                    </NavLink>
                  )}
                </div>
                <div className="ml-4 mt-0.5 space-y-0.5 border-l border-[#C5D8CB] pl-3">
                  {children.map(({ id: childId, label: childLabel, icon: ChildIcon, path: childPath }) => {
                    const childActive = isNavItemActive(childPath, location);
                    return (
                      <NavLink
                        key={childId}
                        to={childPath}
                        onClick={onNavigate}
                        className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 ${childActive
                          ? 'bg-forest/10 text-forest'
                          : 'text-ink/50 hover:bg-[#D6E8DB] hover:text-ink'
                          }`}
                      >
                        <ChildIcon className="h-3.5 w-3.5 flex-shrink-0" />
                        <span>{childLabel}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          }

          return (
            <NavLink
              key={id}
              to={path}
              onClick={onNavigate}
              className={`group relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 transition-all duration-200 ${isActive
                ? 'bg-forest text-white shadow-lg shadow-forest/20'
                : 'text-ink/60 hover:bg-[#D6E8DB] hover:text-ink'
                }`}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-white/60" />
              )}
              <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-200 ${isActive ? 'bg-white/15' : 'bg-[#C5D8CB]/50 group-hover:bg-[#C5D8CB]'}`}>
                <Icon className="h-4 w-4 flex-shrink-0" />
              </div>
              <span className="flex-1 text-left text-[13px] font-semibold">{label}</span>
              <ChevronRight className={`h-3.5 w-3.5 transition-all duration-200 ${isActive ? 'opacity-100' : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'}`} />
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

export default SidebarNav;
