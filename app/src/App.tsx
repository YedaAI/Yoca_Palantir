import { Link, NavLink, Outlet } from "react-router-dom";

// Operator shell: brand lockup + nav + Outlet + one-line footer. Modeled on
// the Yopa demo so both Yeda flagships read as one product family.
export function App(): JSX.Element {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand-lockup" aria-label="Yoca home">
          <img src="/yoca-logo.svg" alt="" className="brand-logo" width="32" height="32" />
          <span className="brand-copy">
            <span className="brand-name">Yoca</span>
            <span className="brand-sub">Compliance Evidence Desk</span>
          </span>
        </Link>
        <nav className="app-nav" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : undefined)}>
            Overview
          </NavLink>
          <NavLink to="/queue" className={({ isActive }) => (isActive ? "active" : undefined)}>
            Queue
          </NavLink>
          <NavLink
            to="/attestations"
            className={({ isActive }) => (isActive ? "active" : undefined)}
          >
            Attestations
          </NavLink>
        </nav>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        <span>
          Local fixture · no Foundry tenant connected · see <code>docs/build-on-foundry.md</code>
        </span>
      </footer>
    </div>
  );
}
