import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client.js';
import { useAuth } from '../auth/useAuth.js';
import { useTheme } from '../auth/useTheme.js';
import DashboardCharts from './DashboardCharts.jsx';
import '../App.css';

const STATUSES = [
  { id: 'todo', label: 'À faire', color: 'slate' },
  { id: 'in_progress', label: 'En cours', color: 'blue' },
  { id: 'review', label: 'À vérifier', color: 'violet' },
  { id: 'done', label: 'Terminé', color: 'green' },
];

function normalizeStatus(status) {
  if (status === 'À faire') return 'todo';
  if (status === 'En cours') return 'in_progress';
  if (status === 'En validation') return 'review';
  if (status === 'Terminé') return 'done';
  return status;
}

function getFullName(user) {
  if (!user) return 'Utilisateur';
  return `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;
}

function getId(value) {
  return String(value?._id || value?.id || value || '');
}

function formatDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

function messageFromError(error, fallback) {
  return error.response?.data?.message || fallback;
}

function TicketCard({ ticket, onStatusChange, onDragStart, onOpen }) {
  const dueDate = formatDate(ticket.estimatedDate);
  const statusId = normalizeStatus(ticket.status);
  const statusName = STATUSES.find((status) => status.id === statusId)?.label || ticket.status;

  return (
    <article className="ticket-card" draggable onDragStart={(event) => onDragStart(event, ticket._id)}>
      <div className="ticket-card__topline">
        <span className="ticket-card__project">TASK-{ticket._id.slice(-5).toUpperCase()}</span>
        <span className="drag-handle" aria-hidden="true">⠿</span>
      </div>

      <h3><button className="ticket-card__title" type="button" onClick={() => onOpen(ticket)}>{ticket.title}</button></h3>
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
        value={statusId}
        onChange={(event) => onStatusChange(ticket, event.target.value)}
        aria-label={`Statut de ${ticket.title}: ${statusName}`}
      >
        {STATUSES.map((status) => <option value={status.id} key={status.id}>{status.label}</option>)}
      </select>
    </article>
  );
}

function KanbanColumn({ status, tickets, onStatusChange, onDragStart, onDrop, onOpenTicket }) {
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
        {tickets.length === 0 ? <p className="empty-column">Déposez un ticket ici</p> : tickets.map((ticket) => (
          <TicketCard
            key={ticket._id}
            ticket={ticket}
            onStatusChange={onStatusChange}
            onDragStart={onDragStart}
            onOpen={onOpenTicket}
          />
        ))}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(() => localStorage.getItem('taskflow_project_id') || '');
  const [tickets, setTickets] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadedTicketProjectId, setLoadedTicketProjectId] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');
  const [error, setError] = useState('');
  const [savingTicketId, setSavingTicketId] = useState('');
  const [projectDialog, setProjectDialog] = useState(null);
  const [ticketDialogOpen, setTicketDialogOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState(null);

  const loadingTickets = Boolean(selectedProjectId && loadedTicketProjectId !== selectedProjectId);
  const selectedProject = projects.find((project) => project._id === selectedProjectId);
  const isProjectOwner = selectedProject && getId(selectedProject.owner) === getId(user?.id);
  const isProjectAdmin = isProjectOwner || selectedProject?.members?.some((member) => (
    getId(member.user) === getId(user?.id) && member.role === 'admin'
  ));
  const groupedTickets = useMemo(() => Object.fromEntries(
    STATUSES.map((status) => [status.id, tickets.filter((ticket) => normalizeStatus(ticket.status) === status.id)]),
  ), [tickets]);
  const doneCount = groupedTickets.done?.length || 0;

  useEffect(() => {
    let isActive = true;

    async function checkApiStatus() {
      try {
        await api.get('/health');
        if (isActive) setApiStatus('online');
      } catch {
        if (isActive) setApiStatus('offline');
      }
    }

    checkApiStatus();
    const intervalId = window.setInterval(checkApiStatus, 30000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    api.get('/projects')
      .then(({ data }) => {
        if (!isActive) return;
        setProjects(data.projects);
        setSelectedProjectId((currentId) => {
          const nextId = data.projects.some((project) => project._id === currentId)
            ? currentId
            : data.projects[0]?._id || '';
          if (nextId) localStorage.setItem('taskflow_project_id', nextId);
          else localStorage.removeItem('taskflow_project_id');
          return nextId;
        });
      })
      .catch((requestError) => {
        if (isActive) setError(messageFromError(requestError, 'Impossible de charger vos projets.'));
      })
      .finally(() => {
        if (isActive) setLoadingProjects(false);
      });

    return () => { isActive = false; };
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return undefined;
    let isActive = true;
    api.get(`/projects/${selectedProjectId}/tickets`)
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
          setError(messageFromError(requestError, 'Impossible de charger les tickets.'));
        }
      });

    return () => { isActive = false; };
  }, [selectedProjectId]);

  function selectProject(projectId) {
    setSelectedProjectId(projectId);
    if (projectId) localStorage.setItem('taskflow_project_id', projectId);
    else localStorage.removeItem('taskflow_project_id');
  }

  async function changeTicketStatus(ticket, status) {
    if (ticket.status === status || savingTicketId) return;
    setSavingTicketId(ticket._id);
    setError('');
    try {
      const { data } = await api.patch(`/projects/${selectedProjectId}/tickets/${ticket._id}`, { status });
      setTickets((currentTickets) => currentTickets.map((currentTicket) => (
        currentTicket._id === ticket._id ? data.ticket : currentTicket
      )));
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le statut du ticket n’a pas pu être modifié.'));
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

  async function saveProject(values) {
    setError('');
    try {
      if (projectDialog.project) {
        const { data } = await api.patch(`/projects/${projectDialog.project._id}`, values);
        setProjects((current) => current.map((project) => project._id === data.project._id ? data.project : project));
      } else {
        const { data } = await api.post('/projects', values);
        setProjects((current) => [data.project, ...current]);
        selectProject(data.project._id);
      }
      setProjectDialog(null);
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le projet n’a pas pu être enregistré.'));
      throw requestError;
    }
  }

  async function deleteProject() {
    if (!selectedProject || !window.confirm(`Supprimer le projet « ${selectedProject.name} » et ses tickets ?`)) return;
    try {
      await api.delete(`/projects/${selectedProjectId}`);
      const remaining = projects.filter((project) => project._id !== selectedProjectId);
      setProjects(remaining);
      setTickets([]);
      setLoadedTicketProjectId('');
      selectProject(remaining[0]?._id || '');
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le projet n’a pas pu être supprimé.'));
    }
  }

  async function createTicket(values) {
    try {
      const { data } = await api.post(`/projects/${selectedProjectId}/tickets`, values);
      setTickets((current) => [data.ticket, ...current]);
      setTicketDialogOpen(false);
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le ticket n’a pas pu être créé.'));
      throw requestError;
    }
  }

  async function updateTicket(ticket, values) {
    try {
      const { data } = await api.patch(`/projects/${selectedProjectId}/tickets/${ticket._id}`, values);
      setTickets((current) => current.map((item) => item._id === ticket._id ? data.ticket : item));
      setActiveTicket(data.ticket);
      setError('');
      return data.ticket;
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le ticket n’a pas pu être modifié.'));
      throw requestError;
    }
  }

  async function removeTicket(ticket) {
    if (!window.confirm(`Supprimer le ticket « ${ticket.title} » ?`)) return;
    try {
      await api.delete(`/projects/${selectedProjectId}/tickets/${ticket._id}`);
      setTickets((current) => current.filter((item) => item._id !== ticket._id));
      setActiveTicket(null);
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le ticket n’a pas pu être supprimé.'));
      throw requestError;
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'U';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="TaskFlow, accueil">
          <span className="brand__mark"><span /><span /><span /></span><span>taskflow</span>
        </Link>
        <div className="workspace-label">ESPACE DE TRAVAIL</div>
        <nav className="sidebar-nav" aria-label="Navigation principale">
          <Link className="sidebar-nav__item sidebar-nav__item--active" to="/">
            <span aria-hidden="true">▦</span> Tableau de bord
          </Link>
        </nav>

        <div className="sidebar-section-title">
          <span>Mes projets</span><span className="sidebar-section-title__count">{projects.length}</span>
        </div>
        <label className="project-select-label" htmlFor="project-select">Projet actif</label>
        <select id="project-select" className="project-select" value={selectedProjectId}
          onChange={(event) => selectProject(event.target.value)} disabled={!projects.length}>
          {projects.length === 0 && <option value="">Aucun projet</option>}
          {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
        </select>

        <div className="sidebar-footer">
          <span className="sidebar-footer__avatar">{initials}</span>
          <span><strong>{getFullName(user)}</strong><small>{user?.email}</small></span>
          <button className="sidebar-logout" type="button" onClick={handleLogout}>Quitter</button>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>Tableau de bord</strong></div>
          <div className="topbar__actions">
            <span className={`connection-indicator connection-indicator--${apiStatus}`} role="status">
              <span />
              {apiStatus === 'online' ? 'Connecté' : apiStatus === 'offline' ? 'Hors ligne' : 'Vérification…'}
            </span>
              <button className="theme-toggle" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre'}>
                <span aria-hidden="true">{theme === 'dark' ? '☀' : '◐'}</span>{theme === 'dark' ? 'Clair' : 'Sombre'}
              </button>
              <span className="user-avatar" aria-label={getFullName(user)}>{initials}</span>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">VOTRE ESPACE DE TRAVAIL</p>
              <h1>Tableau de bord</h1>
              <p className="page-subtitle">Bonjour {user?.firstName || ''}, suivez l’avancement de votre projet en un coup d’œil.</p>
            </div>
            <div className="project-heading">
              <span className="project-heading__icon" aria-hidden="true">▧</span>
              <label className="project-heading__label" htmlFor="active-project">Projet sélectionné</label>
              <select id="active-project" className="project-heading__select" value={selectedProjectId}
                onChange={(event) => selectProject(event.target.value)} disabled={!projects.length}>
                {projects.length === 0 && <option value="">Aucun projet</option>}
                {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
              </select>
              {isProjectAdmin && <button className="icon-button" type="button" aria-label="Modifier le projet"
                onClick={() => setProjectDialog({ project: selectedProject })}>✎</button>}
              {isProjectOwner && <button className="icon-button icon-button--danger" type="button" aria-label="Supprimer le projet"
                onClick={deleteProject}>×</button>}
            </div>
          </div>

          {error && <div className="notice notice--error" role="alert">{error}</div>}

          <section className="summary-grid" aria-label="Résumé des tickets">
            <SummaryCard icon="▤" label="Total des tickets" value={tickets.length} note="Dans ce projet" />
            <SummaryCard icon="◷" tone="slate" label="À faire" value={groupedTickets.todo?.length || 0} note="À démarrer" />
            <SummaryCard icon="↗" tone="blue" label="En cours" value={groupedTickets.in_progress?.length || 0} note="En progression" />
            <SummaryCard icon="✓" tone="green" label="Terminés" value={doneCount} note="Livrés" />
          </section>

          <DashboardCharts groupedTickets={groupedTickets} />

          <section className="board-section" aria-label="Tableau Kanban">
            <div className="board-heading">
              <div><h2>Tableau Kanban</h2><p>Glissez un ticket ou changez son statut pour mettre à jour l’avancement.</p></div>
              <div className="board-heading__actions">
                <span className="board-total">{tickets.length} ticket{tickets.length === 1 ? '' : 's'}</span>
                <button className="primary-button primary-button--small" type="button" disabled={!selectedProjectId}
                  onClick={() => setTicketDialogOpen(true)}>＋ Nouveau ticket</button>
                <button className="secondary-button" type="button" onClick={() => setProjectDialog({ project: null })}>＋ Projet</button>
              </div>
            </div>

            {loadingProjects || loadingTickets ? (
              <div className="loading-state"><span className="spinner" /> Chargement du tableau…</div>
            ) : projects.length === 0 ? (
              <div className="empty-board"><div className="empty-board__icon">▧</div><h3>Pas encore de projet</h3><p>Créez votre premier projet pour commencer.</p><button className="primary-button" type="button" onClick={() => setProjectDialog({ project: null })}>Créer un projet</button></div>
            ) : tickets.length === 0 ? (
              <div className="empty-board"><div className="empty-board__icon">▤</div><h3>Votre tableau est prêt</h3><p>Ajoutez un ticket pour commencer à organiser le travail.</p><button className="primary-button" type="button" onClick={() => setTicketDialogOpen(true)}>Créer un ticket</button></div>
            ) : (
              <div className="kanban-board">
                {STATUSES.map((status) => (
                  <KanbanColumn key={status.id} status={status} tickets={groupedTickets[status.id]}
                    onStatusChange={changeTicketStatus} onDragStart={handleDragStart} onDrop={handleDrop}
                    onOpenTicket={setActiveTicket} />
                ))}
              </div>
            )}
            {savingTicketId && <p className="saving-message" role="status">Enregistrement du nouveau statut…</p>}
          </section>
        </div>
      </main>

      {projectDialog && <ProjectDialog project={projectDialog.project} onClose={() => setProjectDialog(null)} onSave={saveProject} />}
      {ticketDialogOpen && <TicketDialog onClose={() => setTicketDialogOpen(false)} onSave={createTicket} />}
      {activeTicket && <TicketDetailsDialog ticket={activeTicket} project={selectedProject} projectId={selectedProjectId} user={user}
        canDelete={getId(activeTicket.creator) === getId(user?.id)}
        onClose={() => setActiveTicket(null)} onDelete={removeTicket} onUpdate={updateTicket} />}
    </div>
  );
}

function SummaryCard({ icon, tone = '', label, value, note }) {
  return (
    <article className="summary-card">
      <div className={`summary-card__icon ${tone ? `summary-card__icon--${tone}` : ''}`}>{icon}</div>
      <div><span>{label}</span><strong>{value}</strong></div>
      <small>{note}</small>
    </article>
  );
}

function ProjectDialog({ project, onClose, onSave }) {
  const [name, setName] = useState(project?.name || '');
  const [description, setDescription] = useState(project?.description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSave({ name, description });
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le projet n’a pas pu être enregistré.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal title={project ? 'Modifier le projet' : 'Créer un projet'} onClose={onClose}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        {error && <div className="notice notice--error" role="alert">{error}</div>}
        <label htmlFor="project-name">Nom du projet</label>
        <input id="project-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} autoFocus />
        <label htmlFor="project-description">Description</label>
        <textarea id="project-description" rows="3" maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} />
        <div className="dialog-actions"><button className="secondary-button" type="button" onClick={onClose}>Annuler</button><button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
      </form>
    </Modal>
  );
}

function TicketDialog({ onClose, onSave }) {
  const [form, setForm] = useState({ title: '', description: '', estimatedDate: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSave({ ...form, estimatedDate: form.estimatedDate || undefined });
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le ticket n’a pas pu être créé.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal title="Créer un ticket" onClose={onClose}>
      <form className="dialog-form" onSubmit={handleSubmit}>
        {error && <div className="notice notice--error" role="alert">{error}</div>}
        <label htmlFor="ticket-title">Titre</label>
        <input id="ticket-title" required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} autoFocus />
        <label htmlFor="ticket-description">Description</label>
        <textarea id="ticket-description" rows="4" maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        <label htmlFor="ticket-date">Date estimée <span>(facultatif)</span></label>
        <input id="ticket-date" type="date" value={form.estimatedDate} onChange={(event) => setForm({ ...form, estimatedDate: event.target.value })} />
        <div className="dialog-actions"><button className="secondary-button" type="button" onClick={onClose}>Annuler</button><button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? 'Création…' : 'Créer le ticket'}</button></div>
      </form>
    </Modal>
  );
}

function TicketDetailsDialog({ ticket, project, projectId, user, canDelete, onClose, onDelete, onUpdate }) {
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [editingCommentId, setEditingCommentId] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isEditingTicket, setIsEditingTicket] = useState(false);
  const [ticketForm, setTicketForm] = useState(() => ({
    title: ticket.title,
    description: ticket.description || '',
    estimatedDate: ticket.estimatedDate ? new Date(ticket.estimatedDate).toISOString().slice(0, 10) : '',
    assignees: ticket.assignees?.map(getId) || [],
  }));
  const [ticketError, setTicketError] = useState('');
  const [isSavingTicket, setIsSavingTicket] = useState(false);
  const commentsUrl = `/projects/${projectId}/tickets/${ticket._id}/comments`;
  const projectUsers = [project?.owner, ...(project?.members || []).map((member) => member.user)]
    .filter(Boolean)
    .filter((member, index, list) => list.findIndex((item) => getId(item) === getId(member)) === index);

  useEffect(() => {
    let isActive = true;
    api.get(commentsUrl)
      .then(({ data }) => { if (isActive) setComments(data.comments); })
      .catch((requestError) => { if (isActive) setError(messageFromError(requestError, 'Commentaires indisponibles.')); })
      .finally(() => { if (isActive) setIsLoading(false); });
    return () => { isActive = false; };
  }, [commentsUrl]);

  async function addComment(event) {
    event.preventDefault();
    try {
      const { data } = await api.post(commentsUrl, { content });
      setComments((current) => [...current, data.comment]);
      setContent('');
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le commentaire n’a pas pu être ajouté.'));
    }
  }

  async function saveComment(commentId) {
    try {
      const { data } = await api.patch(`${commentsUrl}/${commentId}`, { content: editingContent });
      setComments((current) => current.map((comment) => comment._id === commentId ? data.comment : comment));
      setEditingCommentId('');
      setEditingContent('');
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le commentaire n’a pas pu être modifié.'));
    }
  }

  async function removeComment(commentId) {
    try {
      await api.delete(`${commentsUrl}/${commentId}`);
      setComments((current) => current.filter((comment) => comment._id !== commentId));
      setError('');
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le commentaire n’a pas pu être supprimé.'));
    }
  }

  async function deleteTicket() {
    try {
      await onDelete(ticket);
    } catch (requestError) {
      setError(messageFromError(requestError, 'Le ticket n’a pas pu être supprimé.'));
    }
  }

  async function saveTicket(event) {
    event.preventDefault();
    setTicketError('');
    setIsSavingTicket(true);
    try {
      await onUpdate(ticket, {
        title: ticketForm.title,
        description: ticketForm.description,
        estimatedDate: ticketForm.estimatedDate || null,
        assignees: ticketForm.assignees,
      });
      setIsEditingTicket(false);
    } catch (requestError) {
      setTicketError(messageFromError(requestError, 'Le ticket n’a pas pu être modifié.'));
    } finally {
      setIsSavingTicket(false);
    }
  }

  return (
    <Modal title="Détails du ticket" onClose={onClose} className="ticket-details-modal">
      <div className="ticket-detail-heading">
        <span className="ticket-detail-status">{STATUSES.find((status) => status.id === normalizeStatus(ticket.status))?.label || ticket.status}</span>
        <h3>{ticket.title}</h3>
        <p>{ticket.description || 'Aucune description.'}</p>
        <small>Créé par {getFullName(ticket.creator)}</small>
        {!isEditingTicket && <button className="text-button" type="button" onClick={() => setIsEditingTicket(true)}>Modifier le ticket</button>}
      </div>
      {isEditingTicket && (
        <form className="ticket-edit-form" onSubmit={saveTicket}>
          {ticketError && <div className="notice notice--error" role="alert">{ticketError}</div>}
          <label htmlFor="edit-ticket-title">Titre</label>
          <input id="edit-ticket-title" required maxLength={160} value={ticketForm.title} onChange={(event) => setTicketForm({ ...ticketForm, title: event.target.value })} />
          <label htmlFor="edit-ticket-description">Description</label>
          <textarea id="edit-ticket-description" rows="3" maxLength={5000} value={ticketForm.description} onChange={(event) => setTicketForm({ ...ticketForm, description: event.target.value })} />
          <label htmlFor="edit-ticket-date">Date estimée</label>
          <input id="edit-ticket-date" type="date" value={ticketForm.estimatedDate} onChange={(event) => setTicketForm({ ...ticketForm, estimatedDate: event.target.value })} />
          <label htmlFor="edit-ticket-assignees">Personnes affectées</label>
          <select id="edit-ticket-assignees" multiple size={Math.min(Math.max(projectUsers.length, 2), 5)} value={ticketForm.assignees}
            onChange={(event) => setTicketForm({ ...ticketForm, assignees: Array.from(event.target.selectedOptions, (option) => option.value) })}>
            {projectUsers.map((member) => <option key={getId(member)} value={getId(member)}>{getFullName(member)}</option>)}
          </select>
          <small className="auth-hint">Maintenez Ctrl (ou ⌘) pour choisir plusieurs personnes.</small>
          <div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => setIsEditingTicket(false)}>Annuler</button><button className="primary-button" type="submit" disabled={isSavingTicket}>{isSavingTicket ? 'Enregistrement…' : 'Enregistrer'}</button></div>
        </form>
      )}
      <section className="comments-section" aria-label="Commentaires">
        <h4>Commentaires <span>{comments.length}</span></h4>
        {error && <div className="notice notice--error" role="alert">{error}</div>}
        {isLoading ? <p className="comments-empty">Chargement…</p> : comments.length === 0 ? <p className="comments-empty">Aucun commentaire pour le moment.</p> : (
          <div className="comment-list">
            {comments.map((comment) => {
              const isAuthor = String(comment.author?._id || comment.author) === String(user.id);
              return (
                <article className="comment-item" key={comment._id}>
                  <span className="comment-avatar">{getFullName(comment.author).charAt(0).toUpperCase()}</span>
                  <div className="comment-item__body">
                    <div className="comment-item__heading"><strong>{getFullName(comment.author)}</strong><time>{formatDate(comment.createdAt)}</time></div>
                    {editingCommentId === comment._id ? (
                      <>
                        <textarea rows="3" maxLength={2000} value={editingContent} onChange={(event) => setEditingContent(event.target.value)} />
                        <div className="comment-actions"><button type="button" onClick={() => setEditingCommentId('')}>Annuler</button><button type="button" onClick={() => saveComment(comment._id)}>Enregistrer</button></div>
                      </>
                    ) : <p>{comment.content}</p>}
                    {isAuthor && editingCommentId !== comment._id && (
                      <div className="comment-actions"><button type="button" onClick={() => { setEditingCommentId(comment._id); setEditingContent(comment.content); }}>Modifier</button><button type="button" onClick={() => removeComment(comment._id)}>Supprimer</button></div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <form className="comment-form" onSubmit={addComment}>
          <label htmlFor="new-comment">Ajouter un commentaire</label>
          <textarea id="new-comment" rows="3" maxLength={2000} required value={content} onChange={(event) => setContent(event.target.value)} placeholder="Écrire un commentaire…" />
          <button className="primary-button primary-button--small" type="submit" disabled={!content.trim()}>Commenter</button>
        </form>
      </section>
      <div className="dialog-actions dialog-actions--spread">{canDelete && <button className="danger-button" type="button" onClick={deleteTicket}>Supprimer le ticket</button>}<button className="secondary-button" type="button" onClick={onClose}>Fermer</button></div>
    </Modal>
  );
}

function Modal({ title, onClose, children, className = '' }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`modal-card ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header"><h2>{title}</h2><button type="button" className="modal-close" onClick={onClose} aria-label="Fermer">×</button></header>
        {children}
      </section>
    </div>
  );
}
