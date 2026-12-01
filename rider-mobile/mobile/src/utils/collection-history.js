export function parsePkrAmount(value) {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return null;
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

export function formatPkrAmount(value) {
  const amount = parsePkrAmount(value);
  return amount === null ? 'Amount unavailable' : `PKR ${amount.toLocaleString('en-US')}`;
}

export function mapFieldVisitLog(row) {
  return {
    id: row.field_collection_id,
    taskId: row.task_id || null,
    date: row.collection_date,
    time: row.collection_time,
    box: row.box_id,
    area: row.area,
    locationType: row.location_type,
    amt: parsePkrAmount(row.total_cash_counted_pkr),
    status: row.collection_status,
    remarks: row.remarks,
  };
}
