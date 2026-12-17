// Copies only the allowed fields from the request body.
// This stops a client from setting fields it should not touch
// (for example revisionCount or _id) and skips fields that were not sent.
function pick(body, fields) {
  const result = {};
  for (const field of fields) {
    if (body && body[field] !== undefined) result[field] = body[field];
  }
  return result;
}

module.exports = pick;
