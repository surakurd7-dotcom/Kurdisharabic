import { WordItem } from './types';

export function generateStandaloneHtml(words: WordItem[], books: string[]): string {
  const initialDataJson = JSON.stringify(words, null, 2);
  const initialBooksJson = JSON.stringify(books, null, 2);

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>نظام إدارة وتعلم المفردات العربية والكردية</title>
  
  <!-- خطوط عربية رصينة ومريحة للقراءة -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">

  <style>
    :root {
      --bg-body: #070b14;
      --bg-card: #0f172a;
      --bg-subtle: #0b1120;
      --border: #1e293b;
      --border-strong: #334155;
      --text-main: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #10b981;
      --accent-hover: #059669;
      --accent-light: rgba(16, 185, 129, 0.15);
      --accent-border: rgba(16, 185, 129, 0.35);
      --danger: #f87171;
      --danger-hover: #ef4444;
      --danger-light: rgba(248, 113, 113, 0.15);
      --danger-border: rgba(248, 113, 113, 0.35);
      --blue: #38bdf8;
      --blue-light: rgba(56, 189, 248, 0.15);
      --blue-border: rgba(56, 189, 248, 0.35);
      --gold: #fbbf24;
      --gold-light: rgba(251, 191, 36, 0.15);
      --gold-border: rgba(251, 191, 36, 0.35);
      --shadow-sm: 0 4px 14px rgba(0, 0, 0, 0.45);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      font-family: 'Cairo', 'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif;
      background-color: var(--bg-body);
      color: var(--text-main);
      min-height: 100vh;
      direction: rtl;
      text-align: right;
      padding: 10px 12px 30px;
      line-height: 1.4;
    }

    /* حاوية التطبيق الرئيسية */
    #app-container {
      display: flex;
      max-width: 1000px;
      margin: 0 auto;
      flex-direction: column;
      gap: 10px;
    }

    /* الشريط العلوي */
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 14px;
      box-shadow: var(--shadow-sm);
    }

    .brand-group {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-logo {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: var(--accent-light);
      border: 1px solid var(--accent-border);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 1rem;
      flex-shrink: 0;
    }

    .brand-title {
      font-size: 1rem;
      font-weight: 800;
      color: var(--text-main);
      line-height: 1.2;
    }

    .brand-sub {
      font-size: 0.72rem;
      color: var(--text-muted);
    }

    /* الأزرار العامة */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      padding: 7px 14px;
      min-height: 38px;
      border-radius: 8px;
      font-family: inherit;
      font-size: 0.85rem;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid transparent;
      transition: all 0.15s ease;
      white-space: nowrap;
      user-select: none;
    }

    .btn:active {
      transform: scale(0.98);
    }

    .btn-emerald {
      background: var(--accent);
      color: #ffffff;
      border-color: var(--accent);
    }

    .btn-emerald:hover {
      background: var(--accent-hover);
    }

    .btn-ghost {
      background: #0f172a;
      border-color: var(--border-strong);
      color: #f8fafc;
    }

    .btn-ghost:hover {
      background: #1e293b;
      border-color: var(--border-strong);
    }

    .btn-danger-outline {
      background: var(--danger-light);
      border-color: var(--danger-border);
      color: var(--danger);
    }

    .btn-danger-outline:hover {
      background: rgba(248, 113, 113, 0.25);
      color: #fca5a5;
    }

    .btn-lock {
      padding: 5px 10px;
      min-height: 34px;
      font-size: 0.78rem;
      background: #0f172a;
      border-color: var(--border);
      color: var(--text-muted);
      border-radius: 8px;
    }

    /* شريط إدخال البيانات المدمج والمريح */
    .entry-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: var(--shadow-sm);
    }

    .entry-card-title {
      font-size: 0.88rem;
      font-weight: 800;
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .form-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
      min-width: 130px;
    }

    .form-group.sm-width {
      flex: 0 0 70px;
      min-width: 70px;
    }

    .form-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #cbd5e1;
    }

    .ctrl-input, .ctrl-select {
      background: #070b14;
      border: 1.5px solid var(--border-strong);
      border-radius: 8px;
      padding: 7px 10px;
      min-height: 38px;
      color: #f8fafc;
      font-family: inherit;
      font-size: 0.88rem;
      outline: none;
      width: 100%;
      transition: border-color 0.15s;
    }

    .ctrl-input:focus, .ctrl-select:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25);
    }

    .tashkeel-wrap {
      display: flex;
      align-items: center;
      gap: 3px;
      flex-wrap: wrap;
      margin-top: 2px;
      background: #070b14;
      padding: 4px 6px;
      border-radius: 6px;
      border: 1px solid var(--border);
    }

    .tashkeel-btn {
      width: 28px;
      height: 28px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #1e293b;
      border: 1px solid var(--border-strong);
      border-radius: 5px;
      font-size: 0.95rem;
      font-weight: 700;
      color: #fcd34d;
      cursor: pointer;
    }

    .tashkeel-btn:active {
      background: #334155;
      color: #fef08a;
    }

    /* إدارة الكتب المدمجة */
    .books-box {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .books-box-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--blue);
    }

    .book-add-inline {
      display: flex;
      gap: 6px;
    }

    .books-badges-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .book-badge-item {
      background: #070b14;
      border: 1px solid var(--border-strong);
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 0.78rem;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #f8fafc;
    }

    .btn-del-book {
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      font-size: 0.95rem;
      line-height: 1;
      padding: 0 2px;
      border-radius: 4px;
    }

    .btn-del-book:hover, .btn-del-book:active {
      color: var(--danger);
      background: var(--danger-light);
    }

    /* أدوات البحث والتصفية والتصدير */
    .toolbar-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      box-shadow: var(--shadow-sm);
    }

    .toolbar-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .search-input-field {
      flex: 1;
      min-width: 180px;
    }

    .filter-dropdown {
      flex: 0 0 130px;
      min-width: 120px;
    }

    /* الجدول المدمج والمحكم (Compact & Narrow Table) */
    .table-responsive-wrapper {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow-x: auto;
      box-shadow: var(--shadow-sm);
      -webkit-overflow-scrolling: touch;
    }

    table.compact-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
      text-align: right;
    }

    table.compact-table th {
      background: #0b1120;
      color: #94a3b8;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 7px 8px;
      border-bottom: 2px solid var(--border);
      white-space: nowrap;
    }

    table.compact-table td {
      padding: 6px 8px;
      border-bottom: 1px solid var(--border);
      color: var(--text-main);
      vertical-align: middle;
      white-space: nowrap;
    }

    table.compact-table tbody tr:hover {
      background: rgba(30, 41, 59, 0.45);
    }

    /* أعمدة مدمجة وضيقة لمنع التمدد المفرط */
    .col-id {
      width: 48px;
      text-align: center;
      font-weight: 700;
      color: var(--blue);
      font-variant-numeric: tabular-nums;
    }

    .col-arabic {
      min-width: 90px;
      max-width: 140px;
      font-weight: 700;
      font-size: 0.95rem;
      color: #34d399;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .col-kurdish {
      min-width: 100px;
      max-width: 150px;
      font-weight: 600;
      color: #e2e8f0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .col-book {
      max-width: 110px;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .col-type {
      width: 80px;
      text-align: center;
    }

    .col-datetime {
      width: 105px;
      font-size: 0.72rem;
      color: var(--text-muted);
      direction: ltr;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    .col-actions {
      width: 65px;
      text-align: center;
    }

    .tag-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 0.72rem;
      font-weight: 700;
      white-space: nowrap;
    }

    .tag-fusha {
      background: var(--accent-light);
      color: #34d399;
      border: 1px solid var(--accent-border);
    }

    .tag-iraqi {
      background: var(--gold-light);
      color: #fcd34d;
      border: 1px solid var(--gold-border);
    }

    .tag-book-name {
      background: var(--blue-light);
      color: #7dd3fc;
      border: 1px solid var(--blue-border);
      font-size: 0.72rem;
      padding: 1px 6px;
      border-radius: 4px;
      display: inline-block;
      max-width: 100px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .action-icon-btn {
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 4px 6px;
      font-size: 0.85rem;
      border-radius: 4px;
      transition: background 0.15s;
    }

    .action-icon-btn.btn-voice {
      color: var(--accent);
    }

    .action-icon-btn.btn-voice:active {
      background: var(--accent-light);
    }

    .action-icon-btn.btn-delete {
      color: var(--danger);
      font-weight: 600;
      font-size: 0.78rem;
    }

    .action-icon-btn.btn-delete:active {
      background: var(--danger-light);
    }

    .table-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      font-size: 0.75rem;
      color: var(--text-muted);
      border-top: 1px solid var(--border);
      background: #0b1120;
    }

    @media print {
      body {
        padding: 0;
        background: white !important;
      }
      .entry-card, .books-box, .toolbar-card, header, .col-actions {
        display: none !important;
      }
      #app-container {
        display: flex !important;
        max-width: 100% !important;
      }
      table.compact-table {
        border: 1px solid #000;
      }
      table.compact-table th, table.compact-table td {
        border: 1px solid #ccc;
      }
    }
  </style>
</head>
<body>

  <!-- واجهة التطبيق الرئيسية (مدمجة ونظيفة خالية من النصوص الزائدة) -->
  <div id="app-container">

    <!-- الشريط العلوي -->
    <header>
      <div class="brand-group">
        <div class="brand-logo">ع|ك</div>
        <div>
          <h1 class="brand-title">نظام المفردات العربية والكردية</h1>
          <span class="brand-sub">تخطيط مدمج ومتناسق للجوال</span>
        </div>
      </div>
    </header>

    <!-- شريط إدخال المفردات المدمج -->
    <div class="entry-card">
      <div class="entry-card-title">
        <span>+ إضافة مفردة جديدة</span>
        <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">تسجيل تلقائي للتاريخ والوقت</span>
      </div>

      <form id="add-word-form" style="display: flex; flex-direction: column; gap: 8px;">
        <div class="form-row">
          <div class="form-group sm-width">
            <label class="form-label">الرقم</label>
            <input type="number" id="inp-id" class="ctrl-input" style="text-align: center; color: var(--blue); font-weight: bold;" required>
          </div>
          <div class="form-group" style="flex: 2;">
            <label class="form-label">الكلمة العربية</label>
            <input type="text" id="inp-arabic" class="ctrl-input" placeholder="مثال: شْكُو مَاكُو؟ أو السَّفَر" required>
          </div>
        </div>

        <!-- شريط التشكيل السريع المدمج -->
        <div class="tashkeel-wrap">
          <span style="font-size: 0.72rem; color: var(--text-muted); margin-left: 3px;">تشكيل:</span>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('َ')">َ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ُ')">ُ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ِ')">ِ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ّ')">ّ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ْ')">ْ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ً')">ً</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ٌ')">ٌ</button>
          <button type="button" class="tashkeel-btn" onclick="insertTashkeel('ٍ')">ٍ</button>
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 2;">
            <label class="form-label">المعنى بالكردي (واتا بە کوردی)</label>
            <input type="text" id="inp-kurdish" class="ctrl-input" placeholder="واتا بە کوردی بنووسە..." required>
          </div>
          <div class="form-group">
            <label class="form-label">اسم الكتاب</label>
            <select id="bookSelect" class="ctrl-select" required></select>
          </div>
          <div class="form-group sm-width" style="flex: 0 0 110px;">
            <label class="form-label">نوع اللغة</label>
            <select id="inp-type" class="ctrl-select" required>
              <option value="فصيحة">فصيحة</option>
              <option value="لهجة عراقية">لهجة عراقية</option>
            </select>
          </div>
        </div>

        <button type="submit" class="btn btn-emerald" style="width: 100%;">
          + حفظ الكلمة في الجدول
        </button>
      </form>
    </div>

    <!-- إدارة الكتب (مع إمكانية إضافة وحذف كل كتاب) -->
    <div class="books-box">
      <div class="books-box-header">
        <span>إدارة أسماء الكتب:</span>
        <span id="books-count-label" style="color: var(--text-muted);">0 كتب</span>
      </div>

      <div class="book-add-inline">
        <input type="text" id="inp-new-book" class="ctrl-input" placeholder="اسم كتاب جديد..." onkeydown="if(event.key==='Enter'){event.preventDefault();addNewBook();}">
        <button id="btn-add-book" type="button" onclick="addNewBook()" class="btn btn-ghost" style="padding: 7px 12px;">+ إضافة</button>
      </div>

      <div class="books-badges-list" id="booksListContainer"></div>
    </div>

    <!-- أدوات البحث والتصفية والتصدير والطباعة -->
    <div class="toolbar-card">
      <div class="toolbar-row">
        <input type="text" id="search-input" class="ctrl-input search-input-field" placeholder="بحث شامل وفوري في جميع الحقول...">
        
        <select id="filter-book" class="ctrl-select filter-dropdown">
          <option value="">جميع الكتب</option>
        </select>

        <select id="filter-type" class="ctrl-select filter-dropdown" style="flex: 0 0 110px;">
          <option value="">جميع الأنواع</option>
          <option value="فصيحة">فصيحة</option>
          <option value="لهجة عراقية">لهجة عراقية</option>
        </select>
      </div>

      <div class="toolbar-row" style="justify-content: space-between; flex-wrap: wrap;">
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button id="btn-export-csv" class="btn btn-ghost" title="تصدير كملف Excel مع دعم كامل للغة العربية">
            📊 تصدير Excel
          </button>
          <button id="btn-backup-json" class="btn btn-ghost" title="پاشەکەوتکردنی هەموو وشەکان بە فایل" style="color: #c084fc;">
            💾 پاشەکەوت (Backup)
          </button>
          <button id="btn-restore-json" class="btn btn-ghost" title="گەڕاندنەوەی وشەکان لە فایلەوە" style="color: #fcd34d;">
            📥 گەڕاندنەوە (Restore)
          </button>
          <input type="file" id="file-restore-input" accept=".json" style="display: none;">
          <button onclick="window.print()" class="btn btn-ghost" title="طباعة فورية أو حفظ بصيغة PDF">
            🖨️ طباعة / PDF
          </button>
        </div>

        <button id="btn-bulk-delete" class="btn btn-danger-outline" title="حذف كافة الكلمات المسجلة">
          🗑️ تفريغ الجدول
        </button>
      </div>
    </div>

    <!-- الجدول المدمج والمحكم (Compact Narrow Table) -->
    <div class="table-responsive-wrapper">
      <table class="compact-table">
        <thead>
          <tr>
            <th class="col-id">#</th>
            <th class="col-arabic">الكلمة العربية</th>
            <th class="col-kurdish">المعنى بالكردي</th>
            <th class="col-book">الكتاب</th>
            <th class="col-type">النوع</th>
            <th class="col-datetime">تاريخ الإضافة</th>
            <th class="col-actions">إجراء</th>
          </tr>
        </thead>
        <tbody id="words-table-body"></tbody>
      </table>

      <div class="table-footer">
        <span>المعروضة: <strong id="stat-filtered" style="color: var(--accent);">0</strong> من إجمالي <strong id="stat-total">0</strong></span>
        <span>حفظ تلقائي محلي بالمتصفح</span>
      </div>
    </div>

  </div>

  <script>
    const STORAGE_KEY_WORDS = 'vocabulary_compact_words_v1';
    const STORAGE_KEY_BOOKS = 'vocabulary_compact_books_v1';

    const defaultBooks = ${initialBooksJson};
    const defaultWords = ${initialDataJson};

    let books = JSON.parse(localStorage.getItem(STORAGE_KEY_BOOKS)) || defaultBooks;
    let words = JSON.parse(localStorage.getItem(STORAGE_KEY_WORDS)) || defaultWords;

    // عناصر الإدخال
    const addWordForm = document.getElementById('add-word-form');
    const inpId = document.getElementById('inp-id');
    const inpArabic = document.getElementById('inp-arabic');
    const inpKurdish = document.getElementById('inp-kurdish');
    const inpBook = document.getElementById('bookSelect') || document.getElementById('inp-book');
    const bookSelect = inpBook;
    const inpType = document.getElementById('inp-type');

    // عناصر البحث والفلاتر
    const searchInput = document.getElementById('search-input');
    const filterBook = document.getElementById('filter-book');
    const filterType = document.getElementById('filter-type');
    const tableBody = document.getElementById('words-table-body');

    // عناصر إدارة الكتب
    const inpNewBook = document.getElementById('inp-new-book');
    const btnAddBook = document.getElementById('btn-add-book');
    const booksListContainer = document.getElementById('booksListContainer') || document.getElementById('books-badges-container');
    const booksBadgesContainer = booksListContainer;
    const booksCountLabel = document.getElementById('books-count-label');

    // أزرار التصدير والحذف الجماعي
    const btnExportCsv = document.getElementById('btn-export-csv');
    const btnBulkDelete = document.getElementById('btn-bulk-delete');

    const statTotal = document.getElementById('stat-total');
    const statFiltered = document.getElementById('stat-filtered');

    // التاريخ والوقت التلقائي
    function getCurrentDateTime() {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      let hours = now.getHours();
      const mins = String(now.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'م' : 'ص';
      hours = hours % 12 || 12;
      return \`\${yyyy}-\${mm}-\${dd} \${hours}:\${mins} \${ampm}\`;
    }

    function saveData() {
      localStorage.setItem(STORAGE_KEY_WORDS, JSON.stringify(words));
      localStorage.setItem(STORAGE_KEY_BOOKS, JSON.stringify(books));
    }

    function getNextId() {
      if (words.length === 0) return 1;
      const maxId = Math.max(...words.map(w => Number(w.id) || 0));
      return maxId + 1;
    }

    function insertTashkeel(sym) {
      const start = inpArabic.selectionStart || inpArabic.value.length;
      const end = inpArabic.selectionEnd || inpArabic.value.length;
      const txt = inpArabic.value;
      inpArabic.value = txt.substring(0, start) + sym + txt.substring(end);
      inpArabic.focus();
      inpArabic.setSelectionRange(start + sym.length, start + sym.length);
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    // 1. الدالة المخصصة لتحديث واجهة الكتب بالكامل (القوائم المنسدلة وشارات الكتب)
    function updateBookUI() {
      const bookSelectEl = document.getElementById('bookSelect') || document.getElementById('inp-book');
      const filterBookEl = document.getElementById('filter-book');
      const booksListEl = document.getElementById('booksListContainer') || document.getElementById('books-badges-container');
      const countLabel = document.getElementById('books-count-label');

      if (countLabel) {
        countLabel.textContent = \`\${books.length} كتب\`;
      }

      // أ) إعادة بناء القائمة المنسدلة للكتب <select id="bookSelect">
      if (bookSelectEl) {
        const prevVal = bookSelectEl.value;
        bookSelectEl.innerHTML = '';
        books.forEach(b => {
          const opt = document.createElement('option');
          opt.value = b;
          opt.textContent = b;
          bookSelectEl.appendChild(opt);
        });
        if (books.includes(prevVal)) {
          bookSelectEl.value = prevVal;
        }
      }

      // تحديث قائمة فلترة الكتب إن وجدت
      if (filterBookEl) {
        const prevFilter = filterBookEl.value;
        filterBookEl.innerHTML = '<option value="">جميع الكتب</option>';
        books.forEach(b => {
          const opt = document.createElement('option');
          opt.value = b;
          opt.textContent = b;
          filterBookEl.appendChild(opt);
        });
        if (books.includes(prevFilter)) {
          filterBookEl.value = prevFilter;
        }
      }

      // ب) إعادة بناء القائمة المرئية لشارات الكتب <div id="booksListContainer">
      if (booksListEl) {
        booksListEl.innerHTML = '';
        books.forEach((b, index) => {
          const count = words ? words.filter(w => w.book === b).length : 0;
          const badge = document.createElement('div');
          badge.className = 'book-badge-item';
          badge.innerHTML = \`
            <span>\${escapeHtml(b)} (\${count})</span>
            <button type="button" class="btn-del-book" onclick="deleteBook(\${index})" title="حذف الكتاب" style="background: none; border: none; cursor: pointer; padding: 2px 5px; font-size: 0.85rem; line-height: 1;">❌</button>
          \`;
          booksListEl.appendChild(badge);
        });
      }
    }
    window.updateBookUI = updateBookUI;
    window.updateBookOptions = updateBookUI;
    window.renderBookBadges = updateBookUI;

    // 2. منطق إضافة كتاب جديد (addNewBook)
    function addNewBook() {
      const inpNewBookEl = document.getElementById('inp-new-book');
      if (!inpNewBookEl) return;
      const name = inpNewBookEl.value.trim();
      if (!name) return;

      if (books.includes(name)) {
        alert('هذا الكتاب مسجل مسبقاً!');
        return;
      }

      books.push(name);
      inpNewBookEl.value = '';
      saveData();
      updateBookUI();
      if (typeof renderTable === 'function') {
        renderTable();
      }
    }
    window.addNewBook = addNewBook;

    // 3. حذف كتاب محدد باستخدام books.splice(index, 1) وتحديث الواجهة فوراً مع التأكيد
    function deleteBook(indexOrName) {
      let targetIndex = -1;
      if (typeof indexOrName === 'number' && indexOrName >= 0 && indexOrName < books.length) {
        targetIndex = indexOrName;
      } else if (typeof indexOrName === 'string') {
        targetIndex = books.indexOf(indexOrName);
      } else {
        const num = Number(indexOrName);
        if (!isNaN(num) && num >= 0 && num < books.length) {
          targetIndex = num;
        }
      }
      if (targetIndex >= 0 && targetIndex < books.length) {
        const bookName = books[targetIndex];
        if (!confirm('هل أنت متأكد من حذف كتاب "' + bookName + '"؟')) {
          return;
        }
        books.splice(targetIndex, 1);
        saveData();
        updateBookUI();
        if (typeof renderTable === 'function') {
          renderTable();
        }
      }
    }
    window.deleteBook = deleteBook;

    // نطق صوتي للكلمة العربية
    function speakArabic(text) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar-SA';
        u.rate = 0.85;
        window.speechSynthesis.speak(u);
      }
    }

    // حذف مفردة فردية باستخدام words.splice(index, 1) وتحديث الجدول فوراً مع التأكيد
    function deleteWord(idOrIndex) {
      let targetIndex = -1;
      const num = Number(idOrIndex);
      targetIndex = words.findIndex(w => w.id === idOrIndex || w.id === num);
      if (targetIndex === -1 && typeof idOrIndex === 'number' && idOrIndex >= 0 && idOrIndex < words.length) {
        targetIndex = idOrIndex;
      }
      if (targetIndex >= 0 && targetIndex < words.length) {
        const wordObj = words[targetIndex];
        const wordText = wordObj && wordObj.arabic ? ('"' + wordObj.arabic + '"') : 'هذه الكلمة';
        if (!confirm('هل أنت متأكد من حذف ' + wordText + '؟')) {
          return;
        }
        words.splice(targetIndex, 1);
        saveData();
        renderTable();
        updateBookUI();
      }
    }
    window.deleteWord = deleteWord;

    // عرض الجدول المدمج
    function renderTable() {
      const q = (searchInput.value || '').trim().toLowerCase();
      const selectedBook = filterBook.value;
      const selectedType = filterType.value;

      const filtered = words.filter(w => {
        const matchSearch = !q ||
          String(w.id).includes(q) ||
          (w.arabic && w.arabic.toLowerCase().includes(q)) ||
          (w.kurdish && w.kurdish.toLowerCase().includes(q)) ||
          (w.book && w.book.toLowerCase().includes(q)) ||
          (w.type && w.type.toLowerCase().includes(q)) ||
          (w.dateTime && w.dateTime.toLowerCase().includes(q));

        const matchBook = !selectedBook || w.book === selectedBook;
        const matchType = !selectedType || w.type === selectedType;

        return matchSearch && matchBook && matchType;
      });

      tableBody.innerHTML = '';

      if (filtered.length === 0) {
        tableBody.innerHTML = \`
          <tr>
            <td colspan="7" style="text-align: center; padding: 24px; color: #94a3b8;">
              لا توجد مفردات مطابقة للبحث
            </td>
          </tr>
        \`;
      } else {
        filtered.forEach(w => {
          const index = words.indexOf(w);
          const tr = document.createElement('tr');
          const typeClass = w.type === 'لهجة عراقية' ? 'tag-iraqi' : 'tag-fusha';
          const dt = w.dateTime || (w.dateAdded ? \`\${w.dateAdded} --:--\` : '-');

          tr.innerHTML = \`
            <td class="col-id">#\${w.id}</td>
            <td class="col-arabic" title="\${escapeHtml(w.arabic)}">
              <div style="display: flex; align-items: center; gap: 4px;">
                <span>\${escapeHtml(w.arabic)}</span>
                <button type="button" class="action-icon-btn btn-voice" onclick="speakArabic('\${(w.arabic || '').replace(/'/g, "\\\\'")}')" title="استمع للنطق">🔊</button>
              </div>
            </td>
            <td class="col-kurdish" title="\${escapeHtml(w.kurdish)}">\${escapeHtml(w.kurdish)}</td>
            <td class="col-book" title="\${escapeHtml(w.book)}">
              <span class="tag-book-name">\${escapeHtml(w.book)}</span>
            </td>
            <td class="col-type">
              <span class="tag-badge \${typeClass}">\${escapeHtml(w.type)}</span>
            </td>
            <td class="col-datetime">\${dt}</td>
            <td class="col-actions">
              <button type="button" class="action-icon-btn btn-delete" onclick="deleteWord(\${w.id})" title="حذف الكلمة">
                حذف
              </button>
            </td>
          \`;
          tableBody.appendChild(tr);
        });
      }

      statTotal.textContent = words.length;
      statFiltered.textContent = filtered.length;
    }

    // تفريغ كافة المفردات
    btnBulkDelete.onclick = () => {
      if (words.length === 0) {
        alert('الجدول فارغ بالفعل!');
        return;
      }
      if (!confirm('هل أنت متأكد من حذف جميع الكلمات من الجدول؟ لا يمكن التراجع عن هذا الإجراء.')) {
        return;
      }
      words = [];
      saveData();
      renderTable();
      updateBookUI();
      inpId.value = 1;
    };

    // إضافة مفردة جديدة
    addWordForm.onsubmit = (e) => {
      e.preventDefault();
      const newId = Number(inpId.value) || getNextId();
      const currentStamp = getCurrentDateTime();

      const newWord = {
        id: newId,
        arabic: inpArabic.value.trim(),
        kurdish: inpKurdish.value.trim(),
        book: (inpBook && inpBook.value) || books[0] || 'عام',
        type: inpType.value,
        dateTime: currentStamp,
        dateAdded: currentStamp.split(' ')[0]
      };

      const existingIndex = words.findIndex(w => Number(w.id) === newId);
      if (existingIndex !== -1) {
        words[existingIndex] = newWord;
      } else {
        words.unshift(newWord);
      }

      saveData();
      renderTable();
      updateBookUI();

      inpArabic.value = '';
      inpKurdish.value = '';
      inpId.value = getNextId();
      inpArabic.focus();
    };

    // إضافة كتاب جديد
    btnAddBook.onclick = addNewBook;

    // تصدير ملف إكسل CSV مع دعم UTF-8
    btnExportCsv.onclick = () => {
      if (words.length === 0) {
        alert('لا توجد بيانات لتصديرها!');
        return;
      }
      let csv = '\\uFEFF';
      csv += 'الرقم,الكلمة العربية,المعنى بالكردي,اسم الكتاب,نوع اللغة,تاريخ ووقت الإضافة\\n';

      words.forEach(w => {
        const row = [
          w.id,
          \`"\${(w.arabic || '').replace(/"/g, '""')}"\`,
          \`"\${(w.kurdish || '').replace(/"/g, '""')}"\`,
          \`"\${(w.book || '').replace(/"/g, '""')}"\`,
          \`"\${(w.type || '').replace(/"/g, '""')}"\`,
          \`"\${w.dateTime || ''}"\`
        ].join(',');
        csv += row + '\\n';
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = \`arabic_kurdish_vocabulary_\${new Date().toISOString().split('T')[0]}.csv\`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    // پاشەکەوتکردن بە فایلی JSON
    const btnBackupJson = document.getElementById('btn-backup-json');
    if (btnBackupJson) {
      btnBackupJson.onclick = () => {
        if (words.length === 0) {
          alert('هیچ داتایەک نییە بۆ پاشەکەوتکردن!');
          return;
        }
        const backupObj = {
          appName: 'arabic_kurdish_vocabulary',
          exportedAt: new Date().toISOString(),
          books,
          words
        };
        const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'vocab_backup_' + new Date().toISOString().split('T')[0] + '.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };
    }

    // گەڕاندنەوە لە فایلی JSON
    const btnRestoreJson = document.getElementById('btn-restore-json');
    const fileRestoreInput = document.getElementById('file-restore-input');
    if (btnRestoreJson && fileRestoreInput) {
      btnRestoreJson.onclick = () => fileRestoreInput.click();
      fileRestoreInput.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const parsed = JSON.parse(event.target.result);
            if (Array.isArray(parsed)) {
              words = parsed;
              saveData();
              renderTable();
              updateBookUI();
              alert('داتاکان بە سەرکەوتوویی گەڕێنرانەوە! (' + parsed.length + ' وشە)');
            } else if (parsed && Array.isArray(parsed.words)) {
              words = parsed.words;
              if (Array.isArray(parsed.books) && parsed.books.length > 0) {
                books = parsed.books;
              }
              saveData();
              renderTable();
              updateBookUI();
              alert('داتاکان بە سەرکەوتوویی گەڕێنرانەوە! (' + parsed.words.length + ' وشە)');
            } else {
              alert('فایلی هەڵبژێردراو نادروستە!');
            }
          } catch (err) {
            alert('هەڵەیەک ڕوویدا لە کاتی خوێندنەوەی فایلەکەدا!');
          }
          fileRestoreInput.value = '';
        };
        reader.readAsText(file);
      };
    }

    // ربط أحداث البحث والتصفية
    searchInput.oninput = renderTable;
    filterBook.onchange = renderTable;
    filterType.onchange = renderTable;

    window.speakArabic = speakArabic;
    window.insertTashkeel = insertTashkeel;
    window.deleteBook = deleteBook;
    window.deleteWord = deleteWord;
    window.addNewBook = addNewBook;
    window.updateBookUI = updateBookUI;

    inpId.value = getNextId();
    updateBookUI();
    renderTable();
  </script>
</body>
</html>`;
}
