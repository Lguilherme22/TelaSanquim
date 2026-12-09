function positiveId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    const error = new Error("Identificador invalido.");
    error.status = 400;
    throw error;
  }
  return id;
}

module.exports = { positiveId };
