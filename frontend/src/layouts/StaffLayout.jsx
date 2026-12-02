import { NavLink, Outlet } from 'react-router-dom';
import { staffLinks } from '../features/admin/staffLinks.js';

export default function StaffLayout() {
  return (
    <>
      <div className="border-b border-rule bg-[#fffdf7]">
        <nav className="site-container flex flex-wrap gap-x-4 gap-y-1 py-2 sm:gap-x-6" aria-label="Staff navigation">
          {staffLinks.map(({ label, path }) => (
            <NavLink key={path} to={path} end className="inline-flex min-h-11 items-center text-sm font-bold text-muted hover:text-brand aria-[current=page]:text-brand aria-[current=page]:underline">
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </>
  );
}
