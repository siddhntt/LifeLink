const prisma = require('../config/database');
const { getCompatibleDonorGroups } = require('../utils/bloodCompatibility');
const { haversineDistance } = require('../utils/distance');
const { rankDonors } = require('./scoringService');
const { evaluateDonor, getRules } = require('./eligibilityService');

async function findEligibleDonors(bloodGroup, hospitalLat, hospitalLon, maxRadiusKm, excludeDonorIds = []) {
  const compatibleGroups = getCompatibleDonorGroups(bloodGroup);

  const donors = await prisma.donorProfile.findMany({
    where: {
      bloodGroup: { in: compatibleGroups },
      availability: 'AVAILABLE',
      // The stored status can be out of date (cooldowns end), so it is re-checked below.
      // Donors flagged for medical review are never matched.
      eligibilityStatus: { in: ['ELIGIBLE', 'TEMPORARILY_UNAVAILABLE'] },
      activeEmergencyId: null,
      latitude: { not: null },
      longitude: { not: null },
      user: { accountStatus: 'ACTIVE' },
      id: excludeDonorIds.length ? { notIn: excludeDonorIds } : undefined,
    },
    include: {
      user: { select: { id: true, fullName: true, phone: true } },
    },
  });

  const withDistance = donors
    .map((donor) => {
      const distanceKm = haversineDistance(
        hospitalLat,
        hospitalLon,
        donor.latitude,
        donor.longitude
      );
      return { ...donor, distanceKm };
    })
    .filter((d) => d.distanceKm !== null && d.distanceKm <= maxRadiusKm);

  const rules = await getRules();
  const eligible = [];
  for (const donor of withDistance) {
    const { status } = await evaluateDonor(donor, rules);
    if (status === 'ELIGIBLE') eligible.push({ ...donor, eligibilityStatus: status });
  }

  return rankDonors(eligible, maxRadiusKm);
}

async function getAlreadyNotifiedDonorIds(emergencyRequestId) {
  const responses = await prisma.emergencyDonorResponse.findMany({
    where: { emergencyRequestId },
    select: { donorProfileId: true },
  });
  return responses.map((r) => r.donorProfileId);
}

module.exports = { findEligibleDonors, getAlreadyNotifiedDonorIds };
