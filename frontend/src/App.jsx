import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import './App.css';

const STATUSES = [
  { id: 'todo', label: 'À faire', color: 'slate' },
  { id: 'in_progress', label: 'En cours', color: 'blue' },
  { id: 'review', label: 'À vérifier', color: 'violet' },
  { id: 'done', label: 'Terminé', color: 'green' },
];

function getFullName(user) {
  if (!user) return 'Utilisateur';
  return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;
}

function formatDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

function getAuthHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

function TicketCard({ ticket, token, onStatusChange, onDragStart }) {
  const dueDate = formatDate(ticket.estimatedDate);
  const statusName = STATUSES.find((status) => status.id === ticket.status)?.label || ticket.status;

  return (
    <article
      className="ticket-card"
      draggable
      onDragStart={(event) => onDragStart(event, ticket._id)}
      aria-label={`Ticket ${ticket.title}`}
    >
      <div className="ticket-card__topline">
        <span className="ticket-card__project">TASK-{ticket._id.slice(-5).toUpperCase()}</span>
        <span className="drag-handle" aria-hidden="true">⠿</span>
      </div>

      <h3>{ticket.title}</h3>
      {ticket.description && <p className="ticket-card__description">{ticket.description}</p>}

      <div className="ticket-card__meta">
        {dueDate && <span className="ticket-card__date"><span aria-hidden="true">◷</span>{dueDate}</span>}
        {ticket.assignees?.length > 0 && (
          <div className="avatar-stack" aria-label="Personnes affectées">
            {ticket.assignees.slice(0, 3).map((assignee) => (
              <span className="avatar" title={getFullName(assignee)} key={assignee._id}>
                {getFullName(assignee).charAt(0).toUpperCase()}
              </span>
            ))}
            {ticket.assignees.length > 3 && <span className="avatar avatar--more">+{ticket.assignees.length - 3}</span>}
          </div>
        )}
      </div>

      <label className="ticket-card__status-label" htmlFor={`status-${ticket._id}`}>Changer le statut</label>
      <select
        id={`status-${ticket._id}`}
        className="ticket-card__status-select"
        value={ticket.status}
        onChange={(event) => onStatusChange(ticket, event.target.value, token)}
        aria-label={`Statut de ${ticket.title}: ${statusName}`}
      >
        {STATUSES.map((status) => <option value={status.id} key={status.id}>{status.label}</option>)}
      </select>
    </article>
  );
}

function KanbanColumn({ status, tickets, token, onStatusChange, onDragStart, onDrop }) {
  return (
    <section
      className={`kanban-column kanban-column--${status.color}`}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => onDrop(event, status.id)}
      aria-label={`${status.label}, ${tickets.length} tickets`}
    >
      <header className="kanban-column__header">
        <div className="kanban-column__title">
          <span className="status-dot" />
          <h2>{status.label}</h2>
          <span className="kanban-column__count">{tickets.length}</span>
        </div>
        <span className="column-menu" aria-hidden="true">···</span>
      </header>

      <div className="kanban-column__content">
        {tickets.length === 0 ? (
          <p className="empty-column">Déposez un ticket ici</p>
        ) : tickets.map((ticket) => (
          <TicketCard
            key={ticket._id}
            ticket={ticket}
            token={token}
            onStatusChange={onStatusChange}
            onDragStart={onDragStart}
          />
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [token] = useState(() => localStorage.getItem('taskflow_token') || '');
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [tickets, setTickets] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(Boolean(token));
  const [loadedTicketProjectId, setLoadedTicketProjectId] = useState('');
  const [error, setError] = useState('');
  const [savingTicketId, setSavingTicketId] = useState('');

  const loadingTickets = Boolean(token && selectedProjectId && loadedTicketProjectId !== selectedProjectId);
  const groupedTickets = useMemo(() => Object.fromEntries(
    STATUSES.map((status) => [status.id, tickets.filter((ticket) => ticket.status === status.id)]),
  ), [tickets]);
  const doneCount = groupedTickets.done?.length || 0;

  useEffect(() => {
    if (!token) return undefined;
    let isActive = true;

    axios.get('/api/projects', { headers: getAuthHeaders(token) })
      .then(({ data }) => {
        if (!isActive) return;
        setProjects(data.projects);
        setSelectedProjectId((currentId) => (
          data.projects.some((project) => project._id === currentId)
            ? currentId
            : data.projects[0]?._id || ''
        ));
        setError('');
      })
      .catch((requestError) => {
        if (isActive) setError(requestError.response?.data?.message || 'Impossible de charger vos projets.');
      })
      .finally(() => {
        if (isActive) setLoadingProjects(false);
      });

    return () => { isActive = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !selectedProjectId) return undefined;
    let isActive = true;

    axios.get(`/api/projects/${selectedProjectId}/tickets`, { headers: getAuthHeaders(token) })
      .then(({ data }) => {
        if (isActive) {
          setTickets(data.tickets);
          setLoadedTicketProjectId(selectedProjectId);
          setError('');
        }
      })
      .catch((requestError) => {
        if (isActive) {
          setLoadedTicketProjectId(selectedProjectId);
          setError(requestError.response?.data?.message || 'Impossible de charger les tickets.');
        }
      });

    return () => { isActive = false; };
  }, [selectedProjectId, token]);

  async function changeTicketStatus(ticket, status, activeToken = token) {
    if (!activeToken || ticket.status === status || savingTicketId) return;
    setSavingTicketId(ticket._id);
    setError('');
    try {
      const { data } = await axios.patch(
        `/api/projects/${selectedProjectId}/tickets/${ticket._id}`,
        { status },
        { headers: getAuthHeaders(activeToken) },
      );
      setTickets((currentTickets) => currentTickets.map((currentTicket) => (
        currentTicket._id === ticket._id ? data.ticket : currentTicket
      )));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Le statut du ticket n’a pas pu être modifié.');
    } finally {
      setSavingTicketId('');
    }
  }

  function handleDragStart(event, ticketId) {
    event.dataTransfer.setData('text/plain', ticketId);
    event.dataTransfer.effectAllowed = 'move';
  }

  function handleDrop(event, status) {
    event.preventDefault();
    const ticketId = event.dataTransfer.getData('text/plain');
    const ticket = tickets.find((item) => item._id === ticketId);
    if (ticket) changeTicketStatus(ticket, status);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="TaskFlow, accueil">
          <span className="brand__mark"><span /><span /><span /></span>
          <span>taskflow</span>
        </a>

        <div className="workspace-label">ESPACE DE TRAVAIL</div>
        <nav className="sidebar-nav" aria-label="Navigation principale">
          <a className="sidebar-nav__item sidebar-nav__item--active" href="#dashboard">
            <span aria-hidden="true">▦</span> Tableau de bord
          </a>
        </nav>

        <div className="sidebar-section-title">
          <span>Mes projets</span>
          <span className="sidebar-section-title__count">{projects.length}</span>
        </div>
        <label className="project-select-label" htmlFor="project-select">Projet actif</label>
        <select
          id="project-select"
          className="project-select"
          value={selectedProjectId}
          onChange={(event) => setSelectedProjectId(event.target.value)}
          disabled={!projects.length}
        >
          {projects.length === 0 && <option value="">Aucun projet</option>}
          {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
        </select>

        <div className="sidebar-footer">
          <span className="sidebar-footer__avatar">TF</span>
          <span><strong>TaskFlow</strong><small>Gestion de projet</small></span>
          <span className="sidebar-footer__menu" aria-hidden="true">···</span>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>Tableau de bord</strong></div>
          <div className="topbar__actions">
            <span className={`connection-indicator ${token ? '' : 'connection-indicator--offline'}`}>
              <span /> {token ? 'Connecté' : 'Déconnecté'}
            </span>
            <button className="help-button" type="button" aria-label="Aide">?</button>
            <span className="user-avatar" aria-label="Utilisateur connecté">U</span>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">VOTRE ESPACE DE TRAVAIL</p>
              <h1>Tableau de bord</h1>
              <p className="page-subtitle">Suivez l’avancement de votre projet en un coup d’œil.</p>
            </div>
            <div className="project-heading">
              <span className="project-heading__icon" aria-hidden="true">▧</span>
              <label className="project-heading__label" htmlFor="active-project">Projet sélectionné</label>
              <select
                id="active-project"
                className="project-heading__select"
                value={selectedProjectId}
                onChange={(event) => setSelectedProjectId(event.target.value)}
                disabled={!projects.length}
              >
                {projects.length === 0 && <option value="">Aucun projet</option>}
                {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
              </select>
              <span className="project-heading__chevron" aria-hidden="true">⌄</span>
            </div>
          </div>

          {!token && (
            <div className="notice notice--info" role="status">
              Connectez-vous pour afficher les projets et les tickets de votre espace.
            </div>
          )}
          {error && <div className="notice notice--error" role="alert">{error}</div>}

          <section className="summary-grid" aria-label="Résumé des tickets">
            <article className="summary-card summary-card--total">
              <div className="summary-card__icon">▤</div>
              <div><span>Total des tickets</span><strong>{tickets.length}</strong></div>
              <small>Dans ce projet</small>
            </article>
            <article className="summary-card">
              <div className="summary-card__icon summary-card__icon--slate">◷</div>
              <div><span>À faire</span><strong>{groupedTickets.todo?.length || 0}</strong></div>
              <small>À démarrer</small>
            </article>
            <article className="summary-card">
              <div className="summary-card__icon summary-card__icon--blue">↗</div>
              <div><span>En cours</span><strong>{groupedTickets.in_progress?.length || 0}</strong></div>
              <small>En progression</small>
            </article>
            <article className="summary-card">
              <div className="summary-card__icon summary-card__icon--green">✓</div>
              <div><span>Terminés</span><strong>{doneCount}</strong></div>
              <small>Livrés</small>
            </article>
          </section>

          <section className="board-section" aria-label="Tableau Kanban">
            <div className="board-heading">
              <div>
                <h2>Tableau Kanban</h2>
                <p>Glissez un ticket ou changez son statut pour mettre à jour l’avancement.</p>
              </div>
              <span className="board-total">{tickets.length} ticket{tickets.length === 1 ? '' : 's'}</span>
            </div>

            {loadingProjects || loadingTickets ? (
              <div className="loading-state"><span className="spinner" /> Chargement du tableau…</div>
            ) : token && projects.length === 0 ? (
              <div className="empty-board"><div className="empty-board__icon">▧</div><h3>Pas encore de projet</h3><p>Les projets auxquels vous avez accès apparaîtront ici.</p></div>
            ) : token && tickets.length === 0 ? (
              <div className="empty-board"><div className="empty-board__icon">▤</div><h3>Votre tableau est prêt</h3><p>Les tickets du projet sélectionné apparaîtront dans les colonnes.</p></div>
            ) : token ? (
              <div className="kanban-board">
                {STATUSES.map((status) => (
                  <KanbanColumn
                    key={status.id}
                    status={status}
                    tickets={groupedTickets[status.id]}
                    token={token}
                    onStatusChange={changeTicketStatus}
                    onDragStart={handleDragStart}
                    onDrop={handleDrop}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-board"><div className="empty-board__icon">▦</div><h3>Votre espace vous attend</h3><p>Connectez-vous pour afficher votre tableau Kanban.</p></div>
            )}

            {savingTicketId && <p className="saving-message" role="status">Enregistrement du nouveau statut…</p>}
          </section>
        </div>
      </main>
    </div>
  );
}
