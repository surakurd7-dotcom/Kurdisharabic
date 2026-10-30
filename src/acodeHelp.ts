// تەواوی کۆدی فایلی src/firebase.ts ئامادەکراو بە زانیارییەکانی فایەربەیسی بەکارهێنەر
export const FULL_FIREBASE_TS_CODE = `import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import {
  getFirestore,
  doc,
  collection,
  setDoc,
  deleteDoc,
  getDocs,
  getDocFromServer,
  writeBatch
} from 'firebase/firestore';
import { WordItem } from './types';

// =========================================================================
// ⚙️ شوێنی تایبەت بە کۆدی Firebase Config (ڕێکخستنەکانی فایەربەیس)
// =========================================================================
export const customFirebaseConfig = {
  apiKey: "AIzaSyDZzoh-lfm1vSx8b-66weW0o6uyPF-i-qA",
  authDomain: "kurdisharabic-342ef.firebaseapp.com",
  projectId: "kurdisharabic-342ef",
  storageBucket: "kurdisharabic-342ef.firebasestorage.app",
  messagingSenderId: "673909289968",
  appId: "1:673909289968:web:443e8a004ceaac599ce335",
  firestoreDatabaseId: "(default)"
};
// =========================================================================

// Initialize Firebase App instance safely
const app = getApps().length > 0 ? getApp() : initializeApp(customFirebaseConfig);

// Initialize Cloud Firestore with database ID
export const db = (customFirebaseConfig.firestoreDatabaseId && customFirebaseConfig.firestoreDatabaseId !== '(default)')
  ? getFirestore(app, customFirebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Firebase Auth & Google Auth Provider
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Error handling types conforming to FirestoreErrorInfo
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
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connectivity on initial boot
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration or internet connection.");
      return false;
    }
    return true;
  }
}

// Helper: Sign In with Google Popup
export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  if (result.user) {
    try {
      const userRef = doc(db, 'users', result.user.uid);
      await setDoc(userRef, {
        uid: result.user.uid,
        email: result.user.email || '',
        displayName: result.user.displayName || '',
        createdAt: new Date().toISOString()
      }, { merge: true });
    } catch (fsErr) {
      console.warn('Could not update user profile doc in Firestore:', fsErr);
    }
  }
  return result.user;
}

// Helper: Sign Out
export async function logOut(): Promise<void> {
  await signOut(auth);
}

// Firestore Vocabulary Sync Services
export async function getUserWords(userId: string): Promise<WordItem[]> {
  const path = \`users/\${userId}/words\`;
  try {
    const wordsCol = collection(db, 'users', userId, 'words');
    const snapshot = await getDocs(wordsCol);
    const words: WordItem[] = [];
    snapshot.forEach(docSnap => {
      const data = docSnap.data();
      words.push({
        id: Number(data.id),
        arabic: data.arabic || '',
        kurdish: data.kurdish || '',
        book: data.book || 'عام',
        type: data.type || 'فصيحة',
        notes: data.notes || '',
        isFavorite: Boolean(data.isFavorite),
        dateAdded: data.dateAdded || '',
        dateTime: data.dateTime || ''
      });
    });
    return words.sort((a, b) => b.id - a.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveWordToFirestore(userId: string, word: WordItem): Promise<void> {
  const docId = \`word_\${word.id}\`;
  const path = \`users/\${userId}/words/\${docId}\`;
  try {
    const wordRef = doc(db, 'users', userId, 'words', docId);
    await setDoc(wordRef, {
      id: Number(word.id),
      arabic: word.arabic,
      kurdish: word.kurdish,
      book: word.book,
      type: word.type,
      notes: word.notes || '',
      isFavorite: Boolean(word.isFavorite),
      dateAdded: word.dateAdded || '',
      dateTime: word.dateTime || '',
      userId: userId
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWordFromFirestore(userId: string, wordId: number): Promise<void> {
  const docId = \`word_\${wordId}\`;
  const path = \`users/\${userId}/words/\${docId}\`;
  try {
    const wordRef = doc(db, 'users', userId, 'words', docId);
    await deleteDoc(wordRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllWordsFromFirestore(userId: string, currentWords: WordItem[]): Promise<void> {
  const path = \`users/\${userId}/words\`;
  try {
    const batch = writeBatch(db);
    currentWords.forEach(w => {
      const wordRef = doc(db, 'users', userId, 'words', \`word_\${w.id}\`);
      batch.delete(wordRef);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getUserBooks(userId: string): Promise<string[] | null> {
  const path = \`users/\${userId}/settings/books_config\`;
  try {
    const settingsCol = collection(db, 'users', userId, 'settings');
    const snapshot = await getDocs(settingsCol);
    let books: string[] | null = null;
    snapshot.forEach(docSnap => {
      if (docSnap.id === 'books_config') {
        const data = docSnap.data();
        if (Array.isArray(data.books)) {
          books = data.books;
        }
      }
    });
    return books;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveUserBooksToFirestore(userId: string, books: string[]): Promise<void> {
  const path = \`users/\${userId}/settings/books_config\`;
  try {
    const booksRef = doc(db, 'users', userId, 'settings', 'books_config');
    await setDoc(booksRef, {
      userId: userId,
      books: books,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export { onAuthStateChanged };
export type { User };
`;

export const FIREBASE_CONFIG_SNIPPET = `export const customFirebaseConfig = {
  apiKey: "AIzaSyDZzoh-lfm1vSx8b-66weW0o6uyPF-i-qA",
  authDomain: "kurdisharabic-342ef.firebaseapp.com",
  projectId: "kurdisharabic-342ef",
  storageBucket: "kurdisharabic-342ef.firebasestorage.app",
  messagingSenderId: "673909289968",
  appId: "1:673909289968:web:443e8a004ceaac599ce335",
  firestoreDatabaseId: "(default)"
};`;
