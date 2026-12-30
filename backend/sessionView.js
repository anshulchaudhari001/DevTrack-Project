// The previous deployment stored seconds without an isRunning field.
module.exports = (row) =>
  row.isRunning === undefined && row.endTime
    ? { ...row, isRunning: false, duration: Math.max(0, row.endTime - row.startTime) }
    : row
