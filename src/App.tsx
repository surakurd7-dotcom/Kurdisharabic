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
  ShieldCheck
} from 'lucide-react';
import { WordItem } from './types';
import { INITIAL_BOOKS, INITIAL_WORDS, LANGUAGE_TYPES } from './sampleData';
import { generateStandaloneHtml } from './standaloneHtmlGenerator';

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
  // Vocabulary & Books State (100% Local Offline Storage)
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

  // Clean up any leftover email/session data from earlier cloud versions
  useEffect(() => {
    try {
      localStorage.removeItem('vocab_active_user');
    } catch {
      // ignore
    }
  }, []);

  // Always keep localStorage updated for offline use
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_WORDS, JSON.stringify(words));
    } catch (e) {
      console.warn('Could not save words locally:', e);
    }
  }, [words]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BOOKS, JSON.stringify(books));
    } catch (e) {
      console.warn('Could not save books locally:', e);
    }
  }, [books]);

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
  const [showBooksList, setShowBooksList] = useState(false);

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

  // Add word (saves directly to local storage)
  const handleAddWord = (e: React.FormEvent) => {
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

  // Delete single word with confirmation
  const handleDeleteWord = (id: number) => {
    const wordObj = words.find(w => w.id === id);
    const wordText = wordObj?.arabic ? `"${wordObj.arabic}"` : 'هذه الكلمة';
    if (window.confirm(`هل أنت متأكد من حذف ${wordText}؟`)) {
      setWords(prevWords => prevWords.filter(w => w.id !== id));
    }
  };

  // Bulk delete with confirmation
  const handleBulkDelete = () => {
    if (words.length === 0) {
      alert('الجدول فارغ بالفعل!');
      return;
    }
    if (window.confirm('هل أنت متأكد من حذف جميع الكلمات من الجدول؟ لا يمكن التراجع عن هذا الإجراء.')) {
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
    setBooks([...books, trimmed]);
    setNewBookName('');
  };

  const handleDeleteBook = (bookName: string) => {
    if (window.confirm(`هل أنت متأكد من حذف كتاب "${bookName}"؟`)) {
      setBooks(books.filter(b => b !== bookName));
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
      mode: 'offline-local',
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
    reader.onload = (event) => {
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

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200 flex flex-col p-2.5 sm:p-4 max-w-4xl mx-auto gap-3">
      {/* Top Header */}
      <header className="w-full bg-[#0f172a] border border-slate-800 rounded-xl px-3 py-2.5 flex items-center justify-between shadow-lg shadow-black/40 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 border border-emerald-400/30 flex items-center justify-center text-white font-extrabold text-sm flex-shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.35)]">
            ع|ك
          </div>
          <h1 className="text-sm font-extrabold text-white leading-tight truncate">
            نظام المفردات العربية والكردية
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowHtmlModal(true)}
          className="p-1.5 text-slate-400 hover:text-emerald-400 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 rounded-lg transition-colors cursor-pointer flex-shrink-0"
          title="الحصول على كود ملف HTML المستقل"
        >
          <Code2 className="w-4 h-4" />
        </button>
      </header>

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
          <button
            type="button"
            onClick={() => setShowBooksList(prev => !prev)}
            className="text-[11px] text-slate-400 hover:text-sky-300 font-normal cursor-pointer transition-colors"
            title="عرض أو إخفاء قائمة الكتب"
          >
            {books.length} كتب
          </button>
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

        {showBooksList && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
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
        )}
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

        {/* Single Compact Icon-Only Action Row */}
        <div className="grid grid-cols-5 gap-1.5 pt-1.5 border-t border-slate-800">
          <button
            type="button"
            onClick={handleExportCSV}
            title="تصدير Excel"
            aria-label="تصدير Excel"
            className="flex items-center justify-center h-9 rounded-lg bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 hover:bg-emerald-900/50 hover:text-emerald-200 active:scale-95 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleBackupData}
            title="پاشەکەوت (Backup)"
            aria-label="پاشەکەوت (Backup)"
            className="flex items-center justify-center h-9 rounded-lg bg-purple-950/40 border border-purple-800/60 text-purple-400 hover:bg-purple-900/50 hover:text-purple-200 active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="گەڕاندنەوە (Restore)"
            aria-label="گەڕاندنەوە (Restore)"
            className="flex items-center justify-center h-9 rounded-lg bg-amber-950/40 border border-amber-800/60 text-amber-400 hover:bg-amber-900/50 hover:text-amber-200 active:scale-95 transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleRestoreFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => window.print()}
            title="طباعة / PDF"
            aria-label="طباعة / PDF"
            className="flex items-center justify-center h-9 rounded-lg bg-sky-950/40 border border-sky-800/60 text-sky-400 hover:bg-sky-900/50 hover:text-sky-200 active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleBulkDelete}
            title="حذف كافة الكلمات"
            aria-label="حذف كافة الكلمات"
            className="flex items-center justify-center h-9 rounded-lg bg-rose-950/40 border border-rose-800/60 text-rose-400 hover:bg-rose-900/50 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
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
          <span className="text-emerald-400 font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>پاشەکەوتکراوە لەسەر ئامێرەکەت (ئۆفلاین)</span>
          </span>
        </div>
      </div>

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
