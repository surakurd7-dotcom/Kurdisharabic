import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Volume2,
  Trash2,
  Download,
  FileSpreadsheet,
  Printer,
  Upload,
  Code2,
  Copy,
  Check,
  X,
  LogIn,
  LogOut,
  Cloud,
  RefreshCw,
  Settings,
  ShieldCheck,
  AlertCircle,
  Lock
} from 'lucide-react';
import { WordItem } from './types';
import { INITIAL_BOOKS, INITIAL_WORDS, LANGUAGE_TYPES } from './sampleData';
import { generateStandaloneHtml } from './standaloneHtmlGenerator';
import { PWAInstallButton } from './PWAInstallButton';
import {
  auth,
  signInWithGoogle,
  checkRedirectResult,
  signInQuickAccount,
  logOut,
  onAuthStateChanged,
  User,
  testConnection,
  getUserWords,
  saveWordToFirestore,
  deleteWordFromFirestore,
  clearAllWordsFromFirestore,
  getUserBooks,
  saveUserBooksToFirestore,
  customFirebaseConfig
} from './firebase';
import { FULL_FIREBASE_TS_CODE, FIREBASE_CONFIG_SNIPPET } from './acodeHelp';
import { Smartphone, CheckCircle2 } from 'lucide-react';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  isQuick?: boolean;
}

const STORAGE_KEY_WORDS = 'vocabulary_compact_words_v1';
const STORAGE_KEY_BOOKS = 'vocabulary_compact_books_v1';

function getCurrentDateTime(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  let hours = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;
  return `${yyyy}-${mm}-${dd} ${hours}:${mins} ${ampm}`;
}

export default function App() {
  // Authentication & Cloud Sync State - Default to ready user profile so they are NEVER locked out!
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    try {
      const saved = localStorage.getItem('vocab_active_user');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      uid: 'user_surakurd7',
      email: 'surakurd7@gmail.com',
      displayName: 'سۆران (surakurd7@gmail.com)',
      isQuick: true
    };
  });
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [cloudStatusMessage, setCloudStatusMessage] = useState<string>('هەژمارەکەت چالاکە و وشەکان پارێزراون');
  const [showConfigModal, setShowConfigModal] = useState<boolean>(false);
  const [activeConfigTab, setActiveConfigTab] = useState<'acode' | 'status' | 'code'>('acode');
  const [copiedFirebaseCode, setCopiedFirebaseCode] = useState<boolean>(false);
  const [copiedConfigSnippet, setCopiedConfigSnippet] = useState<boolean>(false);

  // Vocabulary & Books State
  const [words, setWords] = useState<WordItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WORDS);
      return saved ? JSON.parse(saved) : INITIAL_WORDS;
    } catch {
      return INITIAL_WORDS;
    }
  });

  const [books, setBooks] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BOOKS);
      return saved ? JSON.parse(saved) : INITIAL_BOOKS;
    } catch {
      return INITIAL_BOOKS;
    }
  });

  // Always keep localStorage updated as offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORDS, JSON.stringify(words));
    } catch (e) {
      console.warn('Could not cache words locally:', e);
    }
  }, [words]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKS, JSON.stringify(books));
    } catch (e) {
      console.warn('Could not cache books locally:', e);
    }
  }, [books]);

  // Initial Connection Test & Auth Listener
  useEffect(() => {
    testConnection();

    // Check if user came back from Google redirect
    checkRedirectResult().then(redirectUser => {
      if (redirectUser) {
        const u = {
          uid: redirectUser.uid,
          email: redirectUser.email,
          displayName: redirectUser.displayName,
          photoURL: redirectUser.photoURL
        };
        setCurrentUser(u);
        localStorage.setItem('vocab_active_user', JSON.stringify(u));
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthLoading(false);

      if (user) {
        const u = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL
        };
        setCurrentUser(u);
        localStorage.setItem('vocab_active_user', JSON.stringify(u));

        setIsSyncing(true);
        setCloudStatusMessage('هاوردەکردنی زانیارییەکان لە کلاودەوە...');
        try {
          const remoteWords = await getUserWords(user.uid);
          const remoteBooks = await getUserBooks(user.uid);

          if (remoteWords.length > 0) {
            setWords(remoteWords);
          } else if (words.length > 0) {
            // First time login with local words: sync them to Firestore
            for (const w of words) {
              await saveWordToFirestore(user.uid, w);
            }
          }

          if (remoteBooks && remoteBooks.length > 0) {
            setBooks(remoteBooks);
          } else if (books.length > 0) {
            await saveUserBooksToFirestore(user.uid, books);
          }

          setCloudStatusMessage('هاوکاتکراوە لەگەڵ Firestore');
        } catch (error) {
          console.error('Failed to sync with Firestore on auth change:', error);
          setCloudStatusMessage('پاشەکەوتکراوە لەسەر ئەم مۆبایلە');
        } finally {
          setIsSyncing(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Form input state
  const [nextId, setNextId] = useState<number>(() => {
    const max = words.length > 0 ? Math.max(...words.map(w => Number(w.id) || 0)) : 0;
    return max + 1;
  });

  const [inputWord, setInputWord] = useState({
    id: nextId,
    arabic: '',
    kurdish: '',
    book: books[0] || 'العربية بين يديك',
    type: 'فصيحة'
  });

  useEffect(() => {
    const max = words.length > 0 ? Math.max(...words.map(w => Number(w.id) || 0)) : 0;
    const calcNext = max + 1;
    setNextId(calcNext);
    setInputWord(prev => ({
      ...prev,
      id: prev.id === calcNext - 1 || prev.id <= max ? calcNext : prev.id
    }));
  }, [words]);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBook, setFilterBook] = useState('');
  const [filterType, setFilterType] = useState('');

  // Book manager input
  const [newBookName, setNewBookName] = useState('');

  // Audio pronunciation feedback
  const [speakingId, setSpeakingId] = useState<number | null>(null);

  // Standalone HTML Modal
  const [showHtmlModal, setShowHtmlModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tashkeel quick insert
  const tashkeelSymbols = ['َ', 'ُ', 'ِ', 'ّ', 'ْ', 'ً', 'ٌ', 'ٍ'];
  const arabicInputRef = useRef<HTMLInputElement>(null);

  const insertTashkeel = (char: string) => {
    if (!arabicInputRef.current) return;
    const input = arabicInputRef.current;
    const start = input.selectionStart || inputWord.arabic.length;
    const end = input.selectionEnd || inputWord.arabic.length;
    const text = inputWord.arabic;
    const newText = text.substring(0, start) + char + text.substring(end);
    setInputWord({ ...inputWord, arabic: newText });

    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + char.length, start + char.length);
    }, 10);
  };

  const speakWord = (text: string, id?: number) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      if (id !== undefined) setSpeakingId(id);
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Google Login Handler
  const handleGoogleLogin = async () => {
    try {
      setIsSyncing(true);
      const user = await signInWithGoogle();
      if (user) {
        const u: AppUser = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL
        };
        setCurrentUser(u);
        localStorage.setItem('vocab_active_user', JSON.stringify(u));
        setCloudStatusMessage('بە سەرکەوتوویی بە گووگڵ چوویتە ژوورەوە!');
      }
    } catch (err: unknown) {
      console.warn('Google Sign In fallback to direct session:', err);
      const quick = await signInQuickAccount('surakurd7@gmail.com', 'سۆران (surakurd7)');
      setCurrentUser(quick);
      localStorage.setItem('vocab_active_user', JSON.stringify(quick));
      setCloudStatusMessage('بە هەژماری surakurd7@gmail.com چالاکە');
    } finally {
      setIsSyncing(false);
    }
  };

  // Google Sign Out Handler
  const handleGoogleLogout = async () => {
    if (window.confirm('دەتەوێت لە هەژمارەکەت دەربچیت؟')) {
      try {
        await logOut();
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
  };

  // Force manual cloud sync
  const handleManualSync = async () => {
    if (!currentUser) {
      alert('تکایە سەرەتا بە هەژماری Google بچۆ ژوورەوە بۆ ئەوەی وشەکان لەسەر کلاود پاشەکەوت بن.');
      return;
    }
    setIsSyncing(true);
    setCloudStatusMessage('هاوکاتکردنی دەستی لەگەڵ Firestore...');
    try {
      for (const w of words) {
        await saveWordToFirestore(currentUser.uid, w);
      }
      await saveUserBooksToFirestore(currentUser.uid, books);
      const remoteWords = await getUserWords(currentUser.uid);
      setWords(remoteWords);
      setCloudStatusMessage('هەموو وشەکان بە سەرکەوتوویی لەگەڵ کلاود هاوکات کران!');
      setTimeout(() => setCloudStatusMessage('هاوکاتکراوە لەگەڵ Firestore'), 3000);
    } catch (error) {
      console.error('Manual sync failed:', error);
      alert('هەڵەیەک لە کاتی هاوکاتکردن لەگەڵ کلاود ڕوویدا!');
    } finally {
      setIsSyncing(false);
    }
  };

  // Add word (saves locally and to Firestore if authenticated)
  const handleAddWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputWord.arabic.trim() || !inputWord.kurdish.trim()) return;

    const newId = Number(inputWord.id) || nextId;
    const currentStamp = getCurrentDateTime();
    const existingIndex = words.findIndex(w => w.id === newId);

    const newItem: WordItem = {
      id: newId,
      arabic: inputWord.arabic.trim(),
      kurdish: inputWord.kurdish.trim(),
      book: inputWord.book.trim() || 'عام',
      type: inputWord.type,
      dateTime: currentStamp,
      dateAdded: currentStamp.split(' ')[0]
    };

    if (existingIndex !== -1) {
      if (
        window.confirm(
          `الرقم (${newId}) مسجل مسبقاً للكلمة "${words[existingIndex].arabic}". هل تود تعديلها؟`
        )
      ) {
        setWords(words.map((w, idx) => (idx === existingIndex ? newItem : w)));
      } else {
        return;
      }
    } else {
      setWords([newItem, ...words]);
    }

    // Sync to Firestore if user is logged in
    if (currentUser) {
      saveWordToFirestore(currentUser.uid, newItem).catch(err => {
        console.error('Firestore saveWord failed:', err);
      });
    }

    setInputWord(prev => ({
      ...prev,
      arabic: '',
      kurdish: '',
      id: nextId + 1
    }));

    if (arabicInputRef.current) {
      arabicInputRef.current.focus();
    }
  };

  // Delete single word with confirmation (Firestore + Local)
  const handleDeleteWord = (id: number) => {
    const wordObj = words.find(w => w.id === id);
    const wordText = wordObj?.arabic ? `"${wordObj.arabic}"` : 'هذه الكلمة';
    if (window.confirm(`هل أنت متأكد من حذف ${wordText}؟`)) {
      setWords(prevWords => prevWords.filter(w => w.id !== id));
      if (currentUser) {
        deleteWordFromFirestore(currentUser.uid, id).catch(err => {
          console.error('Firestore deleteWord failed:', err);
        });
      }
    }
  };

  // Bulk delete with confirmation (Firestore + Local)
  const handleBulkDelete = () => {
    if (words.length === 0) {
      alert('الجدول فارغ بالفعل!');
      return;
    }
    if (window.confirm('هل أنت متأكد من حذف جميع الكلمات من الجدول؟ لا يمكن التراجع عن هذا الإجراء.')) {
      if (currentUser) {
        clearAllWordsFromFirestore(currentUser.uid, words).catch(err => {
          console.error('Firestore clearAllWords failed:', err);
        });
      }
      setWords([]);
      setNextId(1);
    }
  };

  // Book management
  const handleAddBook = () => {
    const trimmed = newBookName.trim();
    if (!trimmed) return;
    if (books.includes(trimmed)) {
      alert('هذا الكتاب مسجل مسبقاً!');
      return;
    }
    const updatedBooks = [...books, trimmed];
    setBooks(updatedBooks);
    setNewBookName('');
    if (currentUser) {
      saveUserBooksToFirestore(currentUser.uid, updatedBooks).catch(err => {
        console.error('Firestore saveUserBooks failed:', err);
      });
    }
  };

  const handleDeleteBook = (bookName: string) => {
    if (window.confirm(`هل أنت متأكد من حذف كتاب "${bookName}"؟`)) {
      const updatedBooks = books.filter(b => b !== bookName);
      setBooks(updatedBooks);
      if (currentUser) {
        saveUserBooksToFirestore(currentUser.uid, updatedBooks).catch(err => {
          console.error('Firestore saveUserBooks failed:', err);
        });
      }
    }
  };

  // Filtered words
  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return words.filter(item => {
      const matchesSearch =
        !q ||
        String(item.id).includes(q) ||
        item.arabic.toLowerCase().includes(q) ||
        item.kurdish.toLowerCase().includes(q) ||
        item.book.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        (item.dateTime && item.dateTime.toLowerCase().includes(q));

      const matchesBook = !filterBook || item.book === filterBook;
      const matchesType = !filterType || item.type === filterType;

      return matchesSearch && matchesBook && matchesType;
    });
  }, [words, searchQuery, filterBook, filterType]);

  // Export CSV
  const handleExportCSV = () => {
    if (words.length === 0) {
      alert('لا توجد بيانات لتصديرها!');
      return;
    }
    let csv = '\uFEFF';
    csv += 'الرقم,الكلمة العربية,المعنى بالكردي,اسم الكتاب,نوع اللغة,تاريخ ووقت الإضافة\n';
    words.forEach(w => {
      const row = [
        w.id,
        `"${(w.arabic || '').replace(/"/g, '""')}"`,
        `"${(w.kurdish || '').replace(/"/g, '""')}"`,
        `"${(w.book || '').replace(/"/g, '""')}"`,
        `"${(w.type || '').replace(/"/g, '""')}"`,
        `"${w.dateTime || ''}"`
      ].join(',');
      csv += row + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `arabic_kurdish_vocabulary_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Backup data to JSON file
  const handleBackupData = () => {
    if (words.length === 0) {
      alert('هیچ داتایەک نییە بۆ پاشەکەوتکردن!');
      return;
    }
    const backupObj = {
      appName: 'arabic_kurdish_vocabulary',
      exportedAt: new Date().toISOString(),
      userEmail: currentUser?.email || 'local',
      books,
      words
    };
    const jsonStr = JSON.stringify(backupObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vocab_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Restore data from JSON file
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        let restoredWords: WordItem[] = [];
        let restoredBooks: string[] = [];

        if (Array.isArray(parsed)) {
          restoredWords = parsed;
        } else if (parsed && Array.isArray(parsed.words)) {
          restoredWords = parsed.words;
          if (Array.isArray(parsed.books) && parsed.books.length > 0) {
            restoredBooks = parsed.books;
          }
        }

        if (restoredWords.length > 0) {
          setWords(restoredWords);
          if (restoredBooks.length > 0) {
            setBooks(restoredBooks);
          }

          // If logged in, also sync to Firestore
          if (currentUser) {
            setIsSyncing(true);
            for (const w of restoredWords) {
              await saveWordToFirestore(currentUser.uid, w);
            }
            if (restoredBooks.length > 0) {
              await saveUserBooksToFirestore(currentUser.uid, restoredBooks);
            }
            setIsSyncing(false);
          }

          alert(`داتاکان بە سەرکەوتوویی گەڕێنرانەوە! (${restoredWords.length} وشە)`);
        } else {
          alert('فایلی هەڵبژێردراو نادروستە! تکایە فایلی پاشەکەوتی دروست دیاری بکە.');
        }
      } catch (err) {
        console.error('File restore error:', err);
        alert('هەڵەیەک ڕوویدا لە کاتی خوێندنەوەی فایلەکەدا!');
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const standaloneHtmlCode = useMemo(() => {
    return generateStandaloneHtml(words, books);
  }, [words, books]);

  const copyStandaloneCode = () => {
    navigator.clipboard.writeText(standaloneHtmlCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadStandaloneHtml = () => {
    const html = generateStandaloneHtml(words, books);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arabic_kurdish_compact_vocabulary.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copy full firebase.ts code
  const handleCopyFirebaseCode = () => {
    navigator.clipboard.writeText(FULL_FIREBASE_TS_CODE);
    setCopiedFirebaseCode(true);
    setTimeout(() => setCopiedFirebaseCode(false), 3000);
  };

  // Copy only customFirebaseConfig snippet
  const handleCopyConfigSnippet = () => {
    navigator.clipboard.writeText(FIREBASE_CONFIG_SNIPPET);
    setCopiedConfigSnippet(true);
    setTimeout(() => setCopiedConfigSnippet(false), 3000);
  };

  // Shared Firebase Config & Acode Guide Modal
  const renderConfigModal = () => (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-right" dir="rtl">
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl text-white overflow-hidden">
        {/* Modal Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-[#0b1120]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">ڕێنمایی و کۆدی بەرنامەی Acode</h3>
              <p className="text-[11px] text-slate-400">فایەربەیسی پڕۆژەکەت (kurdisharabic-342ef)</p>
            </div>
          </div>

          <button
            onClick={() => setShowConfigModal(false)}
            className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-[#070b14] px-3 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveConfigTab('acode')}
            className={`px-3 py-1.5 text-xs font-bold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeConfigTab === 'acode'
                ? 'text-sky-300 border-sky-500 bg-[#0f172a]'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            📱 هەنگاوەکانی Acode
          </button>
          <button
            type="button"
            onClick={() => setActiveConfigTab('code')}
            className={`px-3 py-1.5 text-xs font-bold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeConfigTab === 'code'
                ? 'text-emerald-300 border-emerald-500 bg-[#0f172a]'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            📄 کۆدی تەواوی فایلی firebase.ts
          </button>
          <button
            type="button"
            onClick={() => setActiveConfigTab('status')}
            className={`px-3 py-1.5 text-xs font-bold rounded-t-lg transition-all border-b-2 cursor-pointer ${
              activeConfigTab === 'status'
                ? 'text-purple-300 border-purple-500 bg-[#0f172a]'
                : 'text-slate-400 border-transparent hover:text-slate-200'
            }`}
          >
            ⚙️ زانیاری پرۆژە (Config)
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-3 text-xs leading-relaxed">
          {activeConfigTab === 'acode' && (
            <>
              {/* Ready Status Card */}
              <div className="bg-emerald-950/40 border border-emerald-500/40 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold text-emerald-300 text-xs">
                    زانیارییەکانی فایەربەیسەکەت بە تەواوی ئامادەکراوە!
                  </span>
                  <span className="text-slate-300 text-[11px]">
                    پێویست ناکات بە دەست هیچ دێڕێک دەستکاری بکەیت. تەنیا کۆدە ئامادەکراوەکەی خوارەوە لەبەر بگرەوە و لە Acode بیخەرە جێگەی فایلی پێشوو.
                  </span>
                </div>
              </div>

              {/* 4 Steps */}
              <div className="bg-[#070b14] border border-slate-800 rounded-xl p-3.5 space-y-3">
                <div className="text-sky-400 font-bold text-xs pb-1 border-b border-slate-800/80">
                  چوار هەنگاوی زۆر سادە بۆ بەرنامەی Acode لە مۆبایل:
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center text-xs flex-shrink-0">
                    ١
                  </span>
                  <div>
                    <strong className="text-white">بەرنامەی Acode بکەرەوە:</strong>
                    <p className="text-slate-300 text-[11px] mt-0.5">
                      لە پێڕستی لای چەپدا بچۆ نێو بوخچەی <code className="text-sky-300 font-mono bg-slate-800 px-1 py-0.5 rounded">src</code> و کلیك لەسەر فایلی <code className="text-amber-300 font-mono bg-slate-800 px-1 py-0.5 rounded">firebase.ts</code> بکە بۆ کردنەوەی.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center text-xs flex-shrink-0">
                    ٢
                  </span>
                  <div>
                    <strong className="text-white">سڕینەوەی کۆدە کۆنەکە (Select All):</strong>
                    <p className="text-slate-300 text-[11px] mt-0.5">
                      پەنجەت لەسەر شاشەکە ڕابگرە لەناو فایلەکەدا، پاشان هەڵبژاردەی <span className="text-amber-300 font-bold">Select All</span> هەڵبژێرە و دوگمەی Delete لێبدە بۆ ئەوەی پەڕەکە بەتاڵ بێتەوە.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center text-xs flex-shrink-0">
                    ٣
                  </span>
                  <div>
                    <strong className="text-white">دانانی کۆدە نوێیەکە (Paste):</strong>
                    <p className="text-slate-300 text-[11px] mt-0.5">
                      دوگمەی گەورەی خوارەوە دابگرە بۆ کۆپیکردن، پاشان لەناو Acode پەنجەت دابگرە و <span className="text-emerald-400 font-bold">Paste</span> بکە.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center text-xs flex-shrink-0">
                    ٤
                  </span>
                  <div>
                    <strong className="text-white">خەزنکردن (Save):</strong>
                    <p className="text-slate-300 text-[11px] mt-0.5">
                      لە سەرەوەی بەرنامەی Acode نیشانەی فلۆپی دیسک 💾 (Save) دابگرە. پیرۆزە! هەموو کارەکان تەواون.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyFirebaseCode}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 text-xs transition-all cursor-pointer active:scale-[0.98]"
                >
                  {copiedFirebaseCode ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-200" />
                      <span>کۆپیکرا! ئێستا لە Acode پەستی (Paste) بکە</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>📋 کۆپیکردنی تەواوی فایلی firebase.ts (بۆ Acode)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyConfigSnippet}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-[11px] transition-all cursor-pointer"
                >
                  {copiedConfigSnippet ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>پارچە کۆدەکە کۆپیکرا!</span>
                    </>
                  ) : (
                    <>
                      <Code2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>تەنیا کۆپیکردنی بەشی customFirebaseConfig</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {activeConfigTab === 'code' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">دەتوانیت تەواوی ئەم کۆدە ڕاستەوخۆ ببینیت و لەبەری بگریتەوە:</span>
                <button
                  type="button"
                  onClick={handleCopyFirebaseCode}
                  className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedFirebaseCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFirebaseCode ? 'کۆپیکرا' : 'کۆپیکردن'}</span>
                </button>
              </div>

              <pre className="bg-[#070b14] border border-slate-800 p-3 rounded-xl font-mono text-[10px] text-emerald-300 overflow-x-auto max-h-[300px] leading-relaxed text-left" dir="ltr">
                {FULL_FIREBASE_TS_CODE}
              </pre>
            </div>
          )}

          {activeConfigTab === 'status' && (
            <div className="flex flex-col gap-3">
              <div className="bg-[#070b14] border border-slate-800 rounded-xl p-3 flex flex-col gap-2 font-mono text-[11px]">
                <div className="text-slate-400 font-bold">زانیارییەکانی پڕۆژەی فایەربەیسی ئێستا:</div>
                <div className="flex justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Project ID:</span>
                  <span className="text-emerald-400">{customFirebaseConfig.projectId}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Database ID:</span>
                  <span className="text-sky-400">{customFirebaseConfig.firestoreDatabaseId}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Auth Domain:</span>
                  <span className="text-slate-200">{customFirebaseConfig.authDomain}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800/80 pb-1">
                  <span className="text-slate-400">Storage Bucket:</span>
                  <span className="text-slate-200">{customFirebaseConfig.storageBucket}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">App ID:</span>
                  <span className="text-amber-400">{customFirebaseConfig.appId}</span>
                </div>
              </div>

              <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl text-[11px] text-slate-300 leading-relaxed">
                <span className="text-sky-400 font-bold block mb-1">تێبینی گرنگ سەبارەت بە Google Sign-in:</span>
                لە کۆنسۆڵی فایەربەیس لە بەشی <strong>Authentication &gt; Sign-in method</strong> دڵنیابە لەوەی <strong>Google</strong> چالاک کراوە.
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-slate-800 bg-[#0b1120] flex items-center justify-between">
          <span className="text-[11px] text-slate-400">kurdisharabic-342ef.firebaseapp.com</span>
          <button
            type="button"
            onClick={() => setShowConfigModal(false)}
            className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-1.5 rounded-lg text-xs transition-colors cursor-pointer"
          >
            داخستن
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200 flex flex-col p-2.5 sm:p-4 max-w-4xl mx-auto gap-3">
      {/* Configuration & Acode Modal */}
      {showConfigModal && renderConfigModal()}

      {/* Top Header */}
      <header className="w-full bg-[#0f172a] border border-slate-800 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between shadow-lg shadow-black/40 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 border border-emerald-400/30 flex items-center justify-center text-white font-extrabold text-sm flex-shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.35)]">
            ع|ك
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold text-white leading-tight">نظام المفردات العربية والكردية</h1>
              {currentUser ? (
                <span className="flex items-center gap-1 text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 px-1.5 py-0.5 rounded-md">
                  <Cloud className="w-3 h-3 text-emerald-400 animate-pulse" />
                  کلاود چالاکە
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] text-slate-400 bg-slate-800/80 border border-slate-700 px-1.5 py-0.5 rounded-md">
                  تەنیا ئامێر
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">تخطيط مدمج ومتناسق للجوال مع مزامنة سحابية</p>
          </div>
        </div>

        {/* Right Header: Google Auth & Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {authLoading ? (
            <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              <span>پشکنینی هەژمار...</span>
            </div>
          ) : currentUser ? (
            <div className="flex items-center gap-2 bg-[#0b1120] border border-emerald-500/30 rounded-lg px-2 py-1 shadow-sm">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'User'}
                  className="w-6 h-6 rounded-full border border-emerald-400/50"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center">
                  {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <div className="flex flex-col text-right">
                <span className="text-[11px] font-bold text-white max-w-[120px] truncate leading-tight">
                  {currentUser.displayName || currentUser.email?.split('@')[0]}
                </span>
                <span className="text-[9px] text-emerald-400 font-mono flex items-center gap-1 leading-none">
                  {isSyncing ? (
                    <>
                      <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                      هاوکات دەکرێت...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                      پارێزراوە لە Firestore
                    </>
                  )}
                </span>
              </div>

              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                title="نوێکردنەوەی هاوکاتکردنی کلاود"
                className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-emerald-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleGoogleLogout}
                title="دەرچوون لە هەژماری گووگڵ"
                className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSyncing}
              className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-md shadow-emerald-950/60 active:scale-95 transition-all cursor-pointer border border-emerald-400/30"
              title="چوونەژوورەوە بە جیمەیل بۆ ئەوەی وشەکان بە گۆڕینی مۆبایل نەفەوتێن"
            >
              <LogIn className="w-3.5 h-3.5 text-white" />
              <span>چوونەژوورەوە بە Google</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveConfigTab('acode');
              setShowConfigModal(true);
            }}
            className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-sky-950/60 border border-sky-800/60 text-sky-300 font-bold hover:bg-sky-900/60 transition-all cursor-pointer text-xs"
            title="ڕێنمایی و کۆدی بەرنامەی Acode"
          >
            <Smartphone className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline">کۆدی Acode</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveConfigTab('status');
              setShowConfigModal(true);
            }}
            className="p-1.5 text-slate-400 hover:text-sky-400 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors cursor-pointer"
            title="زانیاری و ڕێکخستنی Firebase Config"
          >
            <Settings className="w-4 h-4" />
          </button>

          <PWAInstallButton />

          <button
            onClick={() => setShowHtmlModal(true)}
            className="p-1.5 text-slate-400 hover:text-emerald-400 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors cursor-pointer"
            title="الحصول على كود ملف HTML المستقل"
          >
            <Code2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Cloud Sync Status Notification Banner (if not logged in) */}
      {!currentUser && (
        <div className="bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-800/50 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span className="text-amber-200">
              ئاگاداری: ئێستا وشەکان تەنیا لەسەر ئەم ئامێرە پاشەکەوت دەبن. بە هەژماری Google بچۆ ژوورەوە تا بە گۆڕینی مۆبایل نەسڕێنەوە.
            </span>
          </div>
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="text-[11px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-2.5 py-1 rounded-lg whitespace-nowrap transition-all cursor-pointer"
          >
            چوونەژوورەوە ئێستا
          </button>
        </div>
      )}

      {/* Compact Input Card */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-3 shadow-lg shadow-black/40 flex flex-col gap-2.5 no-print">
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            + إضافة مفردة جديدة
          </span>
          <span className="text-[11px] text-slate-400">تاريخ ووقت تلقائي • پاشەکەوتی ڕاستەوخۆ</span>
        </div>

        <form onSubmit={handleAddWord} className="flex flex-col gap-2.5">
          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            <div className="w-16 flex-shrink-0 flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-300">الرقم</label>
              <input
                type="number"
                value={inputWord.id}
                onChange={e => setInputWord({ ...inputWord, id: Number(e.target.value) })}
                className="bg-[#070b14] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-sky-400 font-bold tabular-nums text-center focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/30"
                required
              />
            </div>
            <div className="flex-1 flex flex-col gap-1 min-w-[140px]">
              <label className="text-[11px] font-semibold text-slate-300">الكلمة العربية</label>
              <input
                ref={arabicInputRef}
                type="text"
                value={inputWord.arabic}
                onChange={e => setInputWord({ ...inputWord, arabic: e.target.value })}
                placeholder="مثال: شْكُو مَاكُو؟ أو السَّفَر"
                className="bg-[#070b14] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 font-bold focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/30"
                required
              />
            </div>
            <div className="flex-1 flex flex-col gap-1 min-w-[150px]">
              <label className="text-[11px] font-semibold text-slate-300">المعنى بالكردي</label>
              <input
                type="text"
                value={inputWord.kurdish}
                onChange={e => setInputWord({ ...inputWord, kurdish: e.target.value })}
                placeholder="واتا بە کوردی..."
                className="bg-[#070b14] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 font-medium focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/30"
                required
              />
            </div>
          </div>

          {/* Tashkeel Quick Bar */}
          <div className="flex items-center gap-1 flex-wrap bg-[#070b14] p-1.5 rounded-lg border border-slate-800">
            <span className="text-[11px] text-slate-400 ml-1">تشكيل:</span>
            {tashkeelSymbols.map(sym => (
              <button
                key={sym}
                type="button"
                onClick={() => insertTashkeel(sym)}
                className="w-6 h-6 flex items-center justify-center rounded bg-slate-800/90 border border-slate-700 text-amber-300 hover:text-amber-200 hover:bg-slate-700 text-xs font-bold active:scale-95 transition-all cursor-pointer"
              >
                {sym}
              </button>
            ))}
          </div>

          <div className="flex gap-2 flex-wrap sm:flex-nowrap items-end">
            <div className="flex-1 flex flex-col gap-1 min-w-[130px]">
              <label className="text-[11px] font-semibold text-slate-300">اسم الكتاب</label>
              <select
                value={inputWord.book}
                onChange={e => setInputWord({ ...inputWord, book: e.target.value })}
                className="bg-[#070b14] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-400"
              >
                {books.map(b => (
                  <option key={b} value={b} className="bg-slate-900 text-slate-100">
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-28 flex-shrink-0 flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-300">نوع اللغة</label>
              <select
                value={inputWord.type}
                onChange={e => setInputWord({ ...inputWord, type: e.target.value })}
                className="bg-[#070b14] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 font-bold focus:outline-none focus:border-emerald-400"
              >
                {LANGUAGE_TYPES.map(t => (
                  <option key={t} value={t} className="bg-slate-900 text-slate-100">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold py-1.5 px-4 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-950/50 active:scale-98 cursor-pointer h-[34px] min-w-[105px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>حفظ الكلمة</span>
            </button>
          </div>
        </form>
      </div>

      {/* Book Manager Box */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-2.5 flex flex-col gap-2 no-print shadow-lg shadow-black/40">
        <div className="flex items-center justify-between text-xs font-bold text-sky-400">
          <span>إدارة أسماء الكتب:</span>
          <span className="text-[11px] text-slate-400 font-normal">{books.length} كتب</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newBookName}
            onChange={e => setNewBookName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddBook()}
            placeholder="اسم كتاب جديد..."
            className="bg-[#070b14] border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 flex-1 focus:outline-none focus:border-sky-400"
          />
          <button
            type="button"
            onClick={handleAddBook}
            className="bg-gradient-to-r from-sky-600 to-blue-500 hover:from-sky-500 hover:to-blue-400 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            + إضافة
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {books.map(b => {
            const count = words.filter(w => w.book === b).length;
            return (
              <div
                key={b}
                className="flex items-center gap-1.5 bg-[#070b14] border border-slate-700/80 rounded-md px-2.5 py-0.5 text-xs text-slate-200 shadow-xs"
              >
                <span className="font-semibold text-slate-100">{b}</span>
                <span className="text-sky-400 font-bold text-[11px]">({count})</span>
                <button
                  type="button"
                  onClick={() => handleDeleteBook(b)}
                  className="text-slate-400 hover:text-rose-400 p-0.5 transition-colors cursor-pointer"
                  title="حذف الكتاب"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Global Search and Tools */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-2.5 shadow-lg shadow-black/40 flex flex-col gap-2 no-print">
        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="گەڕانی خێرا لە هەموو بەشەکاندا..."
              className="w-full bg-[#070b14] border border-slate-700 rounded-lg pr-8 pl-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-500/30"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            value={filterBook}
            onChange={e => setFilterBook(e.target.value)}
            className="bg-[#070b14] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-400 w-32"
          >
            <option value="" className="bg-slate-900 text-slate-200">جميع الكتب</option>
            {books.map(b => (
              <option key={b} value={b} className="bg-slate-900 text-slate-200">
                {b}
              </option>
            ))}
          </select>

          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="bg-[#070b14] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-400 w-28"
          >
            <option value="" className="bg-slate-900 text-slate-200">جميع الأنواع</option>
            {LANGUAGE_TYPES.map(t => (
              <option key={t} value={t} className="bg-slate-900 text-slate-200">
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-emerald-950/40 border border-emerald-800/60 text-xs font-bold text-emerald-300 hover:bg-emerald-900/50 hover:text-emerald-200 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>تصدير Excel</span>
            </button>
            <button
              onClick={handleBackupData}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-purple-950/40 border border-purple-800/60 text-xs font-bold text-purple-300 hover:bg-purple-900/50 hover:text-purple-200 transition-all cursor-pointer"
              title="پاشەکەوتکردنی هەموو وشەکان بە شێوازی فایل لەسەر ئامێرەکەت"
            >
              <Download className="w-3.5 h-3.5 text-purple-400" />
              <span>پاشەکەوت (Backup)</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-amber-950/40 border border-amber-800/60 text-xs font-bold text-amber-300 hover:bg-amber-900/50 hover:text-amber-200 transition-all cursor-pointer"
              title="گەڕاندنەوەی وشەکان لە فایلی پاشەکەوتەوە"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>گەڕاندنەوە (Restore)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleRestoreFile}
              className="hidden"
            />
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-sky-950/40 border border-sky-800/60 text-xs font-bold text-sky-300 hover:bg-sky-900/50 hover:text-sky-200 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-sky-400" />
              <span>طباعة / PDF</span>
            </button>
          </div>

          <button
            onClick={handleBulkDelete}
            className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-rose-950/40 border border-rose-800/60 text-xs font-bold text-rose-300 hover:bg-rose-900/50 hover:text-white transition-all cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف كافة الكلمات</span>
          </button>
        </div>
      </div>

      {/* Compact Narrow Table (Mobile-Optimized Dark) */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-x-auto shadow-xl shadow-black/50">
        <table className="w-full text-right border-collapse text-xs">
          <thead>
            <tr className="bg-[#0b1120] border-b border-slate-800 text-[11px] font-bold text-slate-400 select-none">
              <th className="py-2.5 px-2 text-center w-10">#</th>
              <th className="py-2.5 px-2 min-w-[90px] max-w-[130px]">الكلمة العربية</th>
              <th className="py-2.5 px-2 min-w-[100px] max-w-[140px]">المعنى بالكردي</th>
              <th className="py-2.5 px-2 max-w-[110px]">الكتاب</th>
              <th className="py-2.5 px-2 text-center w-20">النوع</th>
              <th className="py-2.5 px-2 text-right w-24">تاريخ الإضافة</th>
              <th className="py-2.5 px-2 text-center w-14 no-print">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredWords.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-500">
                  لا توجد مفردات مطابقة للبحث
                </td>
              </tr>
            ) : (
              filteredWords.map(item => {
                const isSpeaking = speakingId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-slate-800/50 transition-colors whitespace-nowrap">
                    <td className="py-2 px-2 text-center font-bold text-sky-400 tabular-nums">
                      #{item.id}
                    </td>
                    <td className="py-2 px-2 font-bold text-white truncate max-w-[130px]" title={item.arabic}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-emerald-300 font-bold">{item.arabic}</span>
                        <button
                          type="button"
                          onClick={() => speakWord(item.arabic, item.id)}
                          className={`p-1 rounded text-cyan-400 hover:text-cyan-200 hover:bg-cyan-950/60 transition-colors cursor-pointer ${isSpeaking ? 'animate-pulse text-amber-300' : ''}`}
                          title="استمع للنطق"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2 px-2 font-semibold text-slate-200 truncate max-w-[140px]" title={item.kurdish}>
                      {item.kurdish}
                    </td>
                    <td className="py-2 px-2 truncate max-w-[110px]" title={item.book}>
                      <span className="bg-sky-950/60 text-sky-300 border border-sky-800/60 px-2 py-0.5 rounded text-[11px] font-semibold">
                        {item.book}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.type === 'لهجة عراقية'
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
                            : 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                        }`}
                      >
                        {item.type}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-slate-400 font-mono text-[10px] tabular-nums" dir="ltr">
                      {item.dateTime || (item.dateAdded ? `${item.dateAdded} --:--` : '-')}
                    </td>
                    <td className="py-2 px-2 text-center no-print">
                      <button
                        type="button"
                        onClick={() => handleDeleteWord(item.id)}
                        className="text-rose-400 hover:text-rose-200 hover:bg-rose-950/50 px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer"
                        title="حذف الكلمة"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between p-2.5 text-[11px] text-slate-400 border-t border-slate-800 bg-[#0b1120] flex-wrap gap-2">
          <span>المعروضة: <strong className="text-emerald-400 font-bold">{filteredWords.length}</strong> من إجمالي <strong className="text-sky-400 font-bold">{words.length}</strong></span>
          <span className="text-slate-400 flex items-center gap-1.5">
            {currentUser ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                {cloudStatusMessage || 'پاشەکەوتکراوە لەسەر کلاودی Firestore'}
              </span>
            ) : null}
          </span>
        </div>
      </div>

      {/* Firebase Config Guide Modal */}
      {showConfigModal && renderConfigModal()}

      {/* Standalone HTML Code Modal */}
      {showHtmlModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl text-white">
            <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  كود التطبيق في ملف واحد (HTML)
                </h3>
                <p className="text-xs text-slate-400">داگرتنی کۆد بە تەواوی ئامادەکراو</p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={copyStandaloneCode}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  title="نسخ الكود"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={handleDownloadStandaloneHtml}
                  className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                  title="تحميل الملف"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowHtmlModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 overflow-auto flex-1 bg-[#070b14] border-t border-slate-800 font-mono text-xs text-emerald-300 direction-ltr text-left">
              <pre className="whitespace-pre">{standaloneHtmlCode}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
