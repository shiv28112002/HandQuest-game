import { ALL_ACTIVITIES } from '../data/activities';
import { FatigueLog, GameLevel, PatientProfile, SessionRecord } from '../types/handquest';

const STORAGE_KEYS = {
  patients: 'handquest_patients_v2',
  activePatientId: 'handquest_active_patient_v2',
  sessions: 'handquest_sessions_v2',
  fatigueLogs: 'handquest_fatigue_v2',
};

const LEGACY_STORAGE_KEYS = [
  'handquest_patients_v1',
  'handquest_active_patient_v1',
  'handquest_sessions_v1',
  'handquest_fatigue_v1',
];

let legacyPurged = false;

function purgeLegacyStorageOnce(): void {
  if (legacyPurged) return;
  legacyPurged = true;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    for (const key of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function clearAllStoredPatientRecords(): SaveResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: true };
    }
    for (const key of [...LEGACY_STORAGE_KEYS, ...Object.values(STORAGE_KEYS)]) {
      window.localStorage.removeItem(key);
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to clear browser storage.',
    };
  }
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

function safeGetItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): SaveResult {
  try {
    const win = window as unknown as { __HANDQUEST_FAIL_NEXT_SAVE__?: boolean };
    if (win.__HANDQUEST_FAIL_NEXT_SAVE__) {
      win.__HANDQUEST_FAIL_NEXT_SAVE__ = false;
      throw new Error('Simulated storage write failure');
    }
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('Local storage is unavailable');
    }
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save data to browser storage.',
    };
  }
}

export function generateNextPatientId(
  patients: PatientProfile[],
  sessions: SessionRecord[] = []
): string {
  let maxNumber = 109;
  const seenIds = new Set<string>();

  for (const p of patients) {
    if (!p?.patientId) continue;
    const upper = p.patientId.trim().toUpperCase();
    seenIds.add(upper);
    const match = upper.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (!Number.isNaN(n) && n > maxNumber) maxNumber = n;
    }
  }
  for (const s of sessions) {
    if (!s?.patientId) continue;
    const upper = s.patientId.trim().toUpperCase();
    seenIds.add(upper);
    const match = upper.match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (!Number.isNaN(n) && n > maxNumber) maxNumber = n;
    }
  }

  let candidateNum = maxNumber + 1;
  let candidate = `HQ-PT-${candidateNum}`;
  while (seenIds.has(candidate)) {
    candidateNum += 1;
    candidate = `HQ-PT-${candidateNum}`;
  }
  return candidate;
}

export function formatPatientLabel(patient: Pick<PatientProfile, 'patientId' | 'patientName'>): string {
  const name = patient.patientName?.trim();
  return name || 'Player';
}

export function findMatchingPatientByName(
  patients: PatientProfile[],
  rawNameOrId: string
): PatientProfile | undefined {
  const normalized = rawNameOrId.trim().toLowerCase();
  if (!normalized) return undefined;
  const byName = patients.find(
    (p) => p.patientName && p.patientName.trim().toLowerCase() === normalized
  );
  if (byName) return byName;
  return patients.find((p) => p.patientId.trim().toLowerCase() === normalized);
}

export function normalizeSessionRecord(raw: Partial<SessionRecord>): SessionRecord | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.patientId !== 'string') {
    return null;
  }
  const activityDef = ALL_ACTIVITIES.find((a) => a.id === raw.activity);
  const dateStr = typeof raw.date === 'string' && raw.date ? raw.date : new Date().toISOString().slice(0, 10);
  const fallbackIso = `${dateStr}T10:00:00.000Z`;
  return {
    id: raw.id,
    patientId: raw.patientId,
    patientName: typeof raw.patientName === 'string' && raw.patientName.trim() ? raw.patientName.trim() : undefined,
    startedAt: typeof raw.startedAt === 'string' ? raw.startedAt : fallbackIso,
    endedAt: typeof raw.endedAt === 'string' ? raw.endedAt : fallbackIso,
    date: dateStr,
    durationSec: typeof raw.durationSec === 'number' ? raw.durationSec : 0,
    affectedHand: raw.affectedHand === 'left' || raw.affectedHand === 'right' ? raw.affectedHand : 'right',
    activity: raw.activity || 'magic_flower',
    activityTitle:
      typeof raw.activityTitle === 'string' && raw.activityTitle
        ? raw.activityTitle
        : activityDef?.title || String(raw.activity || 'Activity'),
    level: raw.level === 2 ? 2 : raw.level === 3 ? 3 : 1,
    accuracyPct:
      typeof raw.accuracyPct === 'number'
        ? Math.max(0, Math.min(100, Math.round(raw.accuracyPct)))
        : typeof raw.avgOppositionAccuracy === 'number'
        ? Math.max(0, Math.min(100, Math.round(raw.avgOppositionAccuracy)))
        : typeof raw.completionPct === 'number' && raw.completionPct > 0
        ? Math.max(0, Math.min(100, Math.round(raw.completionPct)))
        : null,
    status: raw.status === 'Stopped early' ? 'Stopped early' : 'Completed',
    isDemo: Boolean(raw.isDemo),
    successfulReps: typeof raw.successfulReps === 'number' ? raw.successfulReps : 0,
    targetReps: typeof raw.targetReps === 'number' ? raw.targetReps : 5,
    completionPct: typeof raw.completionPct === 'number' ? raw.completionPct : 0,
    avgTrackingConfidence:
      typeof raw.avgTrackingConfidence === 'number' ? raw.avgTrackingConfidence : null,
    blePacketStabilityPct:
      typeof raw.blePacketStabilityPct === 'number' ? raw.blePacketStabilityPct : null,
    avgExtensionEstimate:
      typeof raw.avgExtensionEstimate === 'number' ? raw.avgExtensionEstimate : null,
    avgPinchDistance: typeof raw.avgPinchDistance === 'number' ? raw.avgPinchDistance : null,
    avgOppositionAccuracy:
      typeof raw.avgOppositionAccuracy === 'number' ? raw.avgOppositionAccuracy : null,
    avgFingerCurlPct: typeof raw.avgFingerCurlPct === 'number' ? raw.avgFingerCurlPct : null,
    peakFsrRelativePct:
      typeof raw.peakFsrRelativePct === 'number' ? raw.peakFsrRelativePct : null,
    avgWristSmoothness:
      typeof raw.avgWristSmoothness === 'number' ? raw.avgWristSmoothness : null,
    peakWristRomDeg: typeof raw.peakWristRomDeg === 'number' ? raw.peakWristRomDeg : null,
    fatigueScore: typeof raw.fatigueScore === 'number' ? raw.fatigueScore : null,
    discomfortReported: typeof raw.discomfortReported === 'boolean' ? raw.discomfortReported : null,
  };
}

export function sortSessionsNewestFirst(list: SessionRecord[]): SessionRecord[] {
  return [...list].sort((a, b) => {
    const ta = Date.parse(a.endedAt || a.startedAt || a.date);
    const tb = Date.parse(b.endedAt || b.startedAt || b.date);
    if (!Number.isNaN(ta) && !Number.isNaN(tb) && ta !== tb) {
      return tb - ta;
    }
    return b.id.localeCompare(a.id);
  });
}

export function loadPatients(fallback: PatientProfile[]): PatientProfile[] {
  purgeLegacyStorageOnce();
  const raw = safeGetItem(STORAGE_KEYS.patients);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return parsed
      .filter((p): p is PatientProfile => Boolean(p && typeof p.patientId === 'string'))
      .map((p) => ({
        ...p,
        patientName:
          typeof p.patientName === 'string' && p.patientName.trim() ? p.patientName.trim() : undefined,
      }));
  } catch {
    return fallback;
  }
}

export function savePatients(patients: PatientProfile[]): SaveResult {
  return safeSetItem(STORAGE_KEYS.patients, JSON.stringify(patients));
}

export function loadActivePatientId(fallback: string): string {
  purgeLegacyStorageOnce();
  const raw = safeGetItem(STORAGE_KEYS.activePatientId);
  return raw && raw.trim() ? raw.trim() : fallback;
}

export function saveActivePatientId(patientId: string): SaveResult {
  return safeSetItem(STORAGE_KEYS.activePatientId, patientId);
}

export function loadSessions(fallback: SessionRecord[]): SessionRecord[] {
  purgeLegacyStorageOnce();
  const raw = safeGetItem(STORAGE_KEYS.sessions);
  if (!raw) return sortSessionsNewestFirst(fallback);
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return sortSessionsNewestFirst(fallback);
    const normalized = parsed
      .map((item) => normalizeSessionRecord(item))
      .filter((item): item is SessionRecord => item !== null);
    return sortSessionsNewestFirst(normalized);
  } catch {
    return sortSessionsNewestFirst(fallback);
  }
}

export function upsertSession(
  record: SessionRecord,
  currentSessions: SessionRecord[]
): { ok: boolean; sessions: SessionRecord[]; error?: string } {
  const existsIdx = currentSessions.findIndex((s) => s.id === record.id);
  const next =
    existsIdx >= 0
      ? currentSessions.map((s) => (s.id === record.id ? record : s))
      : [record, ...currentSessions];
  const sorted = sortSessionsNewestFirst(next);
  const res = safeSetItem(STORAGE_KEYS.sessions, JSON.stringify(sorted));
  if (!res.ok) {
    return { ok: false, sessions: currentSessions, error: res.error };
  }
  return { ok: true, sessions: sorted };
}

export function loadFatigueLogs(fallback: FatigueLog[]): FatigueLog[] {
  purgeLegacyStorageOnce();
  const raw = safeGetItem(STORAGE_KEYS.fatigueLogs);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function saveFatigueLogs(logs: FatigueLog[]): SaveResult {
  return safeSetItem(STORAGE_KEYS.fatigueLogs, JSON.stringify(logs));
}

function csvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSessionsCsv(
  sessions: SessionRecord[],
  patientsById?: Record<string, PatientProfile>
): string {
  const headers = [
    'patient_id',
    'patient_name',
    'session_id',
    'date_time',
    'date',
    'activity',
    'level',
    'affected_hand',
    'session_mode',
    'status',
    'duration_sec',
    'successful_reps',
    'target_reps',
    'completion_pct',
    'accuracy_pct',
    'avg_tracking_confidence_pct',
    'avg_finger_extension_pct',
    'avg_pinch_distance',
    'avg_opposition_accuracy_pct',
    'avg_finger_curl_pct',
    'ble_packet_stability_pct',
    'peak_fsr_relative_pct',
    'avg_wrist_smoothness',
    'peak_wrist_rom_deg',
    'fatigue_score',
    'discomfort_reported',
  ];

  const rows = sessions.map((s) => {
    const resolvedName = s.patientName || patientsById?.[s.patientId]?.patientName || '';
    return [
      csvCell(s.patientId),
      csvCell(resolvedName),
      csvCell(s.id),
      csvCell(s.startedAt),
      csvCell(s.date),
      csvCell(s.activityTitle),
      csvCell(`Level ${s.level || 1}`),
      csvCell(s.affectedHand),
      csvCell('Camera Tracking'),
      csvCell(s.status),
      csvCell(s.durationSec),
      csvCell(s.successfulReps),
      csvCell(s.targetReps),
      csvCell(s.completionPct),
      csvCell(s.accuracyPct ?? s.avgOppositionAccuracy ?? null),
      csvCell(
        s.avgTrackingConfidence !== null ? Math.round(s.avgTrackingConfidence * 100) : null
      ),
      csvCell(s.avgExtensionEstimate),
      csvCell(s.avgPinchDistance),
      csvCell(s.avgOppositionAccuracy),
      csvCell(s.avgFingerCurlPct),
      csvCell(s.blePacketStabilityPct),
      csvCell(s.peakFsrRelativePct),
      csvCell(s.avgWristSmoothness),
      csvCell(s.peakWristRomDeg),
      csvCell(s.fatigueScore),
      csvCell(
        s.discomfortReported === null ? null : s.discomfortReported ? 'Yes' : 'No'
      ),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function buildClinicalReportCsv(
  patient: PatientProfile,
  sessions: SessionRecord[]
): string {
  const avg = (vals: Array<number | null>): number | null => {
    const valid = vals.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (valid.length === 0) return null;
    return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(1));
  };

  const completedCount = sessions.filter((s) => s.status === 'Completed').length;
  const earlyStopCount = sessions.filter((s) => s.status === 'Stopped early').length;
  const totalReps = sessions.reduce((sum, s) => sum + s.successfulReps, 0);
  const totalDurationSec = sessions.reduce((sum, s) => sum + s.durationSec, 0);
  const discomfortCount = sessions.filter((s) => s.discomfortReported === true).length;

  const lines: string[] = [];
  lines.push(['section', 'metric', 'baseline', 'current_or_value', 'target_or_note'].map(csvCell).join(','));
  lines.push(
    ['Patient', 'Identity', patient.patientId, patient.patientName || '', patient.affectedHand || 'Unset']
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Clinical Outcomes',
      'Session Completion Rate (%)',
      patient.baselineCompletionPct,
      avg(sessions.map((s) => s.completionPct)),
      `${completedCount} completed / ${earlyStopCount} stopped early`,
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Clinical Outcomes',
      'Finger Extension (%)',
      patient.baselineExtensionPct,
      avg(sessions.map((s) => s.avgExtensionEstimate)),
      `Target ${patient.prescription.targetExtensionPct}%`,
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Clinical Outcomes',
      'Thumb Opposition Accuracy (%)',
      patient.baselineOppositionSuccessPct,
      avg(sessions.map((s) => s.avgOppositionAccuracy)),
      'Collect Stars',
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Clinical Outcomes',
      'Peak FSR Grip (%)',
      '',
      avg(sessions.map((s) => s.peakFsrRelativePct)),
      `Target ${patient.prescription.targetSqueezePct}%`,
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Clinical Outcomes',
      'Peak Wrist ROM (deg)',
      '',
      avg(sessions.map((s) => s.peakWristRomDeg)),
      `Target ${patient.prescription.targetWristRomDeg} deg`,
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Adherence & Safety',
      'Total Sessions / Reps / Practice Time',
      '',
      `${sessions.length} sessions / ${totalReps} reps / ${totalDurationSec}s`,
      'Camera Hand & Wrist Tracking',
    ]
      .map(csvCell)
      .join(',')
  );
  lines.push(
    [
      'Adherence & Safety',
      'Average Fatigue (1-5) & Discomfort Flags',
      '',
      avg(sessions.map((s) => s.fatigueScore)),
      `${discomfortCount} discomfort flags`,
    ]
      .map(csvCell)
      .join(',')
  );

  lines.push('');
  lines.push(
    [
      'activity',
      'sessions',
      'completed',
      'total_reps',
      'avg_completion_pct',
      'avg_duration_sec',
      'primary_motor_metric',
    ]
      .map(csvCell)
      .join(',')
  );

  for (const act of ALL_ACTIVITIES) {
    const actSessions = sessions.filter((s) => s.activity === act.id);
    if (actSessions.length === 0) continue;
    let primaryMetric = '';
    if (act.id === 'magic_flower' || act.id === 'catch_fireflies') {
      const val = avg(actSessions.map((s) => s.avgExtensionEstimate));
      if (val !== null) primaryMetric = `Extension ${val}%`;
    } else if (act.id === 'collect_stars') {
      const val = avg(actSessions.map((s) => s.avgOppositionAccuracy));
      if (val !== null) primaryMetric = `Opposition ${val}%`;
    } else if (act.id === 'fruit_collector') {
      const val = avg(actSessions.map((s) => s.peakFsrRelativePct));
      if (val !== null) primaryMetric = `Peak Squeeze ${val}%`;
    } else if (act.id === 'seed_plantation') {
      const val = avg(actSessions.map((s) => s.avgPinchDistance));
      if (val !== null) primaryMetric = `Pinch Dist ${val}`;
    } else if (act.id === 'water_garden' || act.id === 'dragon_egg_rescue' || act.id === 'turn_garden_tap') {
      const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
      const smooth = avg(actSessions.map((s) => s.avgWristSmoothness));
      primaryMetric = [rom !== null ? `ROM ${rom} deg` : '', smooth !== null ? `Smoothness ${smooth}` : '']
        .filter(Boolean)
        .join(' / ');
    } else if (act.id === 'unlock_garden_door') {
      const pinch = avg(actSessions.map((s) => s.avgPinchDistance));
      const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
      primaryMetric = [pinch !== null ? `Pinch ${pinch}` : '', rom !== null ? `ROM ${rom} deg` : '']
        .filter(Boolean)
        .join(' / ');
    } else if (act.id === 'musical_fingers' || act.id === 'rake_garden_path') {
      const val = avg(actSessions.map((s) => s.avgFingerCurlPct));
      if (val !== null) primaryMetric = `Curl ${val}%`;
    } else if (act.id === 'windmill_garden') {
      const acc = avg(actSessions.map((s) => s.accuracyPct ?? s.completionPct));
      if (acc !== null) primaryMetric = `Arc Control ${acc}%`;
    }

    lines.push(
      [
        act.title,
        actSessions.length,
        actSessions.filter((s) => s.status === 'Completed').length,
        actSessions.reduce((sum, s) => sum + s.successfulReps, 0),
        avg(actSessions.map((s) => s.completionPct)),
        avg(actSessions.map((s) => s.durationSec)),
        primaryMetric,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

export function buildBackendExportJson(
  patients: PatientProfile[],
  sessions: SessionRecord[],
  fatigueLogs: FatigueLog[]
): string {
  const avg = (vals: Array<number | null>): number | null => {
    const valid = vals.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (valid.length === 0) return null;
    return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(1));
  };

  const patientReports = patients.map((patient) => {
    const pSessions = sortSessionsNewestFirst(
      sessions.filter((s) => s.patientId === patient.patientId)
    );
    const completedCount = pSessions.filter((s) => s.status === 'Completed').length;
    const earlyStopCount = pSessions.filter((s) => s.status === 'Stopped early').length;

    const activityReports = ALL_ACTIVITIES.map((act) => {
      const actSessions = pSessions.filter((s) => s.activity === act.id);
      let primaryMotorMetric: string | null = null;
      if (actSessions.length > 0) {
        if (act.id === 'magic_flower' || act.id === 'catch_fireflies') {
          const val = avg(actSessions.map((s) => s.avgExtensionEstimate));
          if (val !== null) primaryMotorMetric = `Extension ${val}%`;
        } else if (act.id === 'collect_stars') {
          const val = avg(actSessions.map((s) => s.avgOppositionAccuracy));
          if (val !== null) primaryMotorMetric = `Opposition ${val}%`;
        } else if (act.id === 'fruit_collector') {
          const val = avg(actSessions.map((s) => s.peakFsrRelativePct));
          if (val !== null) primaryMotorMetric = `Peak Squeeze ${val}%`;
        } else if (act.id === 'seed_plantation') {
          const val = avg(actSessions.map((s) => s.avgPinchDistance));
          if (val !== null) primaryMotorMetric = `Pinch Dist ${val}`;
        } else if (act.id === 'water_garden' || act.id === 'dragon_egg_rescue' || act.id === 'turn_garden_tap') {
          const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
          const smooth = avg(actSessions.map((s) => s.avgWristSmoothness));
          primaryMotorMetric =
            [rom !== null ? `ROM ${rom} deg` : '', smooth !== null ? `Smoothness ${smooth}/100` : '']
              .filter(Boolean)
              .join(' / ') || null;
        } else if (act.id === 'unlock_garden_door') {
          const pinch = avg(actSessions.map((s) => s.avgPinchDistance));
          const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
          primaryMotorMetric =
            [pinch !== null ? `Pinch ${pinch}` : '', rom !== null ? `ROM ${rom} deg` : '']
              .filter(Boolean)
              .join(' / ') || null;
        } else if (act.id === 'musical_fingers' || act.id === 'rake_garden_path') {
          const val = avg(actSessions.map((s) => s.avgFingerCurlPct));
          if (val !== null) primaryMotorMetric = `Curl ${val}%`;
        } else if (act.id === 'windmill_garden') {
          const acc = avg(actSessions.map((s) => s.accuracyPct ?? s.completionPct));
          if (acc !== null) primaryMotorMetric = `Arc Control ${acc}%`;
        }
      }

      return {
        activityId: act.id,
        activityTitle: act.title,
        sessionsCount: actSessions.length,
        completedCount,
        totalReps: actSessions.reduce((sum, s) => sum + s.successfulReps, 0),
        avgCompletionPct: avg(actSessions.map((s) => s.completionPct)),
        avgDurationSec: avg(actSessions.map((s) => s.durationSec)),
        primaryMotorMetric,
      };
    });

    return {
      ...patient,
      clinicalReport: {
        sessionsCount: pSessions.length,
        completedCount,
        earlyStopCount,
        totalReps: pSessions.reduce((sum, s) => sum + s.successfulReps, 0),
        totalDurationSec: pSessions.reduce((sum, s) => sum + s.durationSec, 0),
        avgCompletionPct: avg(pSessions.map((s) => s.completionPct)),
        avgExtensionEstimatePct: avg(pSessions.map((s) => s.avgExtensionEstimate)),
        avgOppositionAccuracyPct: avg(pSessions.map((s) => s.avgOppositionAccuracy)),
        avgPinchDistance: avg(pSessions.map((s) => s.avgPinchDistance)),
        avgFingerCurlPct: avg(pSessions.map((s) => s.avgFingerCurlPct)),
        avgPeakFsrSqueezePct: avg(pSessions.map((s) => s.peakFsrRelativePct)),
        avgPeakWristRomDeg: avg(pSessions.map((s) => s.peakWristRomDeg)),
        avgWristSmoothness: avg(pSessions.map((s) => s.avgWristSmoothness)),
        avgTrackingConfidencePct: avg(
          pSessions.map((s) =>
            s.avgTrackingConfidence !== null ? s.avgTrackingConfidence * 100 : null
          )
        ),
        avgFatigueScore: avg(pSessions.map((s) => s.fatigueScore)),
        discomfortReportsCount: pSessions.filter((s) => s.discomfortReported === true).length,
      },
      activityReports,
      sessions: pSessions,
    };
  });

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      application: 'HandQuest Rehabilitation Backend Export',
      summary: {
        totalPatients: patients.length,
        totalSessions: sessions.length,
        totalFatigueLogs: fatigueLogs.length,
      },
      patients: patientReports,
      allSessions: sortSessionsNewestFirst(sessions),
      fatigueLogs,
    },
    null,
    2
  );
}

export function buildAllPatientsBackendCsv(
  patients: PatientProfile[],
  sessions: SessionRecord[],
  fatigueLogs: FatigueLog[]
): string {
  const avg = (vals: Array<number | null>): number | null => {
    const valid = vals.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    if (valid.length === 0) return null;
    return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(1));
  };

  const patientsById: Record<string, PatientProfile> = {};
  patients.forEach((p) => {
    patientsById[p.patientId] = p;
  });

  const lines: string[] = [];

  // Section 1: Patient Clinical Summaries
  lines.push('SECTION: PATIENT CLINICAL REPORTS');
  lines.push(
    [
      'patient_id',
      'patient_name',
      'cohort_label',
      'affected_hand',
      'sessions_count',
      'completed_count',
      'stopped_early_count',
      'total_reps',
      'total_duration_sec',
      'avg_completion_pct',
      'avg_extension_pct',
      'avg_opposition_pct',
      'avg_pinch_distance',
      'avg_finger_curl_pct',
      'avg_peak_squeeze_pct',
      'avg_wrist_rom_deg',
      'avg_wrist_smoothness',
      'avg_tracking_confidence_pct',
      'avg_fatigue_score',
      'discomfort_reports_count',
      'clinical_notes',
    ]
      .map(csvCell)
      .join(',')
  );

  for (const patient of patients) {
    const pSessions = sortSessionsNewestFirst(
      sessions.filter((s) => s.patientId === patient.patientId)
    );
    const completedCount = pSessions.filter((s) => s.status === 'Completed').length;
    const earlyStopCount = pSessions.filter((s) => s.status === 'Stopped early').length;

    lines.push(
      [
        patient.patientId,
        patient.patientName || '',
        patient.cohortLabel,
        patient.affectedHand || 'Unset',
        pSessions.length,
        completedCount,
        earlyStopCount,
        pSessions.reduce((sum, s) => sum + s.successfulReps, 0),
        pSessions.reduce((sum, s) => sum + s.durationSec, 0),
        avg(pSessions.map((s) => s.completionPct)),
        avg(pSessions.map((s) => s.avgExtensionEstimate)),
        avg(pSessions.map((s) => s.avgOppositionAccuracy)),
        avg(pSessions.map((s) => s.avgPinchDistance)),
        avg(pSessions.map((s) => s.avgFingerCurlPct)),
        avg(pSessions.map((s) => s.peakFsrRelativePct)),
        avg(pSessions.map((s) => s.peakWristRomDeg)),
        avg(pSessions.map((s) => s.avgWristSmoothness)),
        avg(
          pSessions.map((s) =>
            s.avgTrackingConfidence !== null ? s.avgTrackingConfidence * 100 : null
          )
        ),
        avg(pSessions.map((s) => s.fatigueScore)),
        pSessions.filter((s) => s.discomfortReported === true).length,
        patient.notes || '',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  // Section 2: Per-Patient Activity Reports
  lines.push('');
  lines.push('SECTION: ACTIVITY REPORTS BY PATIENT');
  lines.push(
    [
      'patient_id',
      'patient_name',
      'activity_id',
      'activity_title',
      'sessions_count',
      'completed_count',
      'total_reps',
      'avg_completion_pct',
      'avg_duration_sec',
      'primary_motor_metric',
    ]
      .map(csvCell)
      .join(',')
  );

  for (const patient of patients) {
    const pSessions = sessions.filter((s) => s.patientId === patient.patientId);
    for (const act of ALL_ACTIVITIES) {
      const actSessions = pSessions.filter((s) => s.activity === act.id);
      let primaryMetric = '';
      if (actSessions.length > 0) {
        if (act.id === 'magic_flower' || act.id === 'catch_fireflies') {
          const val = avg(actSessions.map((s) => s.avgExtensionEstimate));
          if (val !== null) primaryMetric = `Extension ${val}%`;
        } else if (act.id === 'collect_stars') {
          const val = avg(actSessions.map((s) => s.avgOppositionAccuracy));
          if (val !== null) primaryMetric = `Opposition ${val}%`;
        } else if (act.id === 'fruit_collector') {
          const val = avg(actSessions.map((s) => s.peakFsrRelativePct));
          if (val !== null) primaryMetric = `Peak Squeeze ${val}%`;
        } else if (act.id === 'seed_plantation') {
          const val = avg(actSessions.map((s) => s.avgPinchDistance));
          if (val !== null) primaryMetric = `Pinch Dist ${val}`;
        } else if (act.id === 'water_garden' || act.id === 'dragon_egg_rescue' || act.id === 'turn_garden_tap') {
          const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
          const smooth = avg(actSessions.map((s) => s.avgWristSmoothness));
          primaryMetric = [
            rom !== null ? `ROM ${rom} deg` : '',
            smooth !== null ? `Smoothness ${smooth}/100` : '',
          ]
            .filter(Boolean)
            .join(' / ');
        } else if (act.id === 'unlock_garden_door') {
          const pinch = avg(actSessions.map((s) => s.avgPinchDistance));
          const rom = avg(actSessions.map((s) => s.peakWristRomDeg));
          primaryMetric = [
            pinch !== null ? `Pinch ${pinch}` : '',
            rom !== null ? `ROM ${rom} deg` : '',
          ]
            .filter(Boolean)
            .join(' / ');
        } else if (act.id === 'musical_fingers' || act.id === 'rake_garden_path') {
          const val = avg(actSessions.map((s) => s.avgFingerCurlPct));
          if (val !== null) primaryMetric = `Curl ${val}%`;
        } else if (act.id === 'windmill_garden') {
          const acc = avg(actSessions.map((s) => s.accuracyPct ?? s.completionPct));
          if (acc !== null) primaryMetric = `Arc Control ${acc}%`;
        }
      }

      lines.push(
        [
          patient.patientId,
          patient.patientName || '',
          act.id,
          act.title,
          actSessions.length,
          actSessions.filter((s) => s.status === 'Completed').length,
          actSessions.reduce((sum, s) => sum + s.successfulReps, 0),
          avg(actSessions.map((s) => s.completionPct)),
          avg(actSessions.map((s) => s.durationSec)),
          primaryMetric,
        ]
          .map(csvCell)
          .join(',')
      );
    }
  }

  // Section 3: All Recorded Sessions Across All Patients
  lines.push('');
  lines.push('SECTION: ALL RECORDED SESSIONS');
  lines.push(buildSessionsCsv(sortSessionsNewestFirst(sessions), patientsById));

  // Section 4: Safety & Fatigue Logs
  lines.push('');
  lines.push('SECTION: FATIGUE AND SAFETY LOGS');
  lines.push(['log_id', 'timestamp', 'fatigue_score', 'discomfort_reported', 'action_taken', 'note'].map(csvCell).join(','));
  for (const log of fatigueLogs) {
    lines.push(
      [
        log.id,
        log.timestamp,
        log.fatigueScore,
        log.discomfortReported ? 'Yes' : 'No',
        log.actionTaken,
        log.note,
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

export interface PatientLevelProgress {
  level: GameLevel;
  sessionsPlayed: number;
  sessionsCompleted: number;
  avgAccuracyPct: number | null;
  reached: boolean;
  mastered: boolean;
}

export interface PatientProgressSummary {
  hasStarted: boolean;
  sessionsCount: number;
  completedCount: number;
  activeOrLatestActivity: string | null;
  activeOrLatestStatus: string | null;
  avgAccuracyPct: number | null;
  latestAccuracyPct: number | null;
  highestLevelReached: GameLevel;
  levelProgress: Record<GameLevel, PatientLevelProgress>;
  overallProgressPct: number;
  stageLabel: string;
}

export function computePatientProgressSummary(
  sessions: SessionRecord[]
): PatientProgressSummary {
  const ordered = sortSessionsNewestFirst(sessions);
  const hasStarted = ordered.length > 0;
  const latest = ordered[0] || null;

  const avgAccList = ordered
    .map((s) => s.accuracyPct ?? s.avgOppositionAccuracy ?? null)
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  const avgAccuracyPct =
    avgAccList.length > 0
      ? Math.round(avgAccList.reduce((sum, v) => sum + v, 0) / avgAccList.length)
      : null;
  const latestAccuracyPct = latest
    ? latest.accuracyPct ?? latest.avgOppositionAccuracy ?? null
    : null;

  const buildLevelStat = (lvl: GameLevel): PatientLevelProgress => {
    const list = ordered.filter((s) => (s.level || 1) === lvl);
    const done = list.filter((s) => s.status === 'Completed').length;
    const accs = list
      .map((s) => s.accuracyPct ?? s.avgOppositionAccuracy ?? null)
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
    const avgLvlAcc =
      accs.length > 0 ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null;
    return {
      level: lvl,
      sessionsPlayed: list.length,
      sessionsCompleted: done,
      avgAccuracyPct: avgLvlAcc,
      reached: list.length > 0,
      mastered: done > 0 && (avgLvlAcc === null || avgLvlAcc >= 70),
    };
  };

  const l1 = buildLevelStat(1);
  const l2 = buildLevelStat(2);
  const l3 = buildLevelStat(3);

  let highestLevelReached: GameLevel = 1;
  if (l3.reached) highestLevelReached = 3;
  else if (l2.reached || l1.mastered) highestLevelReached = 2;

  // Weighted clinical progression from Start (15%) -> Accuracy (25%) -> L1 (20%) -> L2 (20%) -> L3 (20%)
  let progress = 0;
  if (hasStarted) progress += 15;
  if (avgAccuracyPct !== null) progress += Math.round((Math.min(100, avgAccuracyPct) / 100) * 25);
  if (l1.sessionsCompleted > 0) progress += 20;
  else if (l1.reached) progress += 10;
  if (l2.sessionsCompleted > 0) progress += 20;
  else if (l2.reached) progress += 10;
  if (l3.sessionsCompleted > 0) progress += 20;
  else if (l3.reached) progress += 10;

  let stageLabel = 'Not Started';
  if (l3.mastered) stageLabel = 'Level 3 Mastered';
  else if (l3.reached) stageLabel = 'Level 3 Active';
  else if (l2.mastered) stageLabel = 'Level 2 Mastered · Ready for Level 3';
  else if (l2.reached) stageLabel = 'Level 2 Active';
  else if (l1.mastered) stageLabel = 'Level 1 Mastered · Ready for Level 2';
  else if (hasStarted) stageLabel = 'Level 1 In Progress';

  return {
    hasStarted,
    sessionsCount: ordered.length,
    completedCount: ordered.filter((s) => s.status === 'Completed').length,
    activeOrLatestActivity: latest?.activityTitle || null,
    activeOrLatestStatus: latest
      ? `${latest.status} · Level ${latest.level || 1} (${latest.successfulReps}/${latest.targetReps})`
      : null,
    avgAccuracyPct,
    latestAccuracyPct,
    highestLevelReached,
    levelProgress: { 1: l1, 2: l2, 3: l3 },
    overallProgressPct: Math.min(100, progress),
    stageLabel,
  };
}

export interface ActivityCardProgress {
  hasSession: boolean;
  completed: number;
  target: number;
  pct: number;
  label: string;
  countText: string;
}

const ACTIVITY_PROGRESS_UNIT: Record<string, string> = {
  magic_flower: 'grown',
  collect_stars: 'stars',
  fruit_collector: 'picked',
  seed_plantation: 'planted',
  water_garden: 'watered',
  musical_fingers: 'notes',
  turn_garden_tap: 'cycles',
  unlock_garden_door: 'unlocked',
  rake_garden_path: 'raked',
  windmill_garden: 'circles',
  catch_fireflies: 'caught',
  dragon_egg_rescue: 'rescued',
};

/**
 * Computes the slim card progress bar state from the selected patient's latest saved session
 * for a specific game — reading from the exact same patient-linked records used by
 * Therapist History and CSV export.
 */
export function getLatestSessionProgressForActivity(
  sessions: SessionRecord[],
  patientId: string | undefined,
  activityId: string
): ActivityCardProgress {
  if (!patientId) {
    return {
      hasSession: false,
      completed: 0,
      target: 0,
      pct: 0,
      label: 'Not started',
      countText: '',
    };
  }

  const matching = sortSessionsNewestFirst(
    sessions.filter((s) => s.patientId === patientId && s.activity === activityId)
  );

  if (matching.length === 0) {
    return {
      hasSession: false,
      completed: 0,
      target: 0,
      pct: 0,
      label: 'Not started',
      countText: '',
    };
  }

  const latest = matching[0];
  const target = Math.max(1, Math.round(latest.targetReps || 1));
  const completed = Math.max(0, Math.min(target, Math.round(latest.successfulReps || 0)));
  const pct = Math.min(100, Math.max(0, Math.round((completed / target) * 100)));
  const unit = ACTIVITY_PROGRESS_UNIT[activityId] || 'done';
  const countText = `${completed} of ${target} ${unit}`;

  return {
    hasSession: true,
    completed,
    target,
    pct,
    label: `Last session · ${countText}`,
    countText,
  };
}



