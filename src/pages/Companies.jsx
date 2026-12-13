import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, EmptyState, Input, PageHeading, Select, Spinner } from "../components/UI";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { listCompanies } from "../services/campusService";

export default function Companies() {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("All sectors");
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const debouncedQuery = useDebouncedValue(query);
  const sectors = ["All sectors", ...new Set(companies.map((company) => company.sector))];

  async function loadData() {
    setLoading(true);
    setLoadError("");
    try {
      setCompanies(await listCompanies());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, []);

  const visible = useMemo(() => companies.filter((company) => {
    const matchesText = `${company.name} ${company.roles} ${company.eligibility} ${company.sector}`.toLowerCase().includes(debouncedQuery.toLowerCase());
    return matchesText && (sector === "All sectors" || company.sector === sector);
  }), [debouncedQuery, sector]);

  return (
    <>
      <PageHeading eyebrow="YOUR NEXT OPPORTUNITY" title="Company visits" description="Meet teams, learn about their work, and find opportunities that fit your goals." />
      <Card className="content-card"><div className="section-heading"><div><p className="eyebrow">ON-CAMPUS CONNECT</p><h2>Upcoming visits</h2></div><div className="toolbar"><Input label="Search companies" name="company-search" placeholder="Company, role, eligibility…" value={query} onChange={(event) => setQuery(event.target.value)} /><Select label="Sector" name="company-sector" className="compact-select" value={sector} onChange={(event) => setSector(event.target.value)}>{sectors.map((item) => <option key={item}>{item}</option>)}</Select></div></div>
        {loading ? <Spinner label="Loading company visits" /> : loadError ? <div className="error-state"><strong>Couldn’t load company visits</strong><p>{loadError}</p><Button type="button" variant="secondary" onClick={loadData}>Retry</Button></div> : <><div className="company-grid">{visible.map((company) => <article className="company-card" key={company.id}><div className="company-card-heading"><span className="company-emoji">{company.emoji}</span><span className="badge badge-cyan">{company.sector}</span></div><h3>{company.name}</h3><p className="muted">{company.roles}</p><div className="company-info"><p><span>◷</span><span><small>VISIT DATE</small><strong>{new Date(`${company.visitDate}T12:00:00`).toLocaleDateString("en", { month: "long", day: "numeric" })}</strong></span></p><p><span>✓</span><span><small>ELIGIBILITY</small><strong>{company.eligibility}</strong></span></p><p><span>↗</span><span><small>PROGRAM</small><strong>{company.package}</strong></span></p></div><Link className="button button-secondary full-button" to={`/companies/${company.id}`}>View company details →</Link></article>)}</div>
          {!visible.length && <EmptyState title="No companies match" description="Try another search term or sector." />}</>}
      </Card>
    </>
  );
}
