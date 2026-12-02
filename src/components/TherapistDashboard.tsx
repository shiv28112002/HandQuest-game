import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { ALL_ACTIVITIES } from '../data/activities';
import {
  AdaptiveDifficultyState,
  FatigueLog,
  HandSide,
  PatientProfile,
  SessionRecord,
} from '../types/handquest';
import {
  buildAllPatientsBackendCsv,
  buildClinicalReportCsv,
  buildSessionsCsv,
  computePatientProgressSummary,
  findMatchingPatientByName,
  formatPatientLabel,
  generateNextPatientId,
  sortSessionsNewestFirst,
} from '../utils/sessionStorage';
import { ActivityIcon } from './ActivityIcon';

interface TherapistDashboardProps {
  patients: PatientProfile[];
  activePatientId: string;
  onSelectPatient: (id: string) => void;
  onAddPatient: (patient: PatientProfile) => { ok: boolean; error?: string };
  onUpdatePrescription: (patientId: string, patch: Partial<PatientProfile['prescription']>) => void;
  onClearAllRecords?: () => void;
  sessions: SessionRecord[];
  fatigueLogs: FatigueLog[];
  adaptive: AdaptiveDifficultyState;
  onBack?: () => void;
}

type ReportTab = 'reports' | 'history' | 'safety';

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  if (safe < 60) return `${safe}s`;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}m ${s}s`;
}

function formatDateTime(isoOrDate: string): string {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function avgNumeric(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

export const TherapistDashboard: React.FC<TherapistDashboardProps> = ({
  patients,
  activePatientId,
  onSelectPatient,
  onAddPatient,
  onUpdatePrescription,
  onClearAllRecords,
  sessions,
  fatigueLogs,
  adaptive,
  onBack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ReportTab>('reports');
  const [selectedSession, setSelectedSession] = useState<SessionRecord | null>(null);
  const [showLimitsModal, setShowLimitsModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientHand, setNewPatientHand] = useState<HandSide | ''>('');
  const [newPatientNotes, setNewPatientNotes] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  const patientsById = useMemo(() => {
    const map: Record<string, PatientProfile> = {};
    patients.forEach((p) => {
      map[p.patientId] = p;
    });
    return map;
  }, [patients]);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) => Boolean(p.patientName && p.patientName.toLowerCase().includes(q))
    );
  }, [patients, searchQuery]);

  const patient =
    patients.find((p) => p.patientId === activePatientId) || filteredPatients[0] || patients[0];

  const allPatientSessions = useMemo(
    () =>
      sortSessionsNewestFirst(
        sessions.filter((s) => patient && s.patientId === patient.patientId)
      ),
    [sessions, patient]
  );

  const visibleSessions = allPatientSessions;

  const progressSummary = useMemo(
    () => computePatientProgressSummary(visibleSessions),
    [visibleSessions]
  );

  const clinicalStats = useMemo(() => {
    const count = visibleSessions.length;
    const completed = visibleSessions.filter((s) => s.status === 'Completed').length;
    const earlyStop = visibleSessions.filter((s) => s.status === 'Stopped early').length;
    const totalReps = visibleSessions.reduce((sum, s) => sum + s.successfulReps, 0);
    const totalTargetReps = visibleSessions.reduce((sum, s) => sum + s.targetReps, 0);
    const totalDurationSec = visibleSessions.reduce((sum, s) => sum + s.durationSec, 0);

    const avgCompletion = avgNumeric(visibleSessions.map((s) => s.completionPct));
    const avgExtension = avgNumeric(visibleSessions.map((s) => s.avgExtensionEstimate));
    const avgOpposition = avgNumeric(visibleSessions.map((s) => s.avgOppositionAccuracy));
    const avgPinch = avgNumeric(visibleSessions.map((s) => s.avgPinchDistance));
    const avgPeakFsr = avgNumeric(visibleSessions.map((s) => s.peakFsrRelativePct));
    const avgWristRom = avgNumeric(visibleSessions.map((s) => s.peakWristRomDeg));
    const avgWristSmooth = avgNumeric(visibleSessions.map((s) => s.avgWristSmoothness));
    const avgCurl = avgNumeric(visibleSessions.map((s) => s.avgFingerCurlPct));
    const avgCamConf = avgNumeric(
      visibleSessions.map((s) =>
        s.avgTrackingConfidence !== null ? s.avgTrackingConfidence * 100 : null
      )
    );
    const avgFatigue = avgNumeric(visibleSessions.map((s) => s.fatigueScore));
    const discomfortCount = visibleSessions.filter((s) => s.discomfortReported === true).length;

    return {
      count,
      completed,
      earlyStop,
      totalReps,
      totalTargetReps,
      totalDurationSec,
      avgCompletion: avgCompletion !== null ? Math.round(avgCompletion) : null,
      avgExtension: avgExtension !== null ? Math.round(avgExtension) : null,
      avgOpposition: avgOpposition !== null ? Math.round(avgOpposition) : null,
      avgPinch: avgPinch !== null ? Number(avgPinch.toFixed(2)) : null,
      avgPeakFsr: avgPeakFsr !== null ? Math.round(avgPeakFsr) : null,
      avgWristRom: avgWristRom !== null ? Math.round(avgWristRom) : null,
      avgWristSmooth: avgWristSmooth !== null ? Math.round(avgWristSmooth) : null,
      avgCurl: avgCurl !== null ? Math.round(avgCurl) : null,
      avgCamConf: avgCamConf !== null ? Math.round(avgCamConf) : null,
      avgFatigue: avgFatigue !== null ? Number(avgFatigue.toFixed(1)) : null,
      discomfortCount,
    };
  }, [visibleSessions]);

  const activityBreakdown = useMemo(() => {
    return ALL_ACTIVITIES.map((act) => {
      const list = visibleSessions.filter((s) => s.activity === act.id);
      const completed = list.filter((s) => s.status === 'Completed').length;
      const totalReps = list.reduce((sum, s) => sum + s.successfulReps, 0);
      const avgComp = avgNumeric(list.map((s) => s.completionPct));
      const avgDur = avgNumeric(list.map((s) => s.durationSec));

      let motorLabel = 'No sessions yet';
      if (list.length > 0) {
        if (act.id === 'magic_flower' || act.id === 'catch_fireflies') {
          const v = avgNumeric(list.map((s) => s.avgExtensionEstimate));
          motorLabel = v !== null ? `Extension ${Math.round(v)}%` : '—';
        } else if (act.id === 'collect_stars') {
          const v = avgNumeric(list.map((s) => s.avgOppositionAccuracy));
          motorLabel = v !== null ? `Opposition ${Math.round(v)}%` : '—';
        } else if (act.id === 'fruit_collector') {
          const v = avgNumeric(list.map((s) => s.peakFsrRelativePct));
          motorLabel = v !== null ? `Peak Squeeze ${Math.round(v)}%` : '—';
        } else if (act.id === 'seed_plantation') {
          const v = avgNumeric(list.map((s) => s.avgPinchDistance));
          motorLabel = v !== null ? `Pinch Dist ${v.toFixed(2)}` : '—';
        } else if (act.id === 'water_garden' || act.id === 'dragon_egg_rescue' || act.id === 'turn_garden_tap') {
          const rom = avgNumeric(list.map((s) => s.peakWristRomDeg));
          const sm = avgNumeric(list.map((s) => s.avgWristSmoothness));
          motorLabel =
            rom !== null || sm !== null
              ? `${rom !== null ? `${Math.round(rom)}° ROM` : ''}${
                  rom !== null && sm !== null ? ' · ' : ''
                }${sm !== null ? `Smooth ${Math.round(sm)}/100` : ''}`
              : '—';
        } else if (act.id === 'unlock_garden_door') {
          const pinch = avgNumeric(list.map((s) => s.avgPinchDistance));
          const rom = avgNumeric(list.map((s) => s.peakWristRomDeg));
          motorLabel =
            pinch !== null || rom !== null
              ? `${pinch !== null ? `Pinch ${pinch.toFixed(2)}` : ''}${
                  pinch !== null && rom !== null ? ' · ' : ''
                }${rom !== null ? `${Math.round(rom)}° ROM` : ''}`
              : '—';
        } else if (act.id === 'musical_fingers' || act.id === 'rake_garden_path') {
          const v = avgNumeric(list.map((s) => s.avgFingerCurlPct));
          motorLabel = v !== null ? `Finger Curl ${Math.round(v)}%` : '—';
        } else if (act.id === 'windmill_garden') {
          const acc = avgNumeric(list.map((s) => s.accuracyPct ?? s.completionPct));
          motorLabel = acc !== null ? `Arc Control ${Math.round(acc)}%` : '—';
        }
      }

      return {
        activity: act,
        sessionsCount: list.length,
        completedCount: completed,
        totalReps,
        avgCompletion: avgComp !== null ? Math.round(avgComp) : null,
        avgDuration: avgDur !== null ? Math.round(avgDur) : null,
        motorLabel,
      };
    });
  }, [visibleSessions]);

  const trendSessions = useMemo(
    () => [...visibleSessions].reverse().slice(-14),
    [visibleSessions]
  );

  const getPatientFileSlug = (p: PatientProfile): string =>
    (p.patientName || 'patient')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'patient';

  const handleDownloadCsv = () => {
    if (!patient || visibleSessions.length === 0) return;
    const csv = buildSessionsCsv(visibleSessions, patientsById);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `handquest-${getPatientFileSlug(patient)}-sessions.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadClinicalReportCsv = () => {
    if (!patient) return;
    const csv = buildClinicalReportCsv(patient, visibleSessions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `handquest-${getPatientFileSlug(patient)}-clinical-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllPatientsData = () => {
    if (patients.length === 0 && sessions.length === 0) return;
    const csv = buildAllPatientsBackendCsv(patients, sessions, fatigueLogs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `handquest-all-patients-data-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreatePatient = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newPatientName.trim();
    if (!cleanedName) {
      setAddError('Enter the patient name.');
      return;
    }

    const existing = findMatchingPatientByName(patients, cleanedName);
    if (existing) {
      onSelectPatient(existing.patientId);
      setAddError(null);
      setNewPatientName('');
      setNewPatientHand('');
      setNewPatientNotes('');
      setSearchQuery('');
      setShowAddModal(false);
      return;
    }

    const assignedId = generateNextPatientId(patients, sessions);
    const created: PatientProfile = {
      patientId: assignedId,
      patientName: cleanedName,
      cohortLabel: 'Outpatient Rehab',
      affectedHand: newPatientHand || undefined,
      baselineExtensionPct: 45,
      baselineOppositionSuccessPct: 35,
      baselineCompletionPct: 40,
      prescription: {
        maxRepsPerActivity: 5,
        restIntervalSeconds: 30,
        targetExtensionPct: 68,
        targetSqueezePct: 48,
        targetWristRomDeg: 24,
        audioEnabled: true,
      },
      notes: newPatientNotes.trim() || 'Initial therapist profile created.',
    };
    const res = onAddPatient(created);
    if (!res.ok) {
      setAddError(res.error || 'Could not save patient.');
      return;
    }
    setAddError(null);
    setNewPatientName('');
    setNewPatientHand('');
    setNewPatientNotes('');
    setSearchQuery('');
    setShowAddModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-8 h-[60px] sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-slate-800 hover:bg-slate-100 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Back to Garden</span>
              <span className="sm:hidden">Back</span>
            </button>
          ) : (
            <div />
          )}

          <h1 className="text-base sm:text-xl font-bold text-slate-900 font-display truncate min-w-0">
            <span className="hidden sm:inline">Therapist &amp; Clinical Reports</span>
            <span className="sm:hidden">Therapist</span>
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={!patient}
              onClick={handleDownloadClinicalReportCsv}
              className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-900 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Clinical Report</span>
              <span className="sm:hidden">Report</span>
            </button>

            <button
              type="button"
              disabled={patients.length === 0 && sessions.length === 0}
              onClick={handleDownloadAllPatientsData}
              className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">All Patients Data</span>
              <span className="sm:hidden">All Data</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        {/* Top Workflow: Search by patient name + Add Patient */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by patient name"
                aria-label="Search by patient name"
                className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-teal-700"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setNewPatientName('');
                setShowAddModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Patient
            </button>

            {onClearAllRecords &&
              (patients.length > 0 || sessions.length > 0 || fatigueLogs.length > 0) && (
                confirmClearAll ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllRecords();
                        setSelectedSession(null);
                        setSearchQuery('');
                        setConfirmClearAll(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="inline-flex items-center justify-center min-h-[46px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Clear Records
                  </button>
                )
              )}
          </div>

          {searchQuery.trim().length > 0 && (
            filteredPatients.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                <span>No patient found matching “{searchQuery.trim()}”.</span>
                <button
                  type="button"
                  onClick={() => {
                    setNewPatientName(searchQuery.trim());
                    setAddError(null);
                    setShowAddModal(true);
                  }}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 font-semibold text-xs cursor-pointer"
                >
                  Add “{searchQuery.trim() || 'Patient'}”
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2" role="listbox" aria-label="Matching patients">
                {filteredPatients.map((p) => {
                  const isSelected = patient?.patientId === p.patientId;
                  return (
                    <button
                      key={p.patientId}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectPatient(p.patientId);
                        setSelectedSession(null);
                        setSearchQuery('');
                      }}
                      className={`min-h-[42px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-teal-500'
                      }`}
                    >
                      <span>{formatPatientLabel(p)}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </section>

        {/* Empty State When No Patient Records Exist */}
        {!patient && (
          <section className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-3">
            <h2 className="text-lg font-bold text-slate-900">No patient records yet</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Add a patient here or enter a player name before starting a garden activity to begin recording rehabilitation progress.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setAddError(null);
                  setNewPatientName('');
                  setShowAddModal(true);
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add First Patient
              </button>
            </div>
          </section>
        )}

        {/* Selected Patient Summary + Session Mode Filter + Report Tabs */}
        {patient && (
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-slate-900">
                  {formatPatientLabel(patient)}
                </h2>
                <div className="text-sm text-slate-600">
                  {patient.cohortLabel} · Affected hand:{' '}
                  <span className="font-semibold text-slate-900 capitalize">
                    {patient.affectedHand || 'Not set'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowLimitsModal(true)}
                  className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Sliders className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  Exercise Limits
                </button>
              </div>
            </div>

            {/* Patient Progress Status Bar: Start Playing -> Accuracy -> Levels 1-3 */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Patient Progress Status
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tracks live progression from initial play through movement accuracy and Levels 1–3.
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-xs font-semibold text-teal-700">
                    {progressSummary.stageLabel}
                  </span>
                  <span className="text-slate-300 mx-1.5" aria-hidden="true">·</span>
                  <span className="text-sm font-bold text-slate-900">
                    {progressSummary.overallProgressPct}%
                  </span>
                </div>
              </div>

              <div
                className="relative h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80"
                role="progressbar"
                aria-valuenow={progressSummary.overallProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall patient rehabilitation progress"
              >
                <div
                  className="h-full bg-gradient-to-r from-teal-600 via-emerald-600 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressSummary.overallProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs tabular-nums">
                <div
                  className={`p-3 rounded-xl border ${
                    progressSummary.hasStarted
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-slate-600">Started Playing</div>
                  <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                    {progressSummary.hasStarted
                      ? `${progressSummary.sessionsCount} ${
                          progressSummary.sessionsCount === 1 ? 'session' : 'sessions'
                        }`
                      : 'Waiting'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {progressSummary.activeOrLatestActivity || 'No activity yet'}
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    progressSummary.avgAccuracyPct !== null && progressSummary.avgAccuracyPct >= 75
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : progressSummary.avgAccuracyPct !== null
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-slate-600">Accuracy</div>
                  <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                    {progressSummary.avgAccuracyPct !== null
                      ? `${progressSummary.avgAccuracyPct}% avg`
                      : '—'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {progressSummary.latestAccuracyPct !== null
                      ? `Latest: ${progressSummary.latestAccuracyPct}%`
                      : 'Recorded during play'}
                  </div>
                </div>

                {([1, 2, 3] as const).map((lvl) => {
                  const lp = progressSummary.levelProgress[lvl];
                  const lvlName = lvl === 1 ? 'Sprout' : lvl === 2 ? 'Sunlit' : 'Master';
                  return (
                    <div
                      key={lvl}
                      className={`p-3 rounded-xl border ${
                        lp.mastered
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : lp.reached
                          ? 'bg-teal-50/60 border-teal-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="font-semibold text-slate-600">
                        Level {lvl} · {lvlName}
                      </div>
                      <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                        {lp.reached
                          ? `${lp.sessionsCompleted}/${lp.sessionsPlayed} done`
                          : 'Not played'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {lp.avgAccuracyPct !== null
                          ? `Accuracy ${lp.avgAccuracyPct}%`
                          : lp.reached
                          ? 'In progress'
                          : 'Locked / Ready'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100 tabular-nums">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs font-medium text-slate-500">Sessions Played</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                  {clinicalStats.count}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {clinicalStats.completed} completed · {clinicalStats.earlyStop} stopped early
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs font-medium text-slate-500">Avg Completion</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                  {clinicalStats.avgCompletion !== null ? `${clinicalStats.avgCompletion}%` : '—'}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Baseline {patient.baselineCompletionPct}% · {clinicalStats.completed} completed
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs font-medium text-slate-500">Practice Volume</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                  {clinicalStats.totalReps} reps
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {formatDuration(clinicalStats.totalDurationSec)} total active time
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70">
                <div className="text-xs font-medium text-slate-500">Safety &amp; Fatigue</div>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                  {clinicalStats.avgFatigue !== null ? `${clinicalStats.avgFatigue} / 5` : '—'}
                </div>
                <div
                  className={`text-xs mt-0.5 ${
                    clinicalStats.discomfortCount > 0 ? 'text-rose-700 font-semibold' : 'text-slate-600'
                  }`}
                >
                  {clinicalStats.discomfortCount} discomfort flags
                </div>
              </div>
            </div>

            {/* Report Section Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              {(
                [
                  { id: 'reports', label: 'Clinical & Activity Reports', icon: TrendingUp },
                  { id: 'history', label: `Session History (${visibleSessions.length})`, icon: Activity },
                  { id: 'safety', label: 'Safety & Adaptive Rules', icon: ShieldCheck },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 1: GDD CLINICAL & ACTIVITY REPORTS */}
        {patient && activeTab === 'reports' && (
          <div className="space-y-6">
            {/* Baseline vs Current Progress & Sensor Quality */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Baseline vs. Current Clinical Progress
                    </h3>
                    <p className="text-xs text-slate-500">
                      Compares intake baseline against recorded session averages and prescription targets.
                    </p>
                  </div>
                </div>

                <div className="space-y-4 text-sm tabular-nums">
                  {[
                    {
                      label: 'Finger Extension (Grow a Flower)',
                      baseline: patient.baselineExtensionPct,
                      current: clinicalStats.avgExtension,
                      target: patient.prescription.targetExtensionPct,
                      unit: '%',
                    },
                    {
                      label: 'Thumb Opposition Accuracy (Collect Stars)',
                      baseline: patient.baselineOppositionSuccessPct,
                      current: clinicalStats.avgOpposition,
                      target: 85,
                      unit: '%',
                    },
                    {
                      label: 'Session Completion Rate',
                      baseline: patient.baselineCompletionPct,
                      current: clinicalStats.avgCompletion,
                      target: 90,
                      unit: '%',
                    },
                  ].map((item) => {
                    const delta = item.current !== null ? item.current - item.baseline : null;
                    const barPct = item.current !== null ? Math.min(100, Math.max(0, item.current)) : 0;
                    return (
                      <div key={item.label} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <div className="flex items-center gap-3 font-mono text-xs">
                            <span className="text-slate-500">
                              Base {item.baseline}
                              {item.unit}
                            </span>
                            <span className="font-bold text-slate-900">
                              Now {item.current !== null ? `${item.current}${item.unit}` : '—'}
                            </span>
                            {delta !== null && (
                              <span
                                className={`font-bold ${
                                  delta >= 0 ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {delta >= 0 ? `+${delta}` : delta}
                                {item.unit}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-700 rounded-full transition-all"
                            style={{ width: `${barPct}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-700"
                            style={{ left: `${Math.min(98, item.baseline)}%` }}
                            title={`Baseline ${item.baseline}${item.unit}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Additional Sensor Outcomes Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs tabular-nums">
                  <div>
                    <div className="text-slate-500">Peak FSR Squeeze</div>
                    <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                      {clinicalStats.avgPeakFsr !== null ? `${clinicalStats.avgPeakFsr}%` : '—'}
                    </div>
                    <div className="text-slate-500">Target {patient.prescription.targetSqueezePct}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Peak Wrist ROM</div>
                    <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                      {clinicalStats.avgWristRom !== null ? `${clinicalStats.avgWristRom}°` : '—'}
                    </div>
                    <div className="text-slate-500">Target ±{patient.prescription.targetWristRomDeg}°</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Wrist Smoothness</div>
                    <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                      {clinicalStats.avgWristSmooth !== null ? `${clinicalStats.avgWristSmooth}/100` : '—'}
                    </div>
                  <div className="text-slate-500">Camera Wrist</div>
                </div>
                <div>
                  <div className="text-slate-500">Avg Pinch Distance</div>
                  <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                    {clinicalStats.avgPinch !== null ? clinicalStats.avgPinch : '—'}
                  </div>
                  <div className="text-slate-500">Normalized</div>
                </div>
              </div>
            </div>

              {/* Session Adherence & Sensor Quality Chart */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Session Completion Trend &amp; Sensor Quality
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chronological completion rate (green = completed, amber = stopped early).
                  </p>
                </div>

                {trendSessions.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    Complete or record a session to view longitudinal completion trends.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="h-36 flex items-end gap-2 px-2 pt-4 pb-2 bg-slate-50 border border-slate-200 rounded-xl">
                      {trendSessions.map((s) => {
                        const hPct = Math.max(12, Math.min(100, s.completionPct));
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedSession(s)}
                            title={`${s.activityTitle} (${s.date}): ${s.completionPct}% — ${s.status}`}
                            className="flex-1 h-full flex flex-col justify-end items-center gap-1 group cursor-pointer"
                          >
                            <span className="text-[10px] font-mono text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                              {s.completionPct}%
                            </span>
                            <div
                              className={`w-full max-w-[26px] rounded-t-md transition-all ${
                                s.status === 'Completed'
                                  ? 'bg-emerald-600 group-hover:bg-emerald-700'
                                  : 'bg-amber-500 group-hover:bg-amber-600'
                              }`}
                              style={{ height: `${hPct}%` }}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                      <span>{trendSessions[0]?.date}</span>
                      <span>Latest: {trendSessions[trendSessions.length - 1]?.date}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">MediaPipe Confidence</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {clinicalStats.avgCamConf !== null ? `${clinicalStats.avgCamConf}%` : '—'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500">Wrist Smoothness</div>
                    <div className="font-mono font-bold text-base text-slate-900 mt-0.5">
                      {clinicalStats.avgWristSmooth !== null ? `${clinicalStats.avgWristSmooth}/100` : '—'}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Activity-by-Activity Performance Report */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Activity-by-Activity Rehabilitation Report
                </h3>
                <p className="text-xs text-slate-500">
                  Motor outcome metrics and repetition adherence grouped across all HandQuest exercises.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Activity</th>
                      <th className="py-2.5 px-3">Target Movement</th>
                      <th className="py-2.5 px-3 text-right">Sessions</th>
                      <th className="py-2.5 px-3 text-right">Total Reps</th>
                      <th className="py-2.5 px-3 text-right">Completion</th>
                      <th className="py-2.5 px-3 text-right">Avg Time</th>
                      <th className="py-2.5 pl-3 text-right">Motor Metric</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activityBreakdown.map((row) => (
                      <tr key={row.activity.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <ActivityIcon activityId={row.activity.id} className="w-4 h-4 shrink-0" />
                            <span className="font-semibold text-slate-900">{row.activity.title}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">{row.activity.instruction}</td>
                        <td className="py-3 px-3 text-right font-mono">
                          {row.sessionsCount}
                          {row.sessionsCount > 0 && (
                            <span className="text-xs text-slate-500"> ({row.completedCount} done)</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">{row.totalReps}</td>
                        <td className="py-3 px-3 text-right font-mono">
                          {row.avgCompletion !== null ? `${row.avgCompletion}%` : '—'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono">
                          {row.avgDuration !== null ? formatDuration(row.avgDuration) : '—'}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono text-xs font-semibold text-teal-800">
                          {row.motorLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: SESSION HISTORY + CSV EXPORT */}
        {patient && activeTab === 'history' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-slate-900">Session History</h2>
                <p className="text-sm text-slate-600 tabular-nums">
                  {visibleSessions.length === 0
                    ? 'No saved sessions for this patient yet.'
                    : `${visibleSessions.length} ${
                        visibleSessions.length === 1 ? 'session' : 'sessions'
                      } automatically recorded`}
                </p>
              </div>

              <button
                type="button"
                disabled={visibleSessions.length === 0}
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download Sessions
              </button>
            </div>

            {visibleSessions.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No saved sessions for this patient yet. Sessions are saved automatically whenever an activity is played.
              </div>
            ) : (
              <>
                {/* Desktop / Tablet Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 px-4">Activity</th>
                        <th className="py-3 px-3">Level</th>
                        <th className="py-3 px-4">Repetitions</th>
                        <th className="py-3 px-3">Accuracy</th>
                        <th className="py-3 px-4">Duration</th>
                        <th className="py-3 pl-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleSessions.map((s) => (
                        <tr
                          key={s.id}
                          onClick={() => setSelectedSession(s)}
                          className="hover:bg-slate-50 cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 pr-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                            {formatDateTime(s.startedAt || s.date)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <ActivityIcon activityId={s.activity} className="w-4 h-4 shrink-0" />
                              <span className="font-semibold text-slate-900">{s.activityTitle}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-mono text-xs font-semibold text-teal-700">
                            Level {s.level || 1}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-800">
                            {s.successfulReps} / {s.targetReps}
                          </td>
                          <td className="py-3.5 px-3 font-mono tabular-nums text-slate-800">
                            {typeof s.accuracyPct === 'number'
                              ? `${s.accuracyPct}%`
                              : s.avgOppositionAccuracy !== null
                              ? `${s.avgOppositionAccuracy}%`
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-800">
                            {formatDuration(s.durationSec)}
                          </td>
                          <td className="py-3.5 pl-4 text-right">
                            <span
                              className={`text-xs font-semibold ${
                                s.status === 'Completed' ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {s.status}
                            </span>
                            <ChevronRight
                              className="w-4 h-4 text-slate-400 inline-block ml-2 align-text-bottom"
                              aria-hidden="true"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Phone Readable Cards */}
                <div className="md:hidden space-y-3">
                  {visibleSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSession(s)}
                      className="w-full text-left p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 space-y-2 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <ActivityIcon activityId={s.activity} className="w-4 h-4 shrink-0" />
                            <span className="font-bold text-slate-900">
                              {s.activityTitle} · L{s.level || 1}
                            </span>
                          </div>
                          <div className="text-xs font-mono text-slate-500 tabular-nums pl-6">
                            {formatDateTime(s.startedAt || s.date)}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            s.status === 'Completed' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-700 pt-1 border-t border-slate-200/80 tabular-nums">
                        <span>
                          Reps:{' '}
                          <strong className="font-mono">
                            {s.successfulReps}/{s.targetReps}
                          </strong>
                        </span>
                        <span>
                          Accuracy:{' '}
                          <strong className="font-mono">
                            {typeof s.accuracyPct === 'number' ? `${s.accuracyPct}%` : '—'}
                          </strong>
                        </span>
                        <span>
                          Time: <strong className="font-mono">{formatDuration(s.durationSec)}</strong>
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB 3: SAFETY, FATIGUE & ADAPTIVE DIFFICULTY */}
        {patient && activeTab === 'safety' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Adaptive Difficulty Engine (GDD Section 7)
                </h3>
                <p className="text-xs text-slate-500">
                  Automatically adjusts target precision and hold thresholds within therapist limits.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="text-xs text-slate-500">Difficulty Level</dt>
                  <dd className="font-mono font-bold text-lg text-slate-900 mt-0.5">
                    Level {adaptive.level} / 3
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="text-xs text-slate-500">Target Size Scale</dt>
                  <dd className="font-mono font-bold text-lg text-slate-900 mt-0.5">
                    {adaptive.targetSizeMultiplier.toFixed(2)}×
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="text-xs text-slate-500">Hold Duration</dt>
                  <dd className="font-mono font-bold text-lg text-slate-900 mt-0.5">
                    {adaptive.holdDurationMs} ms
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="text-xs text-slate-500">Extension Offset</dt>
                  <dd className="font-mono font-bold text-lg text-slate-900 mt-0.5">
                    +{Math.round(adaptive.requiredExtensionOffset * 100)}%
                  </dd>
                </div>
              </dl>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                <strong className="text-slate-900">Active Rule:</strong> {adaptive.lastRuleTriggered}
              </div>

              {adaptive.history.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-500">Recent Adjustments</div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {adaptive.history.map((h, i) => (
                      <div key={i} className="p-3 text-xs space-y-0.5">
                        <div className="flex justify-between font-mono text-slate-500">
                          <span>{h.observation}</span>
                          <span>{h.time}</span>
                        </div>
                        <div className="text-slate-800 font-medium">{h.response}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-500 mb-1">Clinical Notes</div>
                <p className="text-sm text-slate-700">{patient.notes}</p>
              </div>
            </section>

            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Safety, Fatigue &amp; Discomfort Log (GDD Section 10)
                </h3>
                <p className="text-xs text-slate-500">
                  Tracks self-reported tiredness (1–5), rest breaks, and pain/discomfort alerts.
                </p>
              </div>

              {fatigueLogs.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  No fatigue or rest break events logged yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-96 overflow-y-auto">
                  {fatigueLogs.map((log) => (
                    <div key={log.id} className="p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          Fatigue {log.fatigueScore} / 5
                        </span>
                        <span className="font-mono text-slate-500">{log.timestamp}</span>
                      </div>
                      <div className="text-slate-700">{log.note}</div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="text-slate-500 capitalize">
                          Action: {log.actionTaken.replace(/_/g, ' ')}
                        </span>
                        {log.discomfortReported && (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            Discomfort Reported
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Session Details Modal (Opened Only When Requested) */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <ActivityIcon activityId={selectedSession.activity} className="w-6 h-6 shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{selectedSession.activityTitle}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatPatientLabel({
                      patientId: selectedSession.patientId,
                      patientName:
                        selectedSession.patientName || patientsById[selectedSession.patientId]?.patientName,
                    })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                aria-label="Close session details"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm tabular-nums">
              <div>
                <dt className="text-xs text-slate-500">Date &amp; Time</dt>
                <dd className="font-medium text-slate-900">
                  {formatDateTime(selectedSession.startedAt || selectedSession.date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Status</dt>
                <dd className="font-semibold text-slate-900">{selectedSession.status}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Level</dt>
                <dd className="font-mono font-semibold text-teal-700">
                  Level {selectedSession.level || 1}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Accuracy</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {typeof selectedSession.accuracyPct === 'number'
                    ? `${selectedSession.accuracyPct}%`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Tracking Source</dt>
                <dd className="font-medium text-slate-900">Camera &amp; Wrist</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Affected Hand</dt>
                <dd className="font-medium text-slate-900 capitalize">{selectedSession.affectedHand}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Repetitions</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {selectedSession.successfulReps} / {selectedSession.targetReps} (
                  {selectedSession.completionPct}%)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Duration</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {formatDuration(selectedSession.durationSec)}
                </dd>
              </div>

              {selectedSession.avgTrackingConfidence !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Camera Tracking Quality</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {Math.round(selectedSession.avgTrackingConfidence * 100)}%
                  </dd>
                </div>
              )}
              {selectedSession.avgExtensionEstimate !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Finger Opening Estimate</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.avgExtensionEstimate}%
                  </dd>
                </div>
              )}
              {selectedSession.avgPinchDistance !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Average Pinch Distance</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.avgPinchDistance}
                  </dd>
                </div>
              )}
              {selectedSession.avgOppositionAccuracy !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Thumb Opposition Accuracy</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.avgOppositionAccuracy}%
                  </dd>
                </div>
              )}
              {selectedSession.avgFingerCurlPct !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Finger Curl Estimate</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.avgFingerCurlPct}%
                  </dd>
                </div>
              )}
              {selectedSession.peakFsrRelativePct !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Peak Relative Squeeze</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.peakFsrRelativePct}%
                  </dd>
                </div>
              )}
              {selectedSession.avgWristSmoothness !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Wrist Smoothness</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.avgWristSmoothness}/100
                  </dd>
                </div>
              )}
              {selectedSession.peakWristRomDeg !== null && (
                <div>
                  <dt className="text-xs text-slate-500">Peak Wrist Angle</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {selectedSession.peakWristRomDeg}°
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-500">Reported Fatigue</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {selectedSession.fatigueScore !== null ? `${selectedSession.fatigueScore} / 5` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Discomfort Reported</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedSession.discomfortReported === null
                    ? '—'
                    : selectedSession.discomfortReported
                    ? 'Yes'
                    : 'No'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {/* Exercise Limits Modal (Opened Only When Requested) */}
      {showLimitsModal && patient && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Exercise Limits</h2>
                <p className="text-xs text-slate-500">{formatPatientLabel(patient)}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowLimitsModal(false)}
                aria-label="Close exercise limits"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="rx-reps" className="font-medium text-slate-700">
                    Target Repetitions per Activity
                  </label>
                  <span className="font-mono font-semibold text-slate-900">
                    {patient.prescription.maxRepsPerActivity}
                  </span>
                </div>
                <input
                  id="rx-reps"
                  type="range"
                  min={2}
                  max={20}
                  step={1}
                  value={patient.prescription.maxRepsPerActivity}
                  onChange={(e) =>
                    onUpdatePrescription(patient.patientId, {
                      maxRepsPerActivity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-teal-700"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="rx-rest" className="font-medium text-slate-700">
                    Rest Break Duration
                  </label>
                  <span className="font-mono font-semibold text-slate-900">
                    {patient.prescription.restIntervalSeconds}s
                  </span>
                </div>
                <input
                  id="rx-rest"
                  type="range"
                  min={15}
                  max={90}
                  step={5}
                  value={patient.prescription.restIntervalSeconds}
                  onChange={(e) =>
                    onUpdatePrescription(patient.patientId, {
                      restIntervalSeconds: Number(e.target.value),
                    })
                  }
                  className="w-full accent-teal-700"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="rx-wrist" className="font-medium text-slate-700">
                    Target Wrist Tilt Angle
                  </label>
                  <span className="font-mono font-semibold text-slate-900">
                    ±{patient.prescription.targetWristRomDeg}°
                  </span>
                </div>
                <input
                  id="rx-wrist"
                  type="range"
                  min={10}
                  max={45}
                  step={1}
                  value={patient.prescription.targetWristRomDeg}
                  onChange={(e) =>
                    onUpdatePrescription(patient.patientId, {
                      targetWristRomDeg: Number(e.target.value),
                    })
                  }
                  className="w-full accent-teal-700"
                />
              </div>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <span className="font-medium text-slate-700">Activity Sound Effects</span>
                <input
                  type="checkbox"
                  checked={patient.prescription.audioEnabled}
                  onChange={(e) =>
                    onUpdatePrescription(patient.patientId, {
                      audioEnabled: e.target.checked,
                    })
                  }
                  className="w-5 h-5 accent-teal-700"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowLimitsModal(false)}
              className="w-full min-h-[46px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePatient}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Add Patient</h2>
                <p className="text-xs text-slate-500">
                  Enter the patient&apos;s name and optional therapy details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close add patient dialog"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">

              <div>
                <label htmlFor="new-patient-name" className="block font-semibold text-slate-800 mb-1">
                  Patient Name
                </label>
                <input
                  id="new-patient-name"
                  type="text"
                  autoFocus
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 focus:outline-2 focus:outline-teal-700"
                />
              </div>

              <div>
                <label htmlFor="new-patient-hand" className="block font-semibold text-slate-800 mb-1">
                  Affected Hand
                </label>
                <select
                  id="new-patient-hand"
                  value={newPatientHand}
                  onChange={(e) => setNewPatientHand(e.target.value as HandSide | '')}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white"
                >
                  <option value="">Ask before activity</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-patient-notes" className="block font-semibold text-slate-800 mb-1">
                  Notes (optional)
                </label>
                <input
                  id="new-patient-notes"
                  type="text"
                  value={newPatientNotes}
                  onChange={(e) => setNewPatientNotes(e.target.value)}
                  placeholder="Optional clinical note"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900"
                />
              </div>

              {addError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                  {addError}
                </p>
              )}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[46px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
              >
                Save Patient
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[46px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
