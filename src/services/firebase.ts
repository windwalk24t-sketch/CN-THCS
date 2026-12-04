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
  limit,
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
const PENDING_SUBMISSIONS_KEY = 'cong_nghe_thcs_pending_submission_ids_v1';
let hasRetriedPendingSubmissions = false;

function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    });
    return cleaned as T;
  }
  return value;
}

function getSubmissionSortTime(sub: StudentSubmission & { createdAt?: number }): number {
  if (typeof sub.createdAt === 'number' && !Number.isNaN(sub.createdAt)) {
    return sub.createdAt;
  }
  const match = /^sub_(\d+)_/.exec(sub.id || '');
  if (match) {
    const ts = Number(match[1]);
    if (!Number.isNaN(ts)) return ts;
  }
  return 0;
}

function getPendingSubmissionIds(): Set<string> {
  try {
    const raw = localStorage.getItem(PENDING_SUBMISSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // Ignore
  }
  return new Set();
}

function setPendingSubmissionIds(ids: Set<string>): void {
  try {
    localStorage.setItem(PENDING_SUBMISSIONS_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore
  }
}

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

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    msg.includes('Quota exceeded') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('resource-exhausted')
  );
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
  const payload = sanitizeForFirestore({
    ...submission,
    createdAt: Date.now(),
  });

  // Always update local storage first as resilient cache & mark as pending sync
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    const localList: StudentSubmission[] = raw ? JSON.parse(raw) : [];
    const updatedLocal = [
      payload,
      ...localList.filter((s) => s.id !== submission.id),
    ];
    localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedLocal));
    const pending = getPendingSubmissionIds();
    pending.add(submission.id);
    setPendingSubmissionIds(pending);
  } catch (err) {
    console.warn('LocalStorage save failed', err);
  }

  // Save to Firestore
  const path = `${SUBMISSIONS_COLLECTION}/${submission.id}`;
  try {
    const docRef = doc(db, SUBMISSIONS_COLLECTION, submission.id);
    await setDoc(docRef, payload);
    const pending = getPendingSubmissionIds();
    pending.delete(submission.id);
    setPendingSubmissionIds(pending);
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

    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const cloudList: (StudentSubmission & { createdAt?: number })[] = [];
        snapshot.forEach((d) => {
          const data = d.data() as StudentSubmission & { createdAt?: number };
          cloudList.push({
            ...data,
            id: data.id || d.id,
          });
        });

        try {
          const pendingIds = getPendingSubmissionIds();
          const raw = localStorage.getItem(EXAM_STORAGE_KEY);
          if (raw && pendingIds.size > 0) {
            const shouldRetryNow = !hasRetriedPendingSubmissions;
            hasRetriedPendingSubmissions = true;
            const localList: (StudentSubmission & { createdAt?: number })[] = JSON.parse(raw);
            localList.forEach((localSub) => {
              if (
                pendingIds.has(localSub.id) &&
                !cloudList.some((c) => c.id === localSub.id)
              ) {
                cloudList.push(localSub);
                if (shouldRetryNow) {
                  // Retry syncing pending local submission once per session
                  const docRef = doc(db, SUBMISSIONS_COLLECTION, localSub.id);
                  setDoc(
                    docRef,
                    sanitizeForFirestore({
                      ...localSub,
                      createdAt: localSub.createdAt || Date.now(),
                    })
                  )
                    .then(() => {
                      const nextPending = getPendingSubmissionIds();
                      nextPending.delete(localSub.id);
                      setPendingSubmissionIds(nextPending);
                    })
                    .catch(() => {
                      // Avoid retry storm on quota/network error
                    });
                }
              }
            });
          }

          cloudList.sort((a, b) => getSubmissionSortTime(b) - getSubmissionSortTime(a));
          localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(cloudList));
        } catch {
          cloudList.sort((a, b) => getSubmissionSortTime(b) - getSubmissionSortTime(a));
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
  const cleanUpdates = sanitizeForFirestore(updates);
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (raw) {
      const list: StudentSubmission[] = JSON.parse(raw);
      const updatedList = list.map((s) =>
        s.id === submissionId ? { ...s, ...cleanUpdates } : s
      );
      localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(updatedList));
    }
  } catch {
    // Ignore
  }

  const path = `${SUBMISSIONS_COLLECTION}/${submissionId}`;
  try {
    const docRef = doc(db, SUBMISSIONS_COLLECTION, submissionId);
    await updateDoc(docRef, cleanUpdates as any);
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
    const pending = getPendingSubmissionIds();
    pending.delete(submissionId);
    setPendingSubmissionIds(pending);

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
    const snapshot = await getDocs(colRef);
    const list: (StudentSubmission & { createdAt?: number })[] = [];
    snapshot.forEach((d) => {
      const data = d.data() as StudentSubmission & { createdAt?: number };
      list.push({
        ...data,
        id: data.id || d.id,
      });
    });

    try {
      const pendingIds = getPendingSubmissionIds();
      const raw = localStorage.getItem(EXAM_STORAGE_KEY);
      if (raw && pendingIds.size > 0) {
        const localList: (StudentSubmission & { createdAt?: number })[] = JSON.parse(raw);
        localList.forEach((localSub) => {
          if (pendingIds.has(localSub.id) && !list.some((c) => c.id === localSub.id)) {
            list.push(localSub);
          }
        });
      }
      list.sort((a, b) => getSubmissionSortTime(b) - getSubmissionSortTime(a));
      localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(list));
    } catch {
      list.sort((a, b) => getSubmissionSortTime(b) - getSubmissionSortTime(a));
    }

    return list;
  } catch (err) {
    console.warn('[Firestore] getDocs failed, fallback to local', err);
    if (isQuotaExceededError(err)) {
      throw err;
    }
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
    const q = query(colRef, orderBy('lastActiveAtMs', 'desc'), limit(100));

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

