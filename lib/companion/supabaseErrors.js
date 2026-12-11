export function isMissingRelationError(error) {
  const msg = String(error?.message || '');
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    /does not exist|schema cache/i.test(msg)
  );
}

export function isMissingColumnError(error) {
  const msg = String(error?.message || '');
  return error?.code === '42703' || /column .* does not exist/i.test(msg);
}
