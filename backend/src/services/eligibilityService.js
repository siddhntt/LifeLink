const prisma = require('../config/database');

const DEFAULT_RULES = {
  minAge: 18,
  maxAge: 65,
  minWeight: 45,
  minDonationIntervalDays: 90,
  minDonationIntervalDaysFemale: 120,
  deferralConditions: ['recent_surgery', 'recent_illness', 'pregnancy'],
};

async function getRules() {
  const dbRules = await prisma.eligibilityRule.findMany({ where: { isActive: true } });
  const rules = { ...DEFAULT_RULES };

  for (const rule of dbRules) {
    rules[rule.key] = rule.value;
  }

  return rules;
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function daysSince(date) {
  if (!date) return Infinity;
  const diff = Date.now() - new Date(date).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

// Indian rules (G.S.R. 166(E), 2020): 90 days for men, 120 days for women.
// Donors who have not stated a gender get the longer, safer interval.
function donationIntervalDays(donorProfile, rules) {
  return donorProfile.gender === 'MALE'
    ? rules.minDonationIntervalDays
    : rules.minDonationIntervalDaysFemale;
}

// Pass rules when evaluating many donors to avoid reloading them each time
async function evaluateDonor(donorProfile, loadedRules) {
  const rules = loadedRules || (await getRules());
  const intervalDays = donationIntervalDays(donorProfile, rules);
  const reasons = [];

  const age = calculateAge(donorProfile.dateOfBirth);
  if (age === null) {
    reasons.push('Date of birth not provided');
  } else if (age < rules.minAge) {
    reasons.push(`Minimum age requirement: ${rules.minAge} years`);
  } else if (age > rules.maxAge) {
    reasons.push(`Maximum age limit: ${rules.maxAge} years`);
  }

  if (!donorProfile.weight) {
    reasons.push('Weight not provided');
  } else if (donorProfile.weight < rules.minWeight) {
    reasons.push(`Minimum weight requirement: ${rules.minWeight} kg`);
  }

  if (!donorProfile.bloodGroup) {
    reasons.push('Blood group not specified');
  }

  const daysSinceDonation = daysSince(donorProfile.lastDonationDate);
  if (daysSinceDonation < intervalDays) {
    const remaining = intervalDays - daysSinceDonation;
    reasons.push(`Must wait ${remaining} more days since last donation`);
  }

  let status = 'ELIGIBLE';
  if (reasons.some((r) => r.includes('not provided') || r.includes('not specified'))) {
    status = 'NEEDS_MEDICAL_REVIEW';
  } else if (reasons.length > 0) {
    status = 'TEMPORARILY_UNAVAILABLE';
  }

  const nextEligibleDate =
    daysSinceDonation < intervalDays && donorProfile.lastDonationDate
      ? new Date(
          new Date(donorProfile.lastDonationDate).getTime() +
            intervalDays * 24 * 60 * 60 * 1000
        )
      : null;

  return {
    status,
    reasons,
    nextEligibleDate,
    age,
    daysSinceLastDonation: daysSinceDonation === Infinity ? null : daysSinceDonation,
    disclaimer:
      'This eligibility assessment is informational only and does not replace professional medical evaluation.',
  };
}

async function updateDonorEligibility(donorProfileId) {
  const profile = await prisma.donorProfile.findUnique({ where: { id: donorProfileId } });
  if (!profile) return null;

  const evaluation = await evaluateDonor(profile);

  return prisma.donorProfile.update({
    where: { id: donorProfileId },
    data: {
      eligibilityStatus: evaluation.status,
      eligibilityReason: evaluation.reasons.join('; ') || null,
      eligibilityCheckedAt: new Date(),
    },
  });
}

/**
 * Re-check stored statuses that change with time: cooldowns end and donors age.
 * NEEDS_MEDICAL_REVIEW is left alone because it needs a person to clear it.
 */
async function refreshEligibility() {
  const rules = await getRules();
  const donors = await prisma.donorProfile.findMany({
    where: { eligibilityStatus: { in: ['ELIGIBLE', 'TEMPORARILY_UNAVAILABLE'] } },
  });

  let changed = 0;
  for (const donor of donors) {
    const { status, reasons } = await evaluateDonor(donor, rules);
    if (status === donor.eligibilityStatus) continue;
    await prisma.donorProfile.update({
      where: { id: donor.id },
      data: {
        eligibilityStatus: status,
        eligibilityReason: reasons.join('; ') || null,
        eligibilityCheckedAt: new Date(),
      },
    });
    changed++;
  }
  return changed;
}

module.exports = {
  getRules,
  evaluateDonor,
  updateDonorEligibility,
  refreshEligibility,
  calculateAge,
  daysSince,
  DEFAULT_RULES,
};
