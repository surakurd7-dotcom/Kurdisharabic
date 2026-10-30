import { WordItem } from './types';

export const INITIAL_BOOKS: string[] = [
  'العربية بين يديك',
  'قاموس اللهجة العراقية',
  'محادثات يومية',
  'رياض الصالحين',
  'النحو الواضح'
];

export const LANGUAGE_TYPES: string[] = [
  'فصيحة',
  'لهجة عراقية'
];

export const INITIAL_WORDS: WordItem[] = [
  {
    id: 1,
    arabic: 'السَّفَر',
    kurdish: 'گەشت، سەفەر کردن',
    book: 'العربية بين يديك',
    type: 'فصيحة',
    notes: 'السَّفَرُ يُسْفِرُ عَنْ أَخْلاقِ الرِّجَالِ',
    isFavorite: true,
    dateAdded: '2026-09-20',
    dateTime: '2026-09-20 09:15 ص'
  },
  {
    id: 2,
    arabic: 'شْكُو مَاكُو؟',
    kurdish: 'چ باسە؟ چی هەیە چی نییە؟',
    book: 'قاموس اللهجة العراقية',
    type: 'لهجة عراقية',
    notes: 'تعبير عراقي شهير للسؤال عن الأخبار والأحوال',
    isFavorite: true,
    dateAdded: '2026-09-21',
    dateTime: '2026-09-21 11:40 ص'
  },
  {
    id: 3,
    arabic: 'يَسْتَيْقِظُ',
    kurdish: 'لە خەو هەڵدەستێت، بەئاگا دێتەوە',
    book: 'العربية بين يديك',
    type: 'فصيحة',
    notes: 'يَسْتَيْقِظُ الطَّالِبُ مُبَكِّرًا لِصَلاةِ الفَجْرِ',
    isFavorite: false,
    dateAdded: '2026-09-22',
    dateTime: '2026-09-22 06:10 ص'
  },
  {
    id: 4,
    arabic: 'خُوشْ',
    kurdish: 'باش، چاک، بەکەڵک',
    book: 'قاموس اللهجة العراقية',
    type: 'لهجة عراقية',
    notes: 'تستخدم بمعنى طيب أو ممتاز (مثل: خوش ولد)',
    isFavorite: true,
    dateAdded: '2026-09-23',
    dateTime: '2026-09-23 03:25 م'
  },
  {
    id: 5,
    arabic: 'هَسَّه',
    kurdish: 'ئێستا، لەم کاتەدا',
    book: 'محادثات يومية',
    type: 'لهجة عراقية',
    notes: 'بمعنى الآن في اللهجة العراقية',
    isFavorite: false,
    dateAdded: '2026-09-24',
    dateTime: '2026-09-24 01:10 م'
  },
  {
    id: 6,
    arabic: 'شْلُونَك؟',
    kurdish: 'چۆنیت؟ چۆنیەتی؟',
    book: 'محادثات يومية',
    type: 'لهجة عراقية',
    notes: 'أصلها: ما هو لونك؟ وتستخدم للسؤال عن الحال والصحة',
    isFavorite: true,
    dateAdded: '2026-09-25',
    dateTime: '2026-09-25 04:50 م'
  },
  {
    id: 7,
    arabic: 'الصَّبْر',
    kurdish: 'ئارامگری، خۆڕاگری',
    book: 'رياض الصالحين',
    type: 'فصيحة',
    notes: 'الصَّبْرُ مِفْتَاحُ الفَرَجِ',
    isFavorite: true,
    dateAdded: '2026-09-26',
    dateTime: '2026-09-26 08:30 ص'
  },
  {
    id: 8,
    arabic: 'فَدْ شِي',
    kurdish: 'شتێک، شتێکی تایبەت و جوان',
    book: 'قاموس اللهجة العراقية',
    type: 'لهجة عراقية',
    notes: 'بمعنى شيء مميز أو فريد من نوعه',
    isFavorite: false,
    dateAdded: '2026-09-27',
    dateTime: '2026-09-27 07:15 م'
  },
  {
    id: 9,
    arabic: 'التَّفَاؤُل',
    kurdish: 'گەشبینی و هیواداری',
    book: 'العربية بين يديك',
    type: 'فصيحة',
    notes: 'التَّفَاؤُلُ يَجْلِبُ النَّجَاحَ وَالطَّمَأْنِينَةَ',
    isFavorite: false,
    dateAdded: '2026-09-28',
    dateTime: '2026-09-28 10:05 ص'
  },
  {
    id: 10,
    arabic: 'بَاعِدْ وَكِتْ',
    kurdish: 'هێشتا زووە، کاتی ماوە',
    book: 'محادثات يومية',
    type: 'لهجة عراقية',
    notes: 'تقال عندما يكون الوقت مبكراً',
    isFavorite: false,
    dateAdded: '2026-09-29',
    dateTime: '2026-09-29 02:40 م'
  }
];
