// What the public blood bank page may show, against the real API and database.
// Needs a throwaway database; skipped without TEST_DATABASE_URL (see the camp tests).

const { TEST_DATABASE_URL } = process.env;
const describeWithDb = TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('Public blood bank page (database)', () => {
  let prisma, request, app;

  beforeAll(() => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    process.env.RATE_LIMIT_MAX = '10000';
    request = require('supertest');
    prisma = require('../src/config/database');
    app = require('../src/app');
  });

  beforeEach(async () => {
    await prisma.auditLog.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(() => prisma?.$disconnect());

  const makeBank = (verificationStatus) =>
    prisma.user.create({
      data: {
        role: 'BLOOD_BANK', email: `bank-${verificationStatus}@test.in`, passwordHash: 'hash',
        bloodBank: {
          create: {
            name: 'City Blood Bank', registrationNumber: 'LIC-1234', contactEmail: 'private@bank.in',
            address: 'Sector 1', city: 'Raipur', state: 'CG', contactPhone: '9000000000',
            latitude: 21.2, longitude: 81.6, verificationStatus, verificationNotes: 'internal note',
            inventory: { create: { bloodGroup: 'O_POS', availableUnits: 4, notes: 'internal stock note' } },
          },
        },
      },
      include: { bloodBank: true },
    });

  it('shows what people need to find and call the bank, and nothing private', async () => {
    const { bloodBank } = await makeBank('VERIFIED');

    const res = await request(app).get(`/api/blood-banks/${bloodBank.id}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'City Blood Bank', city: 'Raipur', contactPhone: '9000000000' });
    expect(res.body.data.inventory).toHaveLength(1);
    expect(res.body.data.inventory[0]).toMatchObject({ bloodGroup: 'O_POS', availableUnits: 4 });

    for (const key of ['registrationNumber', 'contactEmail', 'userId', 'verificationNotes', 'verifiedById']) {
      expect(res.body.data).not.toHaveProperty(key);
    }
    expect(res.body.data.inventory[0]).not.toHaveProperty('notes');
  });

  it('does not show a blood bank that has not been verified', async () => {
    const { bloodBank } = await makeBank('PENDING');
    const res = await request(app).get(`/api/blood-banks/${bloodBank.id}`);
    expect(res.status).toBe(404);
  });
});
