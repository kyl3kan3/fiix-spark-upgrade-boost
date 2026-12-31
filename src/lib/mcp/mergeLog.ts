export interface MaintenanceLog {
  date: string;
  technician?: string;
  shift_start?: string;
  shift_end?: string;
  tasks?: { description: string; asset_id?: string; completed?: boolean }[];
  equipment_readings?: { equipment: string; type: string; value: string; unit?: string; status?: string }[];
  incidents?: { description: string; severity: string; resolved?: boolean }[];
  notes?: string;
}

const withoutId = (row: Record<string, any>) =>
  JSON.stringify(Object.entries(row).filter(([key, value]) => key !== "id" && value !== undefined).sort(([a], [b]) => a.localeCompare(b)));

function append(current: unknown, added: Record<string, any>[]) {
  const rows = Array.isArray(current) ? [...current] : [];
  const seen = new Set(rows.map(withoutId));
  for (const row of added) {
    const key = withoutId(row);
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({ id: crypto.randomUUID(), ...row });
  }
  return rows;
}

function appendText(current: string | null | undefined, added: string | undefined, separator: string) {
  if (!added) return current ?? null;
  if (!current) return added;
  return current.split(separator).includes(added) || current === added ? current : `${current}${separator}${added}`;
}

/** Adds an incoming log to a saved day, in the shape the calendar's daily log reads, without dropping saved entries. */
export function mergeLog(existing: Record<string, any> | null, log: MaintenanceLog) {
  const times = [existing?.shift_start?.slice(0, 5), existing?.shift_end?.slice(0, 5)];
  // A day holds one shift. Keep the saved one and note a different one rather than losing either.
  const otherShift =
    (log.shift_start && times[0] && log.shift_start !== times[0]) || (log.shift_end && times[1] && log.shift_end !== times[1])
      ? `Additional shift: ${log.shift_start ?? "?"}–${log.shift_end ?? "?"}`
      : undefined;
  return {
    technician: appendText(existing?.technician, log.technician, ", "),
    shift_start: existing?.shift_start ?? log.shift_start ?? null,
    shift_end: existing?.shift_end ?? log.shift_end ?? null,
    tasks: append(existing?.tasks, (log.tasks ?? []).map(({ asset_id, completed, description }) => ({
      description,
      completed: completed ?? true,
      ...(asset_id ? { assetId: asset_id } : {}),
    }))),
    equipment_readings: append(existing?.equipment_readings, (log.equipment_readings ?? []).map((row) => ({
      ...row,
      unit: row.unit ?? "",
      status: row.status ?? "normal",
    }))),
    incidents: append(existing?.incidents, (log.incidents ?? []).map((row) => ({ ...row, resolved: row.resolved ?? false }))),
    notes: appendText(appendText(existing?.notes, log.notes, "\n\n"), otherShift, "\n\n"),
  };
}
