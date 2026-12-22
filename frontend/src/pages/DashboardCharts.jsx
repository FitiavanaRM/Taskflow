const STATUS_ITEMS = [
  { id: 'todo', label: 'À faire', color: 'var(--chart-todo)' },
  { id: 'in_progress', label: 'En cours', color: 'var(--chart-progress)' },
  { id: 'review', label: 'À vérifier', color: 'var(--chart-review)' },
  { id: 'done', label: 'Terminé', color: 'var(--chart-done)' },
];

export default function DashboardCharts({ groupedTickets }) {
  const chartData = STATUS_ITEMS.map((status) => ({
    ...status,
    value: groupedTickets[status.id]?.length || 0,
  }));
  const total = chartData.reduce((sum, status) => sum + status.value, 0);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const segments = chartData.reduce((result, status) => {
    const previousOffset = result.length ? result[result.length - 1].offset + result[result.length - 1].length : 0;
    const length = total ? (status.value / total) * circumference : 0;
    return [...result, { ...status, length, offset: previousOffset }];
  }, []);

  return (
    <section className="analytics-section" aria-labelledby="analytics-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">VUE D’ENSEMBLE</p>
          <h2 id="analytics-title">Analyse du projet</h2>
        </div>
        <span className="analytics-total">{total} ticket{total === 1 ? '' : 's'} au total</span>
      </div>

      <div className="analytics-grid">
        <article className="analytics-card">
          <div className="analytics-card__heading"><h3>Répartition des tickets</h3><span>Par statut</span></div>
          {total === 0 ? <p className="chart-empty">Ajoutez un ticket pour afficher la répartition.</p> : (
            <div className="donut-layout">
              <div className="donut-chart" role="img" aria-label={`Répartition de ${total} tickets par statut`}>
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle className="donut-track" cx="60" cy="60" r={radius} />
                  {segments.map((status) => {
                    if (status.value === 0) return null;
                    return <circle key={status.id} className="donut-segment" cx="60" cy="60" r={radius}
                      stroke={status.color} strokeDasharray={`${status.length} ${circumference - status.length}`}
                      strokeDashoffset={-status.offset}><title>{status.label}: {status.value}</title></circle>;
                  })}
                </svg>
                <div className="donut-center"><strong>{total}</strong><span>tickets</span></div>
              </div>
              <ul className="chart-legend">
                {chartData.map((status) => <li key={status.id}><span style={{ background: status.color }} />{status.label}<strong>{status.value}</strong></li>)}
              </ul>
            </div>
          )}
        </article>

        <article className="analytics-card">
          <div className="analytics-card__heading"><h3>Tickets par statut</h3><span>Données du projet actif</span></div>
          <div className="bar-chart" role="img" aria-label="Nombre de tickets par statut">
            {chartData.map((status) => {
              const width = total > 0 ? Math.max((status.value / total) * 100, status.value ? 7 : 0) : 0;
              return (
                <div className="bar-row" key={status.id}>
                  <span className="bar-row__label">{status.label}</span>
                  <div className="bar-track" title={`${status.label} : ${status.value} ticket${status.value === 1 ? '' : 's'}`}><span className="bar-fill" style={{ width: `${width}%`, background: status.color }} /></div>
                  <strong>{status.value}</strong>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}
