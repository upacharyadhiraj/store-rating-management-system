const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');

function roundRating(value) {
  if (value === null || value === undefined) return 0;
  return Number(Number(value).toFixed(2));
}

async function getStoreAggregate(storeId) {
  const stats = await prisma.rating.aggregate({
    where: { storeId },
    _avg: { rating: true },
    _count: { id: true },
  });
  return {
    averageRating: roundRating(stats._avg.rating),
    ratingCount: stats._count.id || 0,
  };
}

async function submitRating(userId, { storeId, rating }) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { id: true, name: true },
  });
  if (!store) {
    throw new ApiError(404, 'Store not found.');
  }

  const existing = await prisma.rating.findUnique({
    where: {
      userId_storeId: { userId, storeId },
    },
  });

  if (existing) {
    throw new ApiError(
      409,
      'You have already rated this store. Please update your existing rating instead.'
    );
  }

  const created = await prisma.rating.create({
    data: { userId, storeId, rating },
    select: {
      id: true,
      userId: true,
      storeId: true,
      rating: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const storeStats = await getStoreAggregate(storeId);

  return {
    rating: created,
    storeStats,
  };
}

async function updateRating(userId, ratingId, { rating }) {
  const existing = await prisma.rating.findUnique({
    where: { id: ratingId },
  });

  if (!existing) {
    throw new ApiError(404, 'Rating not found.');
  }

  // Prevent IDOR: users can only update their own ratings
  if (existing.userId !== userId) {
    throw new ApiError(403, 'Forbidden: You can only modify your own ratings.');
  }

  const updated = await prisma.rating.update({
    where: { id: ratingId },
    data: { rating },
    select: {
      id: true,
      userId: true,
      storeId: true,
      rating: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const storeStats = await getStoreAggregate(existing.storeId);

  return {
    rating: updated,
    storeStats,
  };
}

async function getMyRatings(userId) {
  const ratings = await prisma.rating.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      store: {
        select: { id: true, name: true, address: true },
      },
    },
  });

  const storeIds = ratings.map((r) => r.storeId);
  const grouped = storeIds.length
    ? await prisma.rating.groupBy({
        by: ['storeId'],
        where: { storeId: { in: storeIds } },
        _avg: { rating: true },
        _count: { id: true },
      })
    : [];

  const avgMap = new Map(grouped.map((g) => [g.storeId, g]));

  return ratings.map((r) => {
    const stat = avgMap.get(r.storeId);
    return {
      id: r.id,
      rating: r.rating,
      storeId: r.storeId,
      storeName: r.store.name,
      storeAddress: r.store.address,
      storeAverageRating: roundRating(stat?._avg.rating),
      storeRatingCount: stat?._count.id || 0,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });
}

module.exports = {
  submitRating,
  updateRating,
  getMyRatings,
};
