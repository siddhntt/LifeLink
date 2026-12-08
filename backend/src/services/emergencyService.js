const prisma = require('../config/database');
const config = require('../config');
const { sendPushNotification } = require('../config/firebase');
const { BLOOD_GROUP_LABELS } = require('../utils/constants');
const { formatDistance } = require('../utils/distance');
const { AppError } = require('../utils/helpers');
const { findEligibleDonors, getAlreadyNotifiedDonorIds } = require('./donorFilterService');
const { updateDonorEligibility } = require('./eligibilityService');
const { createNotification } = require('./notificationService');

// Requests that still need blood. FULFILLED means the units were actually donated,
// not just promised, so donors who accepted keep an active request until they donate.
const ACTIVE_STATUSES = ['CREATED', 'SEARCHING', 'PARTIALLY_FULFILLED'];

// Donors currently committed to a request
const COMMITTED_STATUSES = ['ACCEPTED', 'ARRIVED'];

// Hospital-driven donor status changes: new status -> statuses it may follow
const RESPONSE_TRANSITIONS = {
  ARRIVED: ['ACCEPTED'],
  NO_SHOW: ['ACCEPTED'],
  DEFERRED: ['ARRIVED'],
  DONATION_COMPLETED: ['ARRIVED'],
};

// Give a newly created request this long to start by itself before the sweep picks it up
const START_GRACE_MS = 30 * 1000;

let io = null;

function setSocketIO(socketIO) {
  io = socketIO;
}

// Emit to a specific user's personal room (for real-time notifications)
function emitToUser(userId, event, data) {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
}

// Emit to the request's own room and to the hospital's other open pages.
// One emit to both rooms, so a page that is in both receives the event once.
function broadcast(emergency, event, data) {
  if (io) {
    io.to(`emergency-request:${emergency.id}`)
      .to(`hospital:${emergency.hospitalId}`)
      .emit(event, { requestId: emergency.id, ...data });
  }
}

function isOpen(emergency, now = new Date()) {
  return (
    ACTIVE_STATUSES.includes(emergency.status) &&
    (!emergency.expiresAt || emergency.expiresAt > now)
  );
}

async function getRadiusStages() {
  const stages = await prisma.emergencyRadiusConfig.findMany({
    where: { isActive: true },
    orderBy: { stage: 'asc' },
  });

  if (stages.length === 0) {
    return [
      { stage: 0, radiusKm: 5, responseWaitMs: config.emergency.responseWaitMs },
      { stage: 1, radiusKm: 10, responseWaitMs: config.emergency.responseWaitMs },
      { stage: 2, radiusKm: 20, responseWaitMs: config.emergency.responseWaitMs },
      { stage: 3, radiusKm: 50, responseWaitMs: config.emergency.responseWaitMs },
    ];
  }
  return stages;
}

// ─── Alerting donors ─────────────────────────────────────────────────────────

async function alertDonor(userId, emergency, distanceKm, title = 'Emergency Blood Required') {
  const bloodLabel = BLOOD_GROUP_LABELS[emergency.bloodGroup];
  const distance = formatDistance(distanceKm);

  const [tokens, prefs] = await Promise.all([
    prisma.deviceToken.findMany({ where: { userId, isActive: true }, select: { token: true } }),
    prisma.notificationPreference.findUnique({ where: { userId } }),
  ]);

  if (prefs?.emergencyAlerts !== false && tokens.length) {
    await sendPushNotification(
      tokens.map((t) => t.token),
      {
        title,
        body: `Emergency: ${bloodLabel} blood required. Approx. ${distance} away. Tap to respond.`,
      },
      {
        type: 'EMERGENCY_REQUEST',
        emergencyRequestId: emergency.id,
        bloodGroup: emergency.bloodGroup,
      }
    );
  }

  const body = `${bloodLabel} blood needed urgently. Approx. ${distance} away.`;

  await prisma.notification.create({
    data: {
      userId,
      type: 'EMERGENCY_REQUEST',
      title,
      body,
      data: { emergencyRequestId: emergency.id },
    },
  });

  // Push real-time notification to donor's browser via socket
  emitToUser(userId, 'notification:new', {
    title,
    body,
    type: 'EMERGENCY_REQUEST',
    emergencyRequestId: emergency.id,
  });
}

async function notifyDonors(emergency, donors, radiusKm, radiusStage) {
  let count = 0;

  for (const donor of donors) {
    try {
      await prisma.emergencyDonorResponse.create({
        data: {
          emergencyRequestId: emergency.id,
          donorProfileId: donor.id,
          status: 'NOTIFIED',
          priorityScore: donor.priorityScore,
          distanceKm: donor.distanceKm,
          notifiedAtRadiusKm: radiusKm,
          radiusStage,
        },
      });
    } catch (err) {
      if (err.code === 'P2002') continue; // another search already notified this donor
      throw err;
    }

    await alertDonor(donor.userId, emergency, donor.distanceKm);
    count++;
  }

  await prisma.emergencyRequest.update({
    where: { id: emergency.id },
    data: { notifiedCount: { increment: count } },
  });

  broadcast(emergency, 'emergency:notification-sent', { count, radiusKm, radiusStage });

  return count;
}

// Notify every eligible donor within the radius who has not been contacted yet
async function searchAndNotify(emergency, radiusKm, radiusStage) {
  const hospital = await prisma.hospital.findUnique({ where: { id: emergency.hospitalId } });
  if (!hospital) return 0;

  const donors = await findEligibleDonors(
    emergency.bloodGroup,
    hospital.latitude,
    hospital.longitude,
    radiusKm,
    await getAlreadyNotifiedDonorIds(emergency.id)
  );

  return notifyDonors(emergency, donors, radiusKm, radiusStage);
}

// ─── Search lifecycle ────────────────────────────────────────────────────────

async function startEmergencySearch(emergencyRequestId) {
  const [firstStage] = await getRadiusStages();

  // Only one caller can move the request out of CREATED
  const started = await prisma.emergencyRequest.updateMany({
    where: { id: emergencyRequestId, status: 'CREATED' },
    data: {
      status: 'SEARCHING',
      currentRadiusKm: firstStage.radiusKm,
      radiusStage: 0,
      searchStartedAt: new Date(),
    },
  });
  if (!started.count) return null;

  const emergency = await prisma.emergencyRequest.findUnique({ where: { id: emergencyRequestId } });

  broadcast(emergency, 'emergency:created', { status: 'SEARCHING' });

  const notified = await searchAndNotify(emergency, firstStage.radiusKm, 0);
  return { emergency, notified };
}

async function expandRadius(emergency, stages) {
  const currentStage = emergency.radiusStage;
  const nextStage = stages[currentStage + 1];
  if (!nextStage) return false;

  const fromRadiusKm = stages[currentStage].radiusKm;
  const toRadiusKm = nextStage.radiusKm;

  const log = await prisma.$transaction(async (tx) => {
    // Matching on the current stage means two servers cannot expand the same stage twice
    const claimed = await tx.emergencyRequest.updateMany({
      where: { id: emergency.id, radiusStage: currentStage, status: { in: ACTIVE_STATUSES } },
      data: { currentRadiusKm: toRadiusKm, radiusStage: currentStage + 1 },
    });
    if (!claimed.count) return null;

    return tx.emergencyRadiusLog.create({
      data: { emergencyRequestId: emergency.id, fromRadiusKm, toRadiusKm },
    });
  });
  if (!log) return false;

  broadcast(emergency, 'emergency:radius-expanded', {
    fromRadiusKm,
    toRadiusKm,
    stage: currentStage + 1,
  });

  const donorsNotified = await searchAndNotify(emergency, toRadiusKm, currentStage + 1);
  await prisma.emergencyRadiusLog.update({ where: { id: log.id }, data: { donorsNotified } });

  return true;
}

// Called when a promised unit is lost (no-show or medical deferral)
async function resumeSearch(emergencyRequestId) {
  const emergency = await prisma.emergencyRequest.findUnique({ where: { id: emergencyRequestId } });
  if (!emergency || !isOpen(emergency) || emergency.acceptedUnits >= emergency.requiredUnits) return;

  // Donors who never answered may have ignored a request that already looked covered
  const pending = await prisma.emergencyDonorResponse.findMany({
    where: {
      emergencyRequestId,
      status: { in: ['NOTIFIED', 'VIEWED'] },
      donorProfile: {
        availability: 'AVAILABLE',
        activeEmergencyId: null,
        user: { accountStatus: 'ACTIVE' },
      },
    },
    select: { distanceKm: true, donorProfile: { select: { userId: true } } },
  });
  for (const response of pending) {
    await alertDonor(
      response.donorProfile.userId,
      emergency,
      response.distanceKm,
      'Blood Still Needed Urgently'
    );
  }

  await searchAndNotify(emergency, emergency.currentRadiusKm, emergency.radiusStage);
}

/**
 * Advance every open request that is due. Run periodically by the scheduler.
 * All timing comes from the database, so searches survive server restarts.
 */
async function processDueSearches(now = new Date()) {
  const stages = await getRadiusStages();
  const open = await prisma.emergencyRequest.findMany({
    where: {
      status: { in: ACTIVE_STATUSES },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    include: { radiusExpansions: { orderBy: { expandedAt: 'desc' }, take: 1 } },
  });

  for (const emergency of open) {
    try {
      if (emergency.status === 'CREATED') {
        if (now - emergency.createdAt >= START_GRACE_MS) await startEmergencySearch(emergency.id);
        continue;
      }
      if (emergency.acceptedUnits >= emergency.requiredUnits) continue;

      const stage = stages[emergency.radiusStage];
      const lastSearchAt =
        emergency.radiusExpansions[0]?.expandedAt || emergency.searchStartedAt || emergency.createdAt;
      if (stage && now - lastSearchAt >= stage.responseWaitMs) await expandRadius(emergency, stages);
    } catch (err) {
      console.error(`[Emergency] Search for ${emergency.id} failed:`, err.message);
    }
  }
}

/**
 * Free donors whose active emergency has ended or who are no longer committed to it.
 * Without this they would be skipped by every future search.
 */
function releaseStaleDonors() {
  return prisma.$executeRaw`
    UPDATE "DonorProfile" d
    SET "activeEmergencyId" = NULL
    WHERE d."activeEmergencyId" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM "EmergencyDonorResponse" r
        JOIN "EmergencyRequest" e ON e."id" = r."emergencyRequestId"
        WHERE r."donorProfileId" = d."id"
          AND e."id" = d."activeEmergencyId"
          AND r."status" IN ('ACCEPTED', 'ARRIVED')
          AND e."status" IN ('CREATED', 'SEARCHING', 'PARTIALLY_FULFILLED')
      )`;
}

// ─── Donor accepts or declines ───────────────────────────────────────────────

async function handleDonorResponse(emergencyRequestId, donorProfileId, response) {
  const existing = await prisma.emergencyDonorResponse.findUnique({
    where: {
      emergencyRequestId_donorProfileId: { emergencyRequestId, donorProfileId },
    },
    include: { emergencyRequest: true },
  });

  if (!existing) {
    throw new AppError('Donor was not notified for this emergency', 403, 'NOT_NOTIFIED');
  }

  const emergency = existing.emergencyRequest;
  const accepted = response === 'ACCEPTED';
  const now = new Date();
  const responseTimeMs = now.getTime() - existing.notifiedAt.getTime();

  if (accepted && !isOpen(emergency, now)) {
    throw new AppError('This emergency request is no longer active', 409, 'REQUEST_CLOSED');
  }

  // Each step only succeeds if its condition still holds, so simultaneous
  // responses can never accept more donors than the hospital asked for.
  const updated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.emergencyDonorResponse.updateMany({
      where: { id: existing.id, status: { in: ['NOTIFIED', 'VIEWED'] } },
      data: {
        status: response,
        respondedAt: now,
        responseTimeMs,
        viewedAt: existing.viewedAt || now,
      },
    });
    if (!claimed.count) {
      throw new AppError('Already responded to this emergency', 409, 'ALREADY_RESPONDED');
    }

    if (accepted) {
      const committed = await tx.donorProfile.updateMany({
        where: { id: donorProfileId, activeEmergencyId: null },
        data: { activeEmergencyId: emergencyRequestId },
      });
      if (!committed.count) {
        throw new AppError('You are already responding to another emergency', 409, 'DONOR_BUSY');
      }
    }

    const donor = await tx.donorProfile.findUnique({ where: { id: donorProfileId } });
    const responseCount = donor.responseCount + 1;
    await tx.donorProfile.update({
      where: { id: donorProfileId },
      data: {
        responseCount,
        acceptCount: { increment: accepted ? 1 : 0 },
        rejectCount: { increment: accepted ? 0 : 1 },
        avgResponseTimeMs: donor.avgResponseTimeMs
          ? Math.round((donor.avgResponseTimeMs * donor.responseCount + responseTimeMs) / responseCount)
          : responseTimeMs,
      },
    });

    if (accepted) {
      const place = await tx.emergencyRequest.updateMany({
        where: {
          id: emergencyRequestId,
          status: { in: ACTIVE_STATUSES },
          acceptedUnits: { lt: emergency.requiredUnits },
        },
        data: { acceptedUnits: { increment: 1 }, respondedCount: { increment: 1 } },
      });
      if (!place.count) {
        throw new AppError(
          'Enough donors have already accepted. We will alert you if blood is still needed.',
          409,
          'ENOUGH_DONORS'
        );
      }
    } else {
      await tx.emergencyRequest.update({
        where: { id: emergencyRequestId },
        data: { respondedCount: { increment: 1 } },
      });
    }

    return tx.emergencyDonorResponse.findUnique({
      where: { id: existing.id },
      include: {
        donorProfile: { select: { id: true, user: { select: { fullName: true } } } },
      },
    });
  });

  broadcast(emergency, 'emergency:donor-response', {
    donorProfileId,
    response,
    donorName: updated.donorProfile.user.fullName,
    responseTimeMs,
  });

  return updated;
}

// ─── Hospital updates a donor's progress ─────────────────────────────────────

async function updateResponseStatus(emergency, responseId, status) {
  const existing = await prisma.emergencyDonorResponse.findFirst({
    where: { id: responseId, emergencyRequestId: emergency.id },
  });
  if (!existing) throw new AppError('Donor response not found', 404, 'NOT_FOUND');

  const { donorProfileId } = existing;
  const now = new Date();
  const donated = status === 'DONATION_COMPLETED';
  const unitLost = status === 'NO_SHOW' || status === 'DEFERRED';

  const { response, request } = await prisma.$transaction(async (tx) => {
    const moved = await tx.emergencyDonorResponse.updateMany({
      where: { id: responseId, status: { in: RESPONSE_TRANSITIONS[status] } },
      data: {
        status,
        ...(status === 'ARRIVED' && { arrivedAt: now }),
        ...(donated && { completedAt: now }),
      },
    });
    if (!moved.count) {
      throw new AppError(
        `A donor must be ${RESPONSE_TRANSITIONS[status].join(' or ')} before being marked ${status}`,
        400,
        'INVALID_STATUS'
      );
    }

    if (donated) {
      await tx.donorProfile.update({
        where: { id: donorProfileId },
        data: { totalDonations: { increment: 1 }, lastDonationDate: now },
      });
    }

    let current = emergency;
    if (donated || unitLost) {
      await tx.donorProfile.updateMany({
        where: { id: donorProfileId, activeEmergencyId: emergency.id },
        data: { activeEmergencyId: null },
      });
      await tx.donorLiveLocation.deleteMany({
        where: { emergencyRequestId: emergency.id, donorProfileId },
      });

      // Lock the request so two donors finishing together are both counted
      await tx.$queryRaw`SELECT "id" FROM "EmergencyRequest" WHERE "id" = ${emergency.id} FOR UPDATE`;
      current = await tx.emergencyRequest.findUnique({ where: { id: emergency.id } });

      const donatedUnits = await tx.emergencyDonorResponse.count({
        where: { emergencyRequestId: emergency.id, status: 'DONATION_COMPLETED' },
      });
      const data = {};
      if (unitLost) data.acceptedUnits = Math.max(0, current.acceptedUnits - 1);
      if (!['CANCELLED', 'EXPIRED'].includes(current.status)) {
        if (donatedUnits >= current.requiredUnits) data.status = 'FULFILLED';
        else data.status = donatedUnits > 0 ? 'PARTIALLY_FULFILLED' : 'SEARCHING';
        data.fulfilledAt = data.status === 'FULFILLED' ? current.fulfilledAt || now : null;
      }
      current = await tx.emergencyRequest.update({ where: { id: emergency.id }, data });

      if (donated && current.status === 'FULFILLED') {
        await tx.auditLog.create({
          data: {
            action: 'EMERGENCY_FULFILLED',
            entityType: 'EmergencyRequest',
            entityId: emergency.id,
            details: { donatedUnits, requiredUnits: current.requiredUnits },
          },
        });
      }
    }

    return {
      request: current,
      response: await tx.emergencyDonorResponse.findUnique({
        where: { id: responseId },
        include: {
          donorProfile: { select: { id: true, user: { select: { fullName: true, phone: true } } } },
        },
      }),
    };
  });

  if (donated) await updateDonorEligibility(donorProfileId);

  broadcast(request, 'emergency:donor-response', {
    donorProfileId,
    response: status,
    donorName: response.donorProfile.user.fullName,
  });

  if (donated || unitLost) {
    broadcast(request, 'emergency:status-changed', {
      status: request.status,
      acceptedUnits: request.acceptedUnits,
      reason: status,
    });
  }
  if (donated && request.status === 'FULFILLED') {
    broadcast(request, 'emergency:fulfilled', {
      acceptedUnits: request.acceptedUnits,
      requiredUnits: request.requiredUnits,
    });
  }
  if (unitLost) {
    resumeSearch(request.id).catch((err) =>
      console.error(`[Emergency] Resuming ${request.id} failed:`, err.message)
    );
  }

  return response;
}

// ─── Cancellation ────────────────────────────────────────────────────────────

async function cancelEmergency(emergency) {
  const cancelled = await prisma.emergencyRequest.updateMany({
    where: { id: emergency.id, status: { in: ACTIVE_STATUSES } },
    data: { status: 'CANCELLED', cancelledAt: new Date() },
  });
  if (!cancelled.count) throw new AppError('Request cannot be cancelled', 400, 'INVALID_STATUS');

  broadcast(emergency, 'emergency:cancelled', { status: 'CANCELLED' });

  // Tell donors who are on their way, and make them available for other emergencies
  const committed = await prisma.emergencyDonorResponse.findMany({
    where: { emergencyRequestId: emergency.id, status: { in: COMMITTED_STATUSES } },
    select: { donorProfile: { select: { userId: true } } },
  });
  await prisma.donorProfile.updateMany({
    where: { activeEmergencyId: emergency.id },
    data: { activeEmergencyId: null },
  });
  await prisma.donorLiveLocation.deleteMany({ where: { emergencyRequestId: emergency.id } });

  const title = 'Emergency Request Cancelled';
  const body = 'The hospital has cancelled this request. You no longer need to travel. Thank you for responding.';
  for (const { donorProfile } of committed) {
    const data = { emergencyRequestId: emergency.id };
    await createNotification(donorProfile.userId, 'REQUEST_CANCELLED', title, body, data);
    emitToUser(donorProfile.userId, 'notification:new', { title, body, type: 'REQUEST_CANCELLED', ...data });
  }

  return prisma.emergencyRequest.findUnique({ where: { id: emergency.id } });
}

async function checkDuplicateRequest(hospitalId, data) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const similar = await prisma.emergencyRequest.findFirst({
    where: {
      hospitalId,
      bloodGroup: data.bloodGroup,
      requiredUnits: data.requiredUnits,
      patientRef: data.patientRef || undefined,
      createdAt: { gte: oneHourAgo },
      status: { notIn: ['CANCELLED', 'EXPIRED'] },
    },
  });
  return similar;
}

module.exports = {
  setSocketIO,
  startEmergencySearch,
  processDueSearches,
  resumeSearch,
  releaseStaleDonors,
  handleDonorResponse,
  updateResponseStatus,
  cancelEmergency,
  checkDuplicateRequest,
};
