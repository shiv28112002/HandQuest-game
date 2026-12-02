import { useCallback, useEffect, useRef, useState } from 'react';
import { GardenHome } from './components/GardenHome';
import { ChooseActivity } from './components/ChooseActivity';
import { GetReadySetup } from './components/GetReadySetup';
import { GardenPlayStage } from './components/GardenPlayStage';
import { SettingsView } from './components/SettingsView';
import { TherapistDashboard } from './components/TherapistDashboard';
import { useHandQuestSensors } from './hooks/useHandQuestSensors';
import {
  AdaptiveDifficultyState,
  AppScreen,
  FatigueLog,
  GameLevel,
  GardenProgress,
  HandSide,
  MiniGameId,
  PatientProfile,
  SessionRecord,
} from './types/handquest';
import {
  clearAllStoredPatientRecords,
  findMatchingPatientByName,
  generateNextPatientId,
  loadActivePatientId,
  loadFatigueLogs,
  loadPatients,
  loadSessions,
  saveActivePatientId,
  saveFatigueLogs,
  savePatients,
  SaveResult,
  upsertSession,
} from './utils/sessionStorage';

const INITIAL_PATIENTS: PatientProfile[] = [];

const INITIAL_SESSIONS: SessionRecord[] = [];

const INITIAL_FATIGUE_LOGS: FatigueLog[] = [];

const EMPTY_GARDEN_PROGRESS: GardenProgress = {
  points: 0,
  stars: 0,
  flowersBloomed: 0,
  starsCollected: 0,
  fruitsHarvested: 0,
  seedsPlanted: 0,
  plantsWatered: 0,
  notesPlayed: 0,
  tapsCycled: 0,
  doorsUnlocked: 0,
  pathsRaked: 0,
  fountainFilled: 0,
  firefliesCaught: 0,
  eggsRescued: 0,
  unlockedBadges: [],
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [selectedActivity, setSelectedActivity] = useState<MiniGameId>('magic_flower');
  const [selectedLevel, setSelectedLevel] = useState<GameLevel>(1);
  const [playInstanceKey, setPlayInstanceKey] = useState<number>(1);

  const [patients, setPatients] = useState<PatientProfile[]>(() => loadPatients(INITIAL_PATIENTS));
  const patientsRef = useRef<PatientProfile[]>(patients);
  const [activePatientId, setActivePatientId] = useState<string>(() =>
    loadActivePatientId('')
  );
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadSessions(INITIAL_SESSIONS));
  const sessionsRef = useRef<SessionRecord[]>(sessions);
  const [fatigueLogs, setFatigueLogs] = useState<FatigueLog[]>(() =>
    loadFatigueLogs(INITIAL_FATIGUE_LOGS)
  );

  const [garden, setGarden] = useState<GardenProgress>(EMPTY_GARDEN_PROGRESS);

  const [adaptive, setAdaptive] = useState<AdaptiveDifficultyState>({
    level: 1,
    targetSizeMultiplier: 1.0,
    holdDurationMs: 250,
    requiredExtensionOffset: 0,
    lastRuleTriggered: 'Standard therapist baseline thresholds active.',
    history: [],
  });

  const sensors = useHandQuestSensors();
  const activePatient = patients.find((p) => p.patientId === activePatientId) || patients[0];

  // Automatically stop physical camera hardware whenever leaving Setup, Settings, or Gameplay
  useEffect(() => {
    if (screen !== 'play' && screen !== 'setup' && screen !== 'settings') {
      sensors.stopCamera();
    }
  }, [screen, sensors.stopCamera]);

  const handleSelectPatient = useCallback(
    (id: string) => {
      setActivePatientId(id);
      saveActivePatientId(id);
      const nextPt = patientsRef.current.find((p) => p.patientId === id);
      if (nextPt?.affectedHand) {
        sensors.setCalibration((prev) => ({
          ...prev,
          affectedHand: nextPt.affectedHand!,
        }));
      }
    },
    [sensors]
  );

  const handleAddPatient = useCallback(
    (newPatient: PatientProfile): SaveResult => {
      const nextPatients = [...patientsRef.current, newPatient];
      const res = savePatients(nextPatients);
      if (!res.ok) return res;
      patientsRef.current = nextPatients;
      setPatients(nextPatients);
      setActivePatientId(newPatient.patientId);
      saveActivePatientId(newPatient.patientId);
      if (newPatient.affectedHand) {
        sensors.setCalibration((prev) => ({ ...prev, affectedHand: newPatient.affectedHand! }));
      }
      return { ok: true };
    },
    [sensors]
  );

  const handleConfirmPlayerForActivity = useCallback(
    (
      nameOrId: string,
      hand: HandSide
    ): { ok: boolean; patient?: PatientProfile; error?: string } => {
      const cleanName = nameOrId.trim();
      if (!cleanName) {
        return { ok: false, error: 'Please enter a patient name.' };
      }

      const existing = findMatchingPatientByName(patientsRef.current, cleanName);
      if (existing) {
        const updated: PatientProfile = {
          ...existing,
          affectedHand: hand,
        };
        const nextPatients = patientsRef.current.map((p) =>
          p.patientId === existing.patientId ? updated : p
        );
        const res = savePatients(nextPatients);
        if (!res.ok) {
          return { ok: false, error: res.error || 'Could not update player profile.' };
        }
        patientsRef.current = nextPatients;
        setPatients(nextPatients);
        setActivePatientId(updated.patientId);
        saveActivePatientId(updated.patientId);
        sensors.setCalibration((prev) => ({ ...prev, affectedHand: hand }));
        return { ok: true, patient: updated };
      }

      const generatedId = generateNextPatientId(patientsRef.current, sessionsRef.current);
      const newPatient: PatientProfile = {
        patientId: generatedId,
        patientName: cleanName,
        cohortLabel: 'Outpatient Rehab',
        affectedHand: hand,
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
        notes: '',
      };

      const addRes = handleAddPatient(newPatient);
      if (!addRes.ok) {
        return { ok: false, error: addRes.error || 'Could not create player profile.' };
      }
      return { ok: true, patient: newPatient };
    },
    [handleAddPatient, sensors]
  );

  const handleSaveAffectedHand = useCallback(
    (hand: HandSide) => {
      sensors.setCalibration((prev) => ({ ...prev, affectedHand: hand }));
      if (!activePatient) return;
      const nextPatients = patientsRef.current.map((p) =>
        p.patientId === activePatient.patientId ? { ...p, affectedHand: hand } : p
      );
      savePatients(nextPatients);
      patientsRef.current = nextPatients;
      setPatients(nextPatients);
    },
    [activePatient, sensors]
  );

  const handleUpdatePrescription = useCallback(
    (patientId: string, patch: Partial<PatientProfile['prescription']>) => {
      const nextPatients = patientsRef.current.map((p) =>
        p.patientId === patientId
          ? { ...p, prescription: { ...p.prescription, ...patch } }
          : p
      );
      savePatients(nextPatients);
      patientsRef.current = nextPatients;
      setPatients(nextPatients);
    },
    []
  );

  const handleSaveSession = useCallback((record: SessionRecord): SaveResult => {
    const res = upsertSession(record, sessionsRef.current);
    if (res.ok) {
      sessionsRef.current = res.sessions;
      setSessions(res.sessions);
    }
    return { ok: res.ok, error: res.error };
  }, []);

  const handleLogFatigue = useCallback((log: FatigueLog) => {
    setFatigueLogs((prev) => {
      const next = [log, ...prev];
      saveFatigueLogs(next);
      return next;
    });
  }, []);

  const handleClearAllPatientRecords = useCallback(() => {
    clearAllStoredPatientRecords();
    patientsRef.current = [];
    sessionsRef.current = [];
    setPatients([]);
    setActivePatientId('');
    setSessions([]);
    setFatigueLogs([]);
    setGarden(EMPTY_GARDEN_PROGRESS);
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F1E8] text-[#232725]">
      {/* Persistent root tracking video keeps live stream frames flowing smoothly across Setup -> Calibration -> Gameplay */}
      <video
        ref={sensors.attachTrackingVideo}
        muted
        playsInline
        autoPlay
        aria-hidden="true"
        className="fixed bottom-0 right-0 w-8 h-8 opacity-[0.01] pointer-events-none -z-10"
      />

      {screen === 'home' && (
        <GardenHome
          onPlay={() => setScreen('activities')}
          onOpenSettings={() => setScreen('settings')}
          onOpenTherapist={() => setScreen('therapist')}
        />
      )}

      {screen === 'activities' && (
        <ChooseActivity
          selectedLevel={selectedLevel}
          onSelectLevel={setSelectedLevel}
          baseMaxReps={activePatient?.prescription.maxRepsPerActivity || 5}
          sessions={sessions}
          patients={patients}
          activePatientId={activePatient?.patientId || ''}
          onSelectPatient={handleSelectPatient}
          onSelectActivity={(id, lvl) => {
            setSelectedActivity(id);
            setSelectedLevel(lvl);
            setScreen('setup');
          }}
          onBackHome={() => setScreen('home')}
          onOpenSettings={() => setScreen('settings')}
          onOpenTherapist={() => setScreen('therapist')}
        />
      )}

      {screen === 'setup' && (
        <GetReadySetup
          activityId={selectedActivity}
          selectedLevel={selectedLevel}
          patient={activePatient || null}
          patients={patients}
          onConfirmPlayer={handleConfirmPlayerForActivity}
          attachVideoElement={sensors.attachVideoElement}
          cameraStatus={sensors.cameraStatus}
          cameraError={sensors.cameraError}
          cameraPermission={sensors.cameraPermission}
          trackingEngineStatus={sensors.trackingEngineStatus}
          videoDevices={sensors.videoDevices}
          selectedCameraId={sensors.selectedCameraId}
          onStartCamera={sensors.startCamera}
          handFeatures={sensors.handFeatures}
          imu={sensors.imu}
          calibration={sensors.calibration}
          onCalibrateOpenHand={sensors.calibrateOpenHand}
          onCalibrateClosedHand={sensors.calibrateClosedHand}
          onCalibrateWristSpot={sensors.calibrateWristSpot}
          onCalibrateImu={sensors.calibrateImuZero}
          onBack={() => {
            sensors.stopCamera();
            setScreen('activities');
          }}
          onReadyToPlay={() => {
            setPlayInstanceKey((k) => k + 1);
            setScreen('play');
          }}
        />
      )}

      {screen === 'play' && activePatient && (
        <GardenPlayStage
          key={`${selectedActivity}-${selectedLevel}-${activePatient.patientId}-${playInstanceKey}`}
          activityId={selectedActivity}
          selectedLevel={selectedLevel}
          onSelectNextLevel={(nextLvl) => {
            setSelectedLevel(nextLvl);
            sensors.stopCamera();
            setScreen('activities');
          }}
          attachVideoElement={sensors.attachVideoElement}
          cameraStatus={sensors.cameraStatus}
          cameraError={sensors.cameraError}
          cameraPermission={sensors.cameraPermission}
          trackingEngineStatus={sensors.trackingEngineStatus}
          onStartCamera={sensors.startCamera}
          onStopCamera={sensors.stopCamera}
          calibration={sensors.calibration}
          landmarksRef={sensors.landmarksRef}
          handFeaturesRef={sensors.handFeaturesRef}
          imuRef={sensors.imuRef}
          fsrRef={sensors.fsrRef}
          patient={activePatient}
          garden={garden}
          setGarden={setGarden}
          adaptive={adaptive}
          setAdaptive={setAdaptive}
          onSaveSession={handleSaveSession}
          onLogFatigue={handleLogFatigue}
          onBackToGarden={() => {
            sensors.stopCamera();
            setScreen('home');
          }}
          onChooseAnother={() => {
            sensors.stopCamera();
            setScreen('activities');
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsView
          onBack={() => {
            sensors.stopCamera();
            setScreen('home');
          }}
          activePatient={activePatient || null}
          selectedHand={activePatient?.affectedHand || sensors.calibration.affectedHand}
          onSaveAffectedHand={handleSaveAffectedHand}
          attachVideoElement={sensors.attachVideoElement}
          videoDevices={sensors.videoDevices}
          selectedCameraId={sensors.selectedCameraId}
          cameraStatus={sensors.cameraStatus}
          cameraError={sensors.cameraError}
          cameraPermission={sensors.cameraPermission}
          onStartCamera={sensors.startCamera}
          onStopCamera={sensors.stopCamera}
          handFeatures={sensors.handFeatures}
          imu={sensors.imu}
        />
      )}

      {screen === 'therapist' && (
        <TherapistDashboard
          patients={patients}
          activePatientId={activePatient?.patientId || ''}
          onSelectPatient={handleSelectPatient}
          onAddPatient={handleAddPatient}
          onUpdatePrescription={handleUpdatePrescription}
          onClearAllRecords={handleClearAllPatientRecords}
          sessions={sessions}
          fatigueLogs={fatigueLogs}
          adaptive={adaptive}
          onBack={() => setScreen('home')}
        />
      )}
    </div>
  );
}
