// End-to-end tests of the real API, services and database.
// They need an empty, throwaway PostgreSQL database and are skipped without one:
//   TEST_DATABASE_URL=postgresql://... npx prisma db push   (with DATABASE_URL set to the same value)
//   TEST_DATABASE_URL=postgresql://... npm test
// Every row in that database is deleted.

const { TEST_DATABASE_URL } = process.env;
const describeWithDb = TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('Emergency flow (database)', () => {
  let prisma, request, app, generateToken, emergencyService, eligibilityService, inventoryService;

  const HOSPITAL = { latitude: 21.13, longitude: 81.77 };
  const KM = 1 / 111.2; // one kilometre in degrees of latitude
  const MIN = 60 * 1000;
  const DAY = 24 * 60 * MIN;
  let counter = 0;

  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    process.env.RATE_LIMIT_MAX = '10000';
    request = require('supertest');
    prisma = require('../src/config/database');
    app = require('../src/app');
    ({ generateToken } = require('../src/middleware/auth'));
    emergencyService = require('../src/services/emergencyService');
    eligibilityService = require('../src/services/eligibilityService');
    inventoryService = require('../src/services/inventoryService');
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.emergencyRadiusConfig.deleteMany();
    await prisma.user.deleteMany(); // cascades to everything else used here
  });

  afterAll(() => prisma?.$disconnect());

  const as = (user) => ({
    get: (url) => request(app).get(`/api${url}`).set('Authorization', `Bearer ${generateToken(user)}`),
    post: (url, body) => request(app).post(`/api${url}`).set('Authorization', `Bearer ${generateToken(user)}`).send(body),
    patch: (url, body) => request(app).patch(`/api${url}`).set('Authorization', `Bearer ${generateToken(user)}`).send(body),
  });

  const makeHospital = (overrides = {}) =>
    prisma.user.create({
      data: {
        role: 'HOSPITAL',
        email: `hospital${++counter}@test.in`,
        passwordHash: 'secret-hash',
        hospital: {
          create: {
            name: 'Test Hospital', address: 'Sector 1', city: 'Raipur', state: 'CG', ...HOSPITAL,
            contactPhone: '9000000000', representativeName: 'Dr Test', verificationStatus: 'VERIFIED', ...overrides,
          },
        },
      },
      include: { hospital: true },
    });

  const makeDonor = (km, overrides = {}) =>
    prisma.user.create({
      data: {
        role: 'DONOR',
        email: `donor${++counter}@test.in`,
        phone: `+91${counter}`,
        fullName: `Donor ${counter}`,
        donorProfile: {
          create: {
            dateOfBirth: new Date('1998-01-01'), gender: 'MALE', bloodGroup: 'O_POS', weight: 65,
            latitude: HOSPITAL.latitude + km * KM, longitude: HOSPITAL.longitude,
            availability: 'AVAILABLE', eligibilityStatus: 'ELIGIBLE', ...overrides,
          },
        },
      },
      include: { donorProfile: true },
    });

  const getRequest = (id) =>
    prisma.emergencyRequest.findUnique({ where: { id }, include: { donorResponses: true, radiusExpansions: true } });

  const waitFor = async (check) => {
    for (let i = 0; i < 100; i++) {
      const result = await check();
      if (result) return result;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('Timed out waiting for condition');
  };

  // Create a request through the API and wait until the expected donors are notified
  const raise = async (hospital, requiredUnits, expectedNotified) => {
    const res = await as(hospital).post('/emergency-requests', {
      bloodGroup: 'O_POS', requiredUnits, requiredBy: new Date(Date.now() + DAY).toISOString(),
    });
    expect(res.status).toBe(201);
    const { id } = res.body.data;
    await waitFor(async () => (await getRequest(id)).notifiedCount === expectedNotified);
    return id;
  };

  const respond = (donor, id, response = 'ACCEPTED') =>
    as(donor).post(`/emergency-requests/${id}/respond`, { response });

  const mark = async (hospital, id, donor, status) => {
    const { donorResponses } = await getRequest(id);
    const row = donorResponses.find((r) => r.donorProfileId === donor.donorProfile.id);
    return as(hospital).patch(`/emergency-requests/${id}/responses/${row.id}`, { status });
  };

  const profileOf = (donor) => prisma.donorProfile.findUnique({ where: { userId: donor.id } });

  // ─── Security ──────────────────────────────────────────────────────────────

  test('nobody can sign up as ADMIN through phone verification', async () => {
    const res = await request(app).post('/api/auth/verify').send({ idToken: 'x', role: 'ADMIN' });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('VALIDATION_ERROR');
  });

  test('a hospital cannot verify itself, but can edit its own details', async () => {
    const hospital = await makeHospital({ verificationStatus: 'PENDING' });
    // The profile screen sends back the whole record it loaded, nulls included
    const res = await as(hospital).patch('/hospitals/profile', {
      ...hospital.hospital, name: 'New Name', contactEmail: '', verificationStatus: 'VERIFIED', verifiedAt: new Date(),
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'New Name', verificationStatus: 'PENDING', verifiedAt: null });
  });

  test('a blood bank cannot verify itself', async () => {
    const bank = await prisma.user.create({
      data: {
        role: 'BLOOD_BANK', email: 'bank@test.in',
        bloodBank: { create: { name: 'Bank', address: 'Sector 1', city: 'Raipur', state: 'CG', ...HOSPITAL, contactPhone: '9000000000' } },
      },
    });
    const res = await as(bank).patch('/blood-banks/me/profile', { city: 'Durg', verificationStatus: 'VERIFIED' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ city: 'Durg', verificationStatus: 'PENDING' });
  });

  test('updating an account never returns the password hash', async () => {
    const res = await as(await makeHospital()).patch('/auth/me', { fullName: 'Someone' });
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('secret-hash');
  });

  test('a hospital sees phone numbers only of donors who accepted, and no health or location data', async () => {
    const hospital = await makeHospital();
    const [yes] = [await makeDonor(1), await makeDonor(2)];
    const id = await raise(hospital, 1, 2);
    await respond(yes, id);

    const { body } = await as(hospital).get(`/emergency-requests/${id}`);
    const phones = body.data.donorResponses.map((r) => r.donorProfile.user.phone).filter(Boolean);
    expect(phones).toEqual([yes.phone]);
    expect(JSON.stringify(body.data.donorResponses)).not.toMatch(/dateOfBirth|weight|latitude|address/);
  });

  // ─── Accept → arrive → donate ──────────────────────────────────────────────

  test('a request is fulfilled by the donation, not by the acceptance', async () => {
    const hospital = await makeHospital();
    const donor = await makeDonor(1);
    const id = await raise(hospital, 1, 1);

    expect((await respond(donor, id)).status).toBe(200);
    expect(await getRequest(id)).toMatchObject({ status: 'SEARCHING', acceptedUnits: 1, fulfilledAt: null });
    expect((await profileOf(donor)).activeEmergencyId).toBe(id);

    // Donating requires arriving first
    expect((await mark(hospital, id, donor, 'DONATION_COMPLETED')).status).toBe(400);
    expect((await mark(hospital, id, donor, 'ARRIVED')).status).toBe(200);
    expect((await getRequest(id)).status).toBe('SEARCHING');
    expect((await mark(hospital, id, donor, 'DONATION_COMPLETED')).status).toBe(200);

    expect(await getRequest(id)).toMatchObject({ status: 'FULFILLED', fulfilledAt: expect.any(Date) });
    expect(await profileOf(donor)).toMatchObject({
      activeEmergencyId: null, totalDonations: 1, eligibilityStatus: 'TEMPORARILY_UNAVAILABLE',
    });
  });

  test('simultaneous acceptances never exceed the units required', async () => {
    const hospital = await makeHospital();
    const donors = await Promise.all([1, 2, 3, 4, 1.5, 2.5].map((km) => makeDonor(km)));
    const id = await raise(hospital, 2, 6);

    const statuses = (await Promise.all(donors.map((d) => respond(d, id)))).map((r) => r.status);
    expect(statuses.filter((s) => s === 200)).toHaveLength(2);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);

    const after = await getRequest(id);
    expect(after.acceptedUnits).toBe(2);
    expect(after.donorResponses.filter((r) => r.status === 'ACCEPTED')).toHaveLength(2);
    expect(after.donorResponses.filter((r) => r.status === 'NOTIFIED')).toHaveLength(4);
    expect(await prisma.donorProfile.count({ where: { activeEmergencyId: id } })).toBe(2);
  });

  test('two donations finishing together are both counted', async () => {
    const hospital = await makeHospital();
    const donors = [await makeDonor(1), await makeDonor(2)];
    const id = await raise(hospital, 2, 2);
    for (const d of donors) {
      await respond(d, id);
      await mark(hospital, id, d, 'ARRIVED');
    }
    await Promise.all(donors.map((d) => mark(hospital, id, d, 'DONATION_COMPLETED')));
    expect((await getRequest(id)).status).toBe('FULFILLED');
  });

  // ─── Lost units ────────────────────────────────────────────────────────────

  test('a no-show frees the donor, re-alerts the others and lets one of them accept', async () => {
    const hospital = await makeHospital();
    const [missing, backup] = [await makeDonor(1), await makeDonor(2)];
    const id = await raise(hospital, 1, 2);
    await respond(missing, id);
    expect((await respond(backup, id)).body.errorCode).toBe('ENOUGH_DONORS');

    expect((await mark(hospital, id, missing, 'NO_SHOW')).status).toBe(200);
    expect(await getRequest(id)).toMatchObject({ status: 'SEARCHING', acceptedUnits: 0 });
    expect((await profileOf(missing)).activeEmergencyId).toBeNull();

    await waitFor(() => prisma.notification.findFirst({ where: { userId: backup.id, title: 'Blood Still Needed Urgently' } }));
    expect((await respond(backup, id)).status).toBe(200);
  });

  test('a donor who arrives but is medically deferred also reopens the search', async () => {
    const hospital = await makeHospital();
    const donor = await makeDonor(1);
    const id = await raise(hospital, 1, 1);
    await respond(donor, id);
    await mark(hospital, id, donor, 'ARRIVED');
    const late = await makeDonor(3); // became available after the first search

    expect((await mark(hospital, id, donor, 'DEFERRED')).status).toBe(200);
    expect(await profileOf(donor)).toMatchObject({ activeEmergencyId: null, totalDonations: 0 });
    await waitFor(async () => (await getRequest(id)).donorResponses.some((r) => r.donorProfileId === late.donorProfile.id));
    expect((await getRequest(id)).acceptedUnits).toBe(0);
  });

  test('cancelling frees and informs donors who are on the way', async () => {
    const hospital = await makeHospital();
    const donor = await makeDonor(1);
    const id = await raise(hospital, 1, 1);
    await respond(donor, id);

    expect((await as(hospital).patch(`/emergency-requests/${id}/cancel`)).status).toBe(200);
    expect((await profileOf(donor)).activeEmergencyId).toBeNull();
    expect(await prisma.notification.count({ where: { userId: donor.id, type: 'REQUEST_CANCELLED' } })).toBe(1);
  });

  test('donors stuck on an ended request are released', async () => {
    const hospital = await makeHospital();
    const [stuck, busy] = [await makeDonor(1), await makeDonor(2)];
    const ended = await raise(hospital, 1, 2);
    await respond(stuck, ended);
    await prisma.emergencyRequest.update({ where: { id: ended }, data: { status: 'EXPIRED' } });
    const live = await raise(hospital, 1, 1);
    await respond(busy, live);

    await emergencyService.releaseStaleDonors();
    expect((await profileOf(stuck)).activeEmergencyId).toBeNull();
    expect((await profileOf(busy)).activeEmergencyId).toBe(live);
  });

  // ─── Radius expansion without in-memory timers ─────────────────────────────

  test('expansion follows the database clock, once per stage, and stops when covered', async () => {
    const hospital = await makeHospital();
    await makeDonor(2);
    const far = await makeDonor(8);
    const id = await raise(hospital, 1, 1);

    await emergencyService.processDueSearches(new Date(Date.now() + 4 * MIN));
    expect((await getRequest(id)).currentRadiusKm).toBe(5);

    // Two servers sweeping at the same moment
    const later = new Date(Date.now() + 6 * MIN);
    await Promise.all([emergencyService.processDueSearches(later), emergencyService.processDueSearches(later)]);
    const expanded = await getRequest(id);
    expect(expanded).toMatchObject({ currentRadiusKm: 10, radiusStage: 1, notifiedCount: 2 });
    expect(expanded.radiusExpansions).toHaveLength(1);
    expect(expanded.radiusExpansions[0].donorsNotified).toBe(1);

    await respond(far, id);
    await emergencyService.processDueSearches(new Date(Date.now() + 60 * MIN));
    expect((await getRequest(id)).currentRadiusKm).toBe(10);
  });

  test('a request whose search never started is picked up after a restart', async () => {
    const hospital = await makeHospital();
    await makeDonor(1);
    const { id } = await prisma.emergencyRequest.create({
      data: { hospitalId: hospital.hospital.id, bloodGroup: 'O_POS', requiredUnits: 1, requiredBy: new Date(Date.now() + DAY) },
    });
    await emergencyService.processDueSearches(new Date(Date.now() + MIN));
    expect(await getRequest(id)).toMatchObject({ status: 'SEARCHING', notifiedCount: 1 });
  });

  // ─── Eligibility ───────────────────────────────────────────────────────────

  test('matching uses today\'s eligibility: 90 days for men, 120 for women', async () => {
    const hospital = await makeHospital();
    const ago = (days) => ({ lastDonationDate: new Date(Date.now() - days * DAY) });
    const ready = [
      await makeDonor(1, { ...ago(91), eligibilityStatus: 'TEMPORARILY_UNAVAILABLE' }),
      await makeDonor(1, { ...ago(121), gender: 'FEMALE', eligibilityStatus: 'TEMPORARILY_UNAVAILABLE' }),
    ];
    await makeDonor(1, ago(80));
    await makeDonor(1, { ...ago(100), gender: 'FEMALE' });
    await makeDonor(1, { ...ago(100), gender: null });
    await makeDonor(1, { eligibilityStatus: 'NEEDS_MEDICAL_REVIEW' });

    const id = await raise(hospital, 1, 2);
    const notified = (await getRequest(id)).donorResponses.map((r) => r.donorProfileId).sort();
    expect(notified).toEqual(ready.map((d) => d.donorProfile.id).sort());

    await eligibilityService.refreshEligibility();
    expect((await profileOf(ready[0])).eligibilityStatus).toBe('ELIGIBLE');
    expect(await prisma.donorProfile.count({ where: { eligibilityStatus: 'TEMPORARILY_UNAVAILABLE' } })).toBe(3);
    expect(await prisma.donorProfile.count({ where: { eligibilityStatus: 'NEEDS_MEDICAL_REVIEW' } })).toBe(1);
  });

  // ─── Blood bank stock ──────────────────────────────────────────────────────

  const makeBank = (inventory) =>
    prisma.bloodBank.create({
      data: {
        name: 'Bank', address: 'Sector 2', city: 'Raipur', state: 'CG', ...HOSPITAL, contactPhone: '9111111111',
        verificationStatus: 'VERIFIED', inventory: { create: inventory },
        user: { create: { role: 'BLOOD_BANK', email: `bank${++counter}@test.in` } },
      },
      include: { inventory: true },
    });

  test('a hospital sees nearby unexpired whole blood of the right group', async () => {
    const [hospital, other] = [await makeHospital(), await makeHospital()];
    const bank = await makeBank([
      { bloodGroup: 'O_POS', availableUnits: 3, expiryDate: new Date(Date.now() + DAY) },
      { bloodGroup: 'O_POS', availableUnits: 7, expiryDate: new Date(Date.now() - DAY) },
      { bloodGroup: 'O_POS', availableUnits: 5, componentType: 'PLASMA' },
      { bloodGroup: 'A_POS', availableUnits: 9 },
    ]);
    const id = await raise(hospital, 1, 0);

    const { body } = await as(hospital).get(`/emergency-requests/${id}/nearby-stock`);
    expect(body.data).toEqual([expect.objectContaining({ id: bank.id, availableUnits: 3, contactPhone: '9111111111' })]);
    expect((await as(other).get(`/emergency-requests/${id}/nearby-stock`)).status).toBe(404);
  });

  test('simultaneous reservations never take the same unit twice', async () => {
    const bank = await makeBank([{ bloodGroup: 'O_POS', availableUnits: 3 }]);
    const itemId = bank.inventory[0].id;
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => inventoryService.reserveUnits(itemId, bank.id, 1))
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect(await prisma.bloodInventory.findUnique({ where: { id: itemId } })).toMatchObject({ availableUnits: 0, reservedUnits: 3 });

    await inventoryService.releaseUnits(itemId, bank.id, 2);
    await expect(inventoryService.releaseUnits(itemId, bank.id, 2)).rejects.toThrow('Insufficient reserved units');
  });
});
