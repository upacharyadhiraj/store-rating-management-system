function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

function buildPaginationMeta({ total, page, limit }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

function parseSort(query = {}, allowedFields = ['createdAt'], defaultField = 'createdAt', defaultOrder = 'desc') {
  const sortBy = allowedFields.includes(query.sortBy) ? query.sortBy : defaultField;
  const rawOrder = String(query.sortOrder || defaultOrder).toLowerCase();
  const sortOrder = rawOrder === 'asc' ? 'asc' : 'desc';

  return { sortBy, sortOrder };
}

module.exports = {
  parsePagination,
  buildPaginationMeta,
  parseSort,
};
