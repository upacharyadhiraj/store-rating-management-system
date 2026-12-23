const bcrypt = require('bcryptjs');
const { Role } = require('@prisma/client');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta, parseSort } = require('../utils/pagination');
const { safeUserSelect } = require('./authService');

const BCRYPT_SALT_ROUNDS = 12;

function roundRating(value) {
  if (value === null || value === undefined) return 0;
  return Number(Number(value).toFixed(2));
}

async function getDashboardStats() {
  const [totalUsers, totalStores, totalRatings, avgResult, recentUsers, recentStores, recentRatings] =
    await Promise.all([
      prisma.user.count(),
      prisma.store.count(),
      prisma.rating.count(),
      prisma.rating.aggregate({ _avg: { rating: true } }),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: safeUserSelect,
      }),
      prisma.store.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: {
            select: { id: true, name: true, email: true },
          },
          _count: {
            select: { ratings: true },
          },
        },
      }),
      prisma.rating.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          store: { select: { id: true, name: true } },
        },
      }),
    ]);

  const roleCountsRaw = await prisma.user.groupBy({
    by: ['role'],
    _count: { id: true },
  });

  const roleCounts = {
    SYSTEM_ADMIN: 0,
    NORMAL_USER: 0,
    STORE_OWNER: 0,
  };
  for (const row of roleCountsRaw) {
    roleCounts[row.role] = row._count.id;
  }

  const recentStoreIds = recentStores.map((s) => s.id);
  const storeAverages = recentStoreIds.length
    ? await prisma.rating.groupBy({
        by: ['storeId'],
        where: { storeId: { in: recentStoreIds } },
        _avg: { rating: true },
        _count: { id: true },
      })
    : [];

  const avgMap = new Map(storeAverages.map((row) => [row.storeId, row]));

  const formattedRecentStores = recentStores.map((store) => {
    const agg = avgMap.get(store.id);
    return {
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      owner: store.owner,
      ratingCount: agg?._count.id || 0,
      averageRating: roundRating(agg?._avg.rating),
      createdAt: store.createdAt,
    };
  });

  return {
    summary: {
      totalUsers,
      totalStores,
      totalRatings,
      overallAverageRating: roundRating(avgResult._avg.rating),
      roleCounts,
    },
    recentUsers,
    recentStores: formattedRecentStores,
    recentRatings: recentRatings.map((r) => ({
      id: r.id,
      rating: r.rating,
      user: r.user,
      store: r.store,
      createdAt: r.createdAt,
    })),
  };
}

async function createUser({ name, email, address, password, role }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'A user with this email address already exists.');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  return prisma.user.create({
    data: {
      name,
      email,
      address,
      password: hashedPassword,
      role,
    },
    select: safeUserSelect,
  });
}

async function listUsers(query) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const { sortBy, sortOrder } = parseSort(
    query,
    ['name', 'email', 'address', 'role', 'createdAt'],
    'createdAt',
    'desc'
  );

  const where = {};

  if (query.role) {
    where.role = query.role;
  }

  const andConditions = [];
  if (query.search) {
    andConditions.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }
  if (query.name) {
    andConditions.push({ name: { contains: query.name, mode: 'insensitive' } });
  }
  if (query.email) {
    andConditions.push({ email: { contains: query.email, mode: 'insensitive' } });
  }
  if (query.address) {
    andConditions.push({ address: { contains: query.address, mode: 'insensitive' } });
  }
  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        ...safeUserSelect,
        ownedStores: {
          select: { id: true, name: true },
        },
        _count: {
          select: { ratings: true, ownedStores: true },
        },
      },
    }),
  ]);

  // Compute average ratings for store owners on this page
  const ownerStoreIds = users
    .filter((u) => u.role === Role.STORE_OWNER)
    .flatMap((u) => u.ownedStores.map((s) => s.id));

  let storeRatingStats = new Map();
  if (ownerStoreIds.length > 0) {
    const grouped = await prisma.rating.groupBy({
      by: ['storeId'],
      where: { storeId: { in: ownerStoreIds } },
      _sum: { rating: true },
      _count: { id: true },
    });
    storeRatingStats = new Map(grouped.map((g) => [g.storeId, g]));
  }

  const items = users.map((u) => {
    let ownerAverageRating = null;
    let ownerTotalRatings = null;

    if (u.role === Role.STORE_OWNER) {
      let sum = 0;
      let count = 0;
      for (const store of u.ownedStores) {
        const stat = storeRatingStats.get(store.id);
        if (stat) {
          sum += stat._sum.rating || 0;
          count += stat._count.id || 0;
        }
      }
      ownerAverageRating = count > 0 ? roundRating(sum / count) : 0;
      ownerTotalRatings = count;
    }

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      address: u.address,
      role: u.role,
      storeCount: u._count.ownedStores,
      ratingsSubmittedCount: u._count.ratings,
      ownerAverageRating,
      ownerTotalRatings,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    };
  });

  return {
    users: items,
    pagination: buildPaginationMeta({ total, page, limit }),
  };
}

async function getUserDetails(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...safeUserSelect,
      ownedStores: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          address: true,
          createdAt: true,
        },
      },
      ratings: {
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          rating: true,
          createdAt: true,
          updatedAt: true,
          store: {
            select: { id: true, name: true, email: true, address: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  let ownedStoresWithRatings = [];
  let ownerSummary = null;

  if (user.role === Role.STORE_OWNER) {
    const storeIds = user.ownedStores.map((s) => s.id);
    const grouped = storeIds.length
      ? await prisma.rating.groupBy({
          by: ['storeId'],
          where: { storeId: { in: storeIds } },
          _avg: { rating: true },
          _sum: { rating: true },
          _count: { id: true },
        })
      : [];

    const map = new Map(grouped.map((g) => [g.storeId, g]));
    let totalSum = 0;
    let totalCount = 0;

    ownedStoresWithRatings = user.ownedStores.map((store) => {
      const stat = map.get(store.id);
      const count = stat?._count.id || 0;
      const sum = stat?._sum.rating || 0;
      totalSum += sum;
      totalCount += count;

      return {
        ...store,
        ratingCount: count,
        averageRating: count > 0 ? roundRating(stat._avg.rating) : 0,
      };
    });

    ownerSummary = {
      totalStores: ownedStoresWithRatings.length,
      totalRatings: totalCount,
      averageRating: totalCount > 0 ? roundRating(totalSum / totalCount) : 0,
    };
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    address: user.address,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    ownerSummary,
    ownedStores: ownedStoresWithRatings,
    submittedRatings: user.ratings,
  };
}

async function listStores(query) {
  const { page, limit, skip } = parsePagination(query, 10, 100);
  const { sortBy, sortOrder } = parseSort(
    query,
    ['name', 'email', 'address', 'averageRating', 'ratingCount', 'createdAt'],
    'createdAt',
    'desc'
  );

  const where = {};
  const andConditions = [];

  if (query.search) {
    andConditions.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }
  if (query.name) {
    andConditions.push({ name: { contains: query.name, mode: 'insensitive' } });
  }
  if (query.email) {
    andConditions.push({ email: { contains: query.email, mode: 'insensitive' } });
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
    include: {
      owner: {
        select: { id: true, name: true, email: true },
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

  let enriched = stores.map((store) => {
    const stat = avgMap.get(store.id);
    return {
      id: store.id,
      name: store.name,
      email: store.email,
      address: store.address,
      ownerId: store.ownerId,
      owner: store.owner,
      ratingCount: stat?._count.id || 0,
      averageRating: stat ? roundRating(stat._avg.rating) : 0,
      createdAt: store.createdAt,
      updatedAt: store.updatedAt,
    };
  });

  if (isComputedSort) {
    const multiplier = sortOrder === 'asc' ? 1 : -1;
    enriched.sort((a, b) => (a[sortBy] - b[sortBy]) * multiplier);
    enriched = enriched.slice(skip, skip + limit);
  }

  return {
    stores: enriched,
    pagination: buildPaginationMeta({ total, page, limit }),
  };
}

async function verifyStoreOwner(ownerId) {
  const owner = await prisma.user.findUnique({
    where: { id: ownerId },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!owner) {
    throw new ApiError(404, 'Selected store owner does not exist.');
  }
  if (owner.role !== Role.STORE_OWNER) {
    throw new ApiError(400, 'Assigned owner must have the STORE_OWNER role.');
  }

  return owner;
}

async function createStore({ name, email, address, ownerId }) {
  const existing = await prisma.store.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'A store with this email address already exists.');
  }

  await verifyStoreOwner(ownerId);

  const store = await prisma.store.create({
    data: { name, email, address, ownerId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  return {
    ...store,
    ratingCount: 0,
    averageRating: 0,
  };
}

async function reassignStoreOwner(storeId, ownerId) {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) {
    throw new ApiError(404, 'Store not found.');
  }

  await verifyStoreOwner(ownerId);

  const updated = await prisma.store.update({
    where: { id: storeId },
    data: { ownerId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  const stats = await prisma.rating.aggregate({
    where: { storeId },
    _avg: { rating: true },
    _count: { id: true },
  });

  return {
    ...updated,
    ratingCount: stats._count.id || 0,
    averageRating: roundRating(stats._avg.rating),
  };
}

module.exports = {
  getDashboardStats,
  createUser,
  listUsers,
  getUserDetails,
  listStores,
  createStore,
  reassignStoreOwner,
};
