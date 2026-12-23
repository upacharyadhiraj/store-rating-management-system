const ApiError = require('../utils/ApiError');

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'request',
    message: issue.message,
  }));
}

function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const details = formatZodIssues(result.error.issues);
      const firstMessage = details[0]?.message || 'Validation failed.';
      return next(new ApiError(400, firstMessage, details));
    }

    req[target] = result.data;
    return next();
  };
}

module.exports = validate;
