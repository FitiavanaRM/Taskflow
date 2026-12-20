import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Project from '../src/models/Project.js';
import Ticket from '../src/models/Ticket.js';
import Comment from '../src/models/Comment.js';

process.env.JWT_SECRET ||= 'taskflow-node-test-secret-32-bytes-minimum';
const uniquePart = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const ownerAccount = {
  firstName: 'Test',
  lastName: 'Owner',
  email: `owner-${uniquePart}@example.test`,
  password: 'TestPassword123!',
};
const memberAccount = {
  firstName: 'Test',
  lastName: 'Member',
  email: `member-${uniquePart}@example.test`,
  password: 'TestPassword123!',
};

let server;
let baseUrl;
let ownerToken;
let memberToken;
let ownerId;
let memberId;
let projectId;
let ticketId;
let commentId;

async function request(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });

  return { status: response.status, data: await response.json() };
}

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'MONGODB_URI doit être défini dans backend/.env');
  await mongoose.connect(process.env.MONGODB_URI);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  if (projectId) {
    await Comment.deleteMany({ ticket: { $in: await Ticket.find({ project: projectId }).distinct('_id') } });
    await Ticket.deleteMany({ project: projectId });
    await Project.deleteOne({ _id: projectId });
  }
  await User.deleteMany({ email: { $in: [ownerAccount.email, memberAccount.email] } });
  await mongoose.disconnect();
});

test('authentification, permissions et opérations CRUD de bout en bout', async (t) => {
  await t.test('inscription valide les données et ne retourne pas le mot de passe', async () => {
    const invalid = await request('/api/auth/register', {
      method: 'POST',
      body: { ...ownerAccount, firstName: '' },
    });
    assert.equal(invalid.status, 400);

    const registered = await request('/api/auth/register', { method: 'POST', body: ownerAccount });
    assert.equal(registered.status, 201);
    assert.ok(registered.data.token);
    assert.equal(registered.data.user.email, ownerAccount.email);
    assert.equal('password' in registered.data.user, false);
    ownerToken = registered.data.token;
    ownerId = registered.data.user.id;

    const duplicate = await request('/api/auth/register', { method: 'POST', body: ownerAccount });
    assert.equal(duplicate.status, 409);
  });

  await t.test('connexion et routes protégées acceptent ou refusent les jetons', async () => {
    const invalidLogin = await request('/api/auth/login', {
      method: 'POST', body: { email: ownerAccount.email, password: 'incorrect' },
    });
    assert.equal(invalidLogin.status, 401);

    const profileWithoutToken = await request('/api/auth/me');
    assert.equal(profileWithoutToken.status, 401);

    const login = await request('/api/auth/login', {
      method: 'POST', body: { email: ownerAccount.email, password: ownerAccount.password },
    });
    assert.equal(login.status, 200);
    ownerToken = login.data.token;

    const profile = await request('/api/auth/me', { token: ownerToken });
    assert.equal(profile.status, 200);
    assert.equal(profile.data.user.id, ownerId);
    assert.equal('password' in profile.data.user, false);

    const logout = await request('/api/auth/logout', { method: 'POST', token: ownerToken });
    assert.equal(logout.status, 200);
  });

  await t.test('projets et permissions propriétaire/membre sont vérifiés', async () => {
    const memberRegistration = await request('/api/auth/register', {
      method: 'POST', body: memberAccount,
    });
    assert.equal(memberRegistration.status, 201);
    memberId = memberRegistration.data.user.id;
    memberToken = memberRegistration.data.token;

    const created = await request('/api/projects', {
      method: 'POST', token: ownerToken, body: { name: 'Projet de test' },
    });
    assert.equal(created.status, 201);
    projectId = created.data.project._id;

    const list = await request('/api/projects', { token: ownerToken });
    assert.equal(list.status, 200);
    assert.ok(list.data.projects.some((project) => project._id === projectId));

    const hiddenFromNonMember = await request(`/api/projects/${projectId}`, { token: memberToken });
    assert.equal(hiddenFromNonMember.status, 403);

    const addedMember = await request(`/api/projects/${projectId}/members`, {
      method: 'POST', token: ownerToken, body: { email: memberAccount.email },
    });
    assert.equal(addedMember.status, 201);

    const memberUpdate = await request(`/api/projects/${projectId}`, {
      method: 'PATCH', token: memberToken, body: { name: 'Modification interdite' },
    });
    assert.equal(memberUpdate.status, 403);

    const ownerUpdate = await request(`/api/projects/${projectId}`, {
      method: 'PATCH', token: ownerToken, body: { name: 'Projet modifié' },
    });
    assert.equal(ownerUpdate.status, 200);
    assert.equal(ownerUpdate.data.project.name, 'Projet modifié');
  });

  await t.test('tickets et commentaires couvrent les opérations CRUD et les permissions', async () => {
    const invalidTicket = await request(`/api/projects/${projectId}/tickets`, {
      method: 'POST', token: ownerToken, body: { title: '' },
    });
    assert.equal(invalidTicket.status, 400);

    const createdTicket = await request(`/api/projects/${projectId}/tickets`, {
      method: 'POST', token: ownerToken, body: { title: 'Ticket de test' },
    });
    assert.equal(createdTicket.status, 201);
    ticketId = createdTicket.data.ticket._id;

    const assigned = await request(`/api/projects/${projectId}/tickets/${ticketId}`, {
      method: 'PATCH', token: ownerToken,
      body: { status: 'in_progress', assignees: [memberId] },
    });
    assert.equal(assigned.status, 200);
    assert.equal(assigned.data.ticket.status, 'in_progress');
    assert.equal(String(assigned.data.ticket.assignees[0]._id), memberId);

    const ticketList = await request(`/api/projects/${projectId}/tickets`, { token: memberToken });
    assert.equal(ticketList.status, 200);
    assert.ok(ticketList.data.tickets.some((ticket) => ticket._id === ticketId));

    const createdComment = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments`, {
      method: 'POST', token: ownerToken, body: { content: 'Commentaire initial' },
    });
    assert.equal(createdComment.status, 201);
    commentId = createdComment.data.comment._id;

    const forbiddenEdit = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments/${commentId}`, {
      method: 'PATCH', token: memberToken, body: { content: 'Modification interdite' },
    });
    assert.equal(forbiddenEdit.status, 403);

    const editedComment = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments/${commentId}`, {
      method: 'PATCH', token: ownerToken, body: { content: 'Commentaire modifié' },
    });
    assert.equal(editedComment.status, 200);
    assert.equal(editedComment.data.comment.content, 'Commentaire modifié');

    const commentList = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments`, {
      token: memberToken,
    });
    assert.equal(commentList.status, 200);
    assert.equal(commentList.data.comments.length, 1);

    const forbiddenDelete = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments/${commentId}`, {
      method: 'DELETE', token: memberToken,
    });
    assert.equal(forbiddenDelete.status, 403);

    const deletedComment = await request(`/api/projects/${projectId}/tickets/${ticketId}/comments/${commentId}`, {
      method: 'DELETE', token: ownerToken,
    });
    assert.equal(deletedComment.status, 200);
    commentId = undefined;

    const deletedTicket = await request(`/api/projects/${projectId}/tickets/${ticketId}`, {
      method: 'DELETE', token: ownerToken,
    });
    assert.equal(deletedTicket.status, 200);
    ticketId = undefined;
  });

  await t.test('le propriétaire peut supprimer son projet', async () => {
    const forbiddenDelete = await request(`/api/projects/${projectId}`, {
      method: 'DELETE', token: memberToken,
    });
    assert.equal(forbiddenDelete.status, 403);

    const deletedProject = await request(`/api/projects/${projectId}`, {
      method: 'DELETE', token: ownerToken,
    });
    assert.equal(deletedProject.status, 200);
    projectId = undefined;
  });
});
