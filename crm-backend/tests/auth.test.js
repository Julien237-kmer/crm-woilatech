// tests/auth.test.js
// Tests d'intégration sur l'endpoint d'authentification
const request = require('supertest');
const app     = require('../src/app');

describe('POST /api/auth/login', () => {

  it('doit refuser une requête sans body', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.statusCode).toBe(400);
  });

  it('doit refuser un email invalide', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'pas-un-email',
      password: '12345678',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('doit refuser des identifiants incorrects', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'inconnu@woilatech.com',
      password: 'mauvais_mdp',
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/incorrect/i);
  });

});

describe('GET /api/auth/me', () => {
  it('doit refuser l\'accès sans token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('doit refuser un token invalide', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token_bidon');
    expect(res.statusCode).toBe(401);
  });
});
