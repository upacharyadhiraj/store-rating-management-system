const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta, parseSort } = require('../utils/pagination');

function roundRating(value) {
  if (value === null || value === undefined) return 0;
  return Number(Number(value).toFixed(2));
}

async function listStoresForUser(userId, query) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const { sortBy, sortOrder } = parseSort(
    query,
    ['name', 'address', 'averageRating', 'ratingCount', 'createdAt'],
    'createdAt',
    'desc'
  );

  const where = {};
  const andConditions = [];

  if (query.search) {
    andConditions.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }
  if (query.name) {
    andConditions.push({ name: { contains: query.name, mode: 'insensitive' } });
  }
  if (query.address) {
    andConditions.push({ address: { contains: query.address, mode: 'insensitive' } });
  }
  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  const isComputedSort = sortBy === 'averageRating' || sortBy === 'ratingCount';

  const stores = await prisma.store.findMany({
    where,
    orderBy: isComputedSort ? { createdAt: 'desc' } : { [sortBy]: sortOrder },
    ...(isComputedSort ? {} : { skip, take: limit }),
    select: {
      id: true,
      name: true,
      address: true,
      createdAt: true,
      ratings: {
        where: { userId },
        select: { id: true, rating: true, updatedAt: true },
      },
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
    const myRating = store.ratings[0] || null;

    return {
      id: store.id,
      name: store.name,
      address: store.address,
      averageRating: stat ? roundRating(stat._avg.rating) : 0,
      ratingCount: stat?._count.id || 0,
      userRating: myRating
        ? {
            id: myRating.id,
            rating: myRating.rating,
            updatedAt: myRating.updatedAt,
          }
        : null,
      createdAt: store.createdAt,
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

async function getStoreByIdForUser(storeId, userId) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      address: true,
      createdAt: true,
      ratings: {
        where: { userId },
        select: { id: true, rating: true, createdAt: true, updatedAt: true },
      },
    },
  });

  if (!store) {
    throw new ApiError(404, 'Store not found.');
  }

  const stats = await prisma.rating.aggregate({
    where: { storeId },
    _avg: { rating: true },
    _count: { id: true },
  });

  const myRating = store.ratings[0] || null;

  return {
    id: store.id,
    name: store.name,
    address: store.address,
    averageRating: roundRating(stats._avg.rating),
    ratingCount: stats._count.id || 0,
    userRating: myRating,
    createdAt: store.createdAt,
  };
}

module.exports = {
  listStoresForUser,
  getStoreByIdForUser,
};
