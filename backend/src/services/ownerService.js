const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta, parseSort } = require('../utils/pagination');

function roundRating(value) {
  if (value === null || value === undefined) return 0;
  return Number(Number(value).toFixed(2));
}

async function getOwnerDashboard(ownerId) {
  const stores = await prisma.store.findMany({
    where: { ownerId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      address: true,
      createdAt: true,
    },
  });

  const storeIds = stores.map((s) => s.id);

  if (storeIds.length === 0) {
    return {
      summary: {
        totalStores: 0,
        totalRatings: 0,
        averageRating: 0,
      },
      stores: [],
      recentRatings: [],
      ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
    };
  }

  const [overallAgg, perStoreAgg, recentRatings, distributionRaw] = await Promise.all([
    prisma.rating.aggregate({
      where: { storeId: { in: storeIds } },
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.rating.groupBy({
      by: ['storeId'],
      where: { storeId: { in: storeIds } },
      _avg: { rating: true },
      _count: { id: true },
    }),
    prisma.rating.findMany({
      where: { storeId: { in: storeIds } },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        user: { select: { id: true, name: true, email: true } },
        store: { select: { id: true, name: true } },
      },
    }),
    prisma.rating.groupBy({
      by: ['rating'],
      where: { storeId: { in: storeIds } },
      _count: { id: true },
    }),
  ]);

  const storeAggMap = new Map(perStoreAgg.map((row) => [row.storeId, row]));
  const distMap = new Map(distributionRaw.map((row) => [row.rating, row._count.id]));

  const formattedStores = stores.map((store) => {
    const stat = storeAggMap.get(store.id);
    return {
      ...store,
      ratingCount: stat?._count.id || 0,
      averageRating: roundRating(stat?._avg.rating),
    };
  });

  return {
    summary: {
      totalStores: stores.length,
      totalRatings: overallAgg._count.id || 0,
      averageRating: roundRating(overallAgg._avg.rating),
    },
    stores: formattedStores,
    recentRatings: recentRatings.map((r) => ({
      id: r.id,
      rating: r.rating,
      user: r.user,
      store: r.store,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
    ratingDistribution: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: distMap.get(stars) || 0,
    })),
  };
}

async function listOwnerStores(ownerId, query) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const { sortBy, sortOrder } = parseSort(
    query,
    ['name', 'address', 'averageRating', 'ratingCount', 'createdAt'],
    'createdAt',
    'desc'
  );

  const where = { ownerId };
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
      { address: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const isComputedSort = sortBy === 'averageRating' || sortBy === 'ratingCount';

  const stores = await prisma.store.findMany({
    where,
    orderBy: isComputedSort ? { createdAt: 'desc' } : { [sortBy]: sortOrder },
    ...(isComputedSort ? {} : { skip, take: limit }),
    select: {
      id: true,
      name: true,
      email: true,
      address: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const total = isComputedSort ? stores.length : await prisma.store.count({ where });
  const storeIds = stores.map((s) => s.id);

  const grouped = storeIds.length
    ? await prisma.rating.groupBy({
        by: ['storeId'],
        where: { storeId: { in: storeIds } },
        _avg: { rating: true },
        _count: { id: true },
      })
    : [];

  const avgMap = new Map(grouped.map((g) => [g.storeId, g]));

  let items = stores.map((store) => {
    const stat = avgMap.get(store.id);
    return {
      ...store,
      ratingCount: stat?._count.id || 0,
      averageRating: roundRating(stat?._avg.rating),
    };
  });

  if (isComputedSort) {
    const multiplier = sortOrder === 'asc' ? 1 : -1;
    items.sort((a, b) => (a[sortBy] - b[sortBy]) * multiplier);
    items = items.slice(skip, skip + limit);
  }

  return {
    stores: items,
    pagination: buildPaginationMeta({ total, page, limit }),
  };
}

async function listOwnerRatings(ownerId, query) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const { sortBy, sortOrder } = parseSort(
    query,
    ['rating', 'createdAt', 'userName', 'userEmail', 'storeName'],
    'createdAt',
    'desc'
  );

  // If storeId filter is provided, verify the store belongs to this owner (prevent IDOR)
  if (query.storeId) {
    const ownedStore = await prisma.store.findFirst({
      where: { id: query.storeId, ownerId },
      select: { id: true },
    });
    if (!ownedStore) {
      throw new ApiError(403, 'Forbidden: You can only view ratings for your own stores.');
    }
  }

  const where = {
    store: { ownerId },
  };

  if (query.storeId) {
    where.storeId = query.storeId;
  }

  if (query.search) {
    where.OR = [
      { user: { name: { contains: query.search, mode: 'insensitive' } } },
      { user: { email: { contains: query.search, mode: 'insensitive' } } },
      { store: { name: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  let orderBy = { createdAt: sortOrder };
  if (sortBy === 'rating') orderBy = { rating: sortOrder };
  if (sortBy === 'userName') orderBy = { user: { name: sortOrder } };
  if (sortBy === 'userEmail') orderBy = { user: { email: sortOrder } };
  if (sortBy === 'storeName') orderBy = { store: { name: sortOrder } };

  const [total, ratings] = await Promise.all([
    prisma.rating.count({ where }),
    prisma.rating.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        user: { select: { id: true, name: true, email: true } },
        store: { select: { id: true, name: true, address: true } },
      },
    }),
  ]);

  return {
    ratings: ratings.map((r) => ({
      id: r.id,
      rating: r.rating,
      userName: r.user.name,
      userEmail: r.user.email,
      storeId: r.store.id,
      storeName: r.store.name,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
    pagination: buildPaginationMeta({ total, page, limit }),
  };
}

module.exports = {
  getOwnerDashboard,
  listOwnerStores,
  listOwnerRatings,
};
