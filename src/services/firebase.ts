import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  getDocFromServer,
  query,
  orderBy,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  StudentSubmission,
  LiveExamSession,
  EXAM_STORAGE_KEY,
} from '../data/examData';

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore (handling custom databaseId if configured)
export const db =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

// Collection names
const SUBMISSIONS_COLLECTION = 'exam_submissions';
const LIVE_SESSIONS_COLLECTION = 'live_exam_sessions';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: null,
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection on boot
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('[Firestore] Connected to Cloud Database successfully.');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('[Firestore] Client appears offline, checking configuration.');
      return false;
    }
    return true;
  }
}

// Initial connection test
testFirestoreConnection();

/**
 * Save a new student submission to Firestore Cloud Database
 * and maintain local fallback storage.
 */
export async function saveSubmissionToCloud(
  submission: StudentSubmission
): Promise<void> {
  // Always update local storage first as resilient cache
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    const localList: StudentSubmission[] = raw ? JSON.parse(raw) : [];
    const updatedLocal = [
      submission,
      ...localList.filter((s) => s.id !== submission.id),
    ];
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedLocal));
  } catch (err) {
    console.warn('LocalStorage save failed', err);
  }

  // Save to Firestore
  const path = `${SUBMISSIONS_COLLECTION}/${submission.id}`;
  try {
    const docRef = doc(db, SUBMISSIONS_COLLECTION, submission.id);
    const payload = {
      ...submission,
      createdAt: Date.now(),
    };
    await setDoc(docRef, payload);
    console.log('[Firestore] Submission saved to cloud:', submission.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Real-time listener for all submissions across any devices.
 */
export function subscribeToSubmissions(
  onUpdate: (submissions: StudentSubmission[]) => void,
  onError?: (error: Error) => void
): () => void {
  try {
    const colRef = collection(db, SUBMISSIONS_COLLECTION);
    const q = query(colRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const cloudList: StudentSubmission[] = [];
        snapshot.forEach((d) => {
          cloudList.push(d.data() as StudentSubmission);
        });

        try {
          const raw = localStorage.getItem(EXAM_STORAGE_KEY);
          if (raw) {
            const localList: StudentSubmission[] = JSON.parse(raw);
            localList.forEach((localSub) => {
              if (!cloudList.some((c) => c.id === localSub.id)) {
                cloudList.push(localSub);
              }
            });
          }
          localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(cloudList));
        } catch {
          // Ignore
        }

        onUpdate(cloudList);
      },
      (error) => {
        console.error('[Firestore] Real-time subscription error:', error);
        onError?.(error);

        try {
          const raw = localStorage.getItem(EXAM_STORAGE_KEY);
          if (raw) {
            onUpdate(JSON.parse(raw));
          }
        } catch {
          // Ignore
        }
      }
    );

    return unsubscribe;
  } catch (err) {
    console.error('[Firestore] Failed to establish subscription:', err);
    return () => {};
  }
}

/**
 * Update an existing submission (e.g. Teacher grading, scores, feedback)
 */
export async function updateSubmissionInCloud(
  submissionId: string,
  updates: Partial<StudentSubmission>
): Promise<void> {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (raw) {
      const list: StudentSubmission[] = JSON.parse(raw);
      const updatedList = list.map((s) =>
        s.id === submissionId ? { ...s, ...updates } : s
      );
      localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch {
    // Ignore
  }

  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
    await updateDoc(docRef, updates as any);
    console.log('[Firestore] Submission updated:', submissionId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Delete a submission from Cloud Database
 */
export async function deleteSubmissionFromCloud(
  submissionId: string
): Promise<void> {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (raw) {
      const list: StudentSubmission[] = JSON.parse(raw);
      const updatedList = list.filter((s) => s.id !== submissionId);
      localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch {
    // Ignore
  }

  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
    await deleteDoc(docRef);
    console.log('[Firestore] Submission deleted from cloud:', submissionId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * One-off fetch all submissions from Firestore
 */
export async function fetchAllSubmissions(): Promise<StudentSubmission[]> {
  try {
    const colRef = collection(db, SUBMISSIONS_COLLECTION);
    const q = query(colRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const list: StudentSubmission[] = [];
    snapshot.forEach((d) => list.push(d.data() as StudentSubmission));
    return list;
  } catch (err) {
    console.warn('[Firestore] getDocs failed, fallback to local', err);
    try {
      const raw = localStorage.getItem(EXAM_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

// =========================================================================
// LIVE EXAM MONITORING (GIÁM SÁT MÀN HÌNH BÀI LÀM TRỰC TIẾP - MIỄN PHÍ)
// =========================================================================

/**
 * Create or update a student's live exam monitoring session in Firestore.
 * Enforces field boundaries to stay compliant with Firestore rules and free-tier quotas.
 */
export async function startOrUpdateLiveSession(
  session: LiveExamSession
): Promise<void> {
  const path = `${LIVE_SESSIONS_COLLECTION}/${session.id}`;
  try {
    const docRef = doc(db, LIVE_SESSIONS_COLLECTION, session.id);
    const sanitizedPayload: LiveExamSession = {
      id: session.id.slice(0, 100),
      grade: session.grade,
      studentName: session.studentName.trim().slice(0, 120) || 'Học sinh',
      nickname: (session.nickname || 'cute student').trim().slice(0, 80),
      studentClass: session.studentClass.trim().slice(0, 40) || `${session.grade}A1`,
      startedAt: session.startedAt.slice(0, 60),
      startedAtMs: session.startedAtMs,
      lastActiveAtMs: session.lastActiveAtMs,
      elapsedSeconds: Math.max(0, Math.floor(session.elapsedSeconds)),
      currentQuestionId: Math.max(1, Math.floor(session.currentQuestionId)),
      answeredCount: Math.max(0, Math.floor(session.answeredCount)),
      totalMC: Math.max(1, Math.min(100, Math.floor(session.totalMC))),
      multipleChoiceAnswers: session.multipleChoiceAnswers || {},
      ...(session.essayAnswers ? { essayAnswers: session.essayAnswers } : {}),
      tabSwitchCount: Math.max(0, Math.floor(session.tabSwitchCount)),
      isTabFocused: Boolean(session.isTabFocused),
      violationLogs: (session.violationLogs || []).slice(-20),
      status: session.status,
    };
    await setDoc(docRef, sanitizedPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Real-time listener for all live exam sessions (used only inside Teacher Desk).
 */
export function subscribeToLiveSessions(
  onUpdate: (sessions: LiveExamSession[]) => void,
  onError?: (error: Error) => void
): () => void {
  try {
    const colRef = collection(db, LIVE_SESSIONS_COLLECTION);
    const q = query(colRef, orderBy('lastActiveAtMs', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: LiveExamSession[] = [];
        snapshot.forEach((d) => {
          list.push(d.data() as LiveExamSession);
        });
        onUpdate(list);
      },
      (error) => {
        console.error('[Firestore] Live sessions subscription error:', error);
        onError?.(error);
      }
    );

    return unsubscribe;
  } catch (err) {
    console.error('[Firestore] Failed to subscribe to live sessions:', err);
    return () => {};
  }
}

/**
 * Delete a single live exam session.
 */
export async function deleteLiveSession(sessionId: string): Promise<void> {
  const path = `${LIVE_SESSIONS_COLLECTION}/${sessionId}`;
  try {
    await deleteDoc(doc(db, LIVE_SESSIONS_COLLECTION, sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Batch delete multiple live sessions (e.g., clearing finished/stale sessions).
 */
export async function clearLiveSessions(sessionIds: string[]): Promise<void> {
  if (sessionIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    sessionIds.slice(0, 400).forEach((id) => {
      batch.delete(doc(db, LIVE_SESSIONS_COLLECTION, id));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, LIVE_SESSIONS_COLLECTION);
  }
}

