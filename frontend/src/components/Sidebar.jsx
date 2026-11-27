import React from 'react';
import { Link } from 'react-router-dom';

const operations = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', to: '/dashboard/' },
  { id: 'inventory', label: 'Inventory', icon: 'inventory_2', to: '/inventory' },
  { id: 'shipments', label: 'Shipments', icon: 'local_shipping' },
  { id: 'reports', label: 'Reports', icon: 'analytics' },
];

const system = [
  { id: 'suppliers', label: 'Suppliers', icon: 'groups' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export const sidebarSections = new Map(
  [...operations, ...system].filter(item => !item.to).map(item => [item.id, item]),
);

function NavigationGroup({ label, items, activePage, badges }) {
  const heading = `sidebar-${label.toLowerCase()}`;
  return (
    <section className="sidebar__group" aria-labelledby={heading}>
      <h3 className="sidebar__eyebrow" id={heading}>{label}</h3>
      <ul className="sidebar__nav">
        {items.map(item => {
          const badge = badges[item.id];
          return (
            <li key={item.id}>
              <Link
                className="sidebar__link"
                to={item.to ?? `/dashboard/?section=${item.id}`}
                aria-current={activePage === item.id ? 'page' : undefined}
                aria-label={badge?.description}
              >
                <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
                {badge && (
                  <span className="sidebar__badge" data-tone={badge.tone}>
                    {badge.critical && <span className="sidebar__critical-dot" aria-hidden="true" />}
                    {badge.count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function UserProfile({ user }) {
  const name = user.name?.trim() || 'Saajan Singh';
  const email = user.email?.trim() || 'saajan@stockwise.app';
  const nameParts = name.split(/\s+/);
  const firstInitial = Array.from(nameParts[0])[0];
  const lastInitial = nameParts.length > 1 ? Array.from(nameParts.at(-1))[0] : '';

  return (
    <section className="sidebar__profile" aria-label="User profile">
      <span className="sidebar__profile-avatar" aria-hidden="true">
        {(firstInitial + lastInitial).toUpperCase()}
      </span>
      <div className="sidebar__profile-info">
        <p className="sidebar__profile-name" title={name}>{name}</p>
        <p className="sidebar__profile-email" title={email}>{email}</p>
      </div>
    </section>
  );
}

export default function Sidebar({ storeName = 'Main Warehouse', activePage, inventory, activeShipments, user }) {
  const badges = {};
  if (inventory) {
    const criticalCount = inventory.filter(item => item.status === 'critical').length;
    badges.inventory = {
      count: inventory.length,
      critical: criticalCount > 0,
      description: `Inventory, ${inventory.length} items, ${criticalCount} critical`,
    };
    badges.shipments = {
      count: activeShipments,
      tone: 'amber',
      description: `Shipments, ${activeShipments} active`,
    };
  }

  return (
    <div className="sidebar__inner">
      <div>
        <header className="sidebar__header">
          <h2 className="sidebar__title" id="sidebar-store-name">{storeName}</h2>
        </header>
        <nav className="sidebar__navigation" aria-label="Warehouse navigation">
          <NavigationGroup label="Operations" items={operations} activePage={activePage} badges={badges} />
          <NavigationGroup label="System" items={system} activePage={activePage} badges={badges} />
        </nav>
      </div>
      {user && <UserProfile user={user} />}
    </div>
  );
}
