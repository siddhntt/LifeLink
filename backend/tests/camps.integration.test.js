// Camp visibility and check-in, against the real API and database.
// Needs an empty, throwaway PostgreSQL database and is skipped without one (see
// emergency-flow.integration.test.js for how to set TEST_DATABASE_URL). Every row in it is deleted.

const { TEST_DATABASE_URL } = process.env;
const describeWithDb = TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('Camps (database)', () => {
  let prisma, request, app, generateToken;
  let counter = 0;
  const DAY = 24 * 60 * 60 * 1000;

  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    process.env.RATE_LIMIT_MAX = '10000';
    request = require('supertest');
    prisma = require('../src/config/database');
    app = require('../src/app');
    ({ generateToken } = require('../src/middleware/auth'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.donationCamp.deleteMany(); // camps outlive their organisers, so clear them first
    await prisma.user.deleteMany(); // cascades to everything else used here
  });

  afterAll(() => prisma?.$disconnect());

  const as = (user) => ({
    get: (url) => request(app).get(`/api${url}`).set('Authorization', `Bearer ${generateToken(user)}`),
    post: (url, body) => request(app).post(`/api${url}`).set('Authorization', `Bearer ${generateToken(user)}`).send(body),
  });

  const orgDetails = { address: 'Sector 1', city: 'Raipur', state: 'CG', contactPhone: '9000000000' };

  const makeNgo = (verificationStatus = 'VERIFIED') =>
    prisma.user.create({
      data: {
        role: 'CAMP_ORGANIZER', email: `ngo${++counter}@test.in`, passwordHash: 'hash',
        ngo: { create: { name: `NGO ${counter}`, representativeName: 'Rep', verificationStatus, ...orgDetails } },
      },
      include: { ngo: true },
    });

  const makeBank = () =>
    prisma.user.create({
      data: {
        role: 'BLOOD_BANK', email: `bank${++counter}@test.in`, passwordHash: 'hash',
        bloodBank: { create: { name: `Bank ${counter}`, latitude: 21.2, longitude: 81.6, verificationStatus: 'VERIFIED', ...orgDetails } },
      },
      include: { bloodBank: true },
    });

  const makeDonor = () =>
    prisma.user.create({
      data: {
        role: 'DONOR', email: `donor${++counter}@test.in`, fullName: `Donor ${counter}`,
        donorProfile: { create: { bloodGroup: 'O_POS', gender: 'MALE', weight: 65, dateOfBirth: new Date('1998-01-01') } },
      },
      include: { donorProfile: true },
    });

  const makeCamp = (owner, overrides = {}) =>
    prisma.donationCamp.create({
      data: {
        name: `Camp ${++counter}`, organizerType: owner.ngo ? 'NGO' : 'BLOOD_BANK',
        ...(owner.ngo ? { ngoId: owner.ngo.id } : { bloodBankId: owner.bloodBank.id }),
        date: new Date(Date.now() + 7 * DAY), startTime: '09:00', endTime: '16:00',
        address: 'Hall', city: 'Raipur', state: 'CG', latitude: 21.2, longitude: 81.6,
        status: 'APPROVED', ...overrides,
      },
    });

  describe('the check-in code stays private', () => {
    it('is left out of the public camp list and camp page', async () => {
      const camp = await makeCamp(await makeNgo());

      const list = await request(app).get('/api/camps');
      expect(list.status).toBe(200);
      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0]).not.toHaveProperty('qrCode');

      const one = await request(app).get(`/api/camps/${camp.id}`);
      expect(one.status).toBe(200);
      expect(one.body.data.name).toBe(camp.name);
      expect(one.body.data).not.toHaveProperty('qrCode');
    });

    it('is left out of the camps on a donor dashboard', async () => {
      await makeCamp(await makeNgo());
      const donor = await makeDonor();

      const res = await as(donor).get('/donors/dashboard');
      expect(res.status).toBe(200);
      expect(res.body.data.nearbyCamps).toHaveLength(1);
      expect(res.body.data.nearbyCamps[0]).not.toHaveProperty('qrCode');
    });
  });

  describe('GET /camps/mine', () => {
    it('gives an NGO its own camps in every state, with the code, and nobody else’s', async () => {
      const ngo = await makeNgo('PENDING');
      const other = await makeNgo();
      const approved = await makeCamp(ngo);
      const pending = await makeCamp(ngo, { status: 'PENDING_APPROVAL' });
      await makeCamp(other);

      const res = await as(ngo).get('/camps/mine');
      expect(res.status).toBe(200);
      expect(res.body.data.organisation).toMatchObject({ type: 'NGO', name: ngo.ngo.name, verificationStatus: 'PENDING' });
      expect(res.body.data.camps.map((c) => c.id).sort()).toEqual([approved.id, pending.id].sort());
      expect(res.body.data.camps.every((c) => typeof c.qrCode === 'string')).toBe(true);
    });

    it('does the same for a blood bank', async () => {
      const bank = await makeBank();
      await makeCamp(bank, { status: 'PENDING_APPROVAL' });
      await makeCamp(await makeNgo());

      const res = await as(bank).get('/camps/mine');
      expect(res.status).toBe(200);
      expect(res.body.data.organisation).toMatchObject({ type: 'BLOOD_BANK', verificationStatus: 'VERIFIED' });
      expect(res.body.data.camps).toHaveLength(1);
      expect(res.body.data.camps[0].status).toBe('PENDING_APPROVAL');
    });

    it('is empty, not an error, before the organisation is registered', async () => {
      const bare = await prisma.user.create({ data: { role: 'CAMP_ORGANIZER', email: 'bare@test.in', passwordHash: 'hash' } });
      const res = await as(bare).get('/camps/mine');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual({ organisation: null, camps: [] });
    });

    it('is closed to other roles and to people who are not signed in', async () => {
      expect((await as(await makeDonor()).get('/camps/mine')).status).toBe(403);
      expect((await request(app).get('/api/camps/mine')).status).toBe(401);
    });
  });

  it('lets a registered donor check in with the code the organiser sees', async () => {
    const ngo = await makeNgo();
    const camp = await makeCamp(ngo);
    const donor = await makeDonor();

    expect((await as(donor).post(`/camps/${camp.id}/register`)).status).toBe(201);

    const mine = await as(ngo).get('/camps/mine');
    const { qrCode } = mine.body.data.camps[0];
    const checkIn = await as(donor).post('/camps/check-in', { qrCode });
    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.status).toBe('CHECKED_IN');

    // Someone who guessed a wrong code gets nowhere
    expect((await as(donor).post('/camps/check-in', { qrCode: 'not-a-real-code' })).status).toBe(404);
  });
});
