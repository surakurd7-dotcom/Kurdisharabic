import React, { useState } from 'react';
import { Smartphone, Download, Share2, X, PlusSquare, MoreVertical, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // If already running standalone on home screen
  if (isInstalled) {
    return (
      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2 py-0.5 rounded-md">
        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
        <span>ئەپی سەربەخۆ</span>
      </span>
    );
  }

  const handleButtonClick = async () => {
    if (isInstallable) {
      const installed = await install();
      if (!installed) {
        setShowGuideModal(true);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        onClick={handleButtonClick}
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-lg bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-md shadow-emerald-950/40 active:scale-95 transition-all cursor-pointer"
        title="دابەزاندنی بەرنامەکە وەک ئەپێکی سەربەخۆ لەسەر شاشەی مۆبایل یان کۆمپیوتەر"
      >
        <Smartphone className="w-3.5 h-3.5" />
        <span className="hidden xs:inline">دانانی لەسەر شاشە</span>
        <span className="xs:hidden">ئەپ</span>
      </button>

      {/* Installation Guide Modal (iOS & Android) */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-sm p-4 shadow-2xl text-slate-100 flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-950/70 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-extrabold text-white">
                  دانانی ئەپ لەسەر شاشەی سەرەکی
                </h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              دەتوانیت ئەم فەرهەنگە وەک <strong>ئەپێکی سەربەخۆ</strong> دابنێیت لەسەر شاشەی مۆبایلەکەت بۆ ئەوەی بێ کردنەوەی وێبگەڕ بە یەک کلیک بێتە سەر شاشە:
            </p>

            {isIOS ? (
              /* iOS Safari Instructions */
              <div className="bg-[#070b14] border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5 text-xs">
                <span className="font-bold text-sky-400 flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-sky-400" />
                  ڕێنمایی بۆ ئایفۆن (iOS Safari):
                </span>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                  <li>
                    لە خوارەوەی وێبگەڕی Safari کلیک لە دوگمەی <strong>هاوبەشکردن (Share <Share2 className="w-3 h-3 inline text-sky-400" />)</strong> بکە.
                  </li>
                  <li>
                    لە لیستەکەدا بگەڕێ و کلیک لە <strong>Add to Home Screen <PlusSquare className="w-3 h-3 inline text-sky-400" /></strong> (زیادکردن بۆ سەر شاشە) بکە.
                  </li>
                  <li>
                    لە گۆشەی سەرەوە کلیک لە <strong>Add</strong> بکە؛ ئایکۆنی ئەپەکە دەچێتە سەر شاشەی سەرەکی.
                  </li>
                </ol>
              </div>
            ) : (
              /* Android / Chrome Instructions */
              <div className="bg-[#070b14] border border-slate-800 rounded-xl p-3 flex flex-col gap-2.5 text-xs">
                <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <MoreVertical className="w-4 h-4 text-emerald-400" />
                  ڕێنمایی بۆ ئەندرۆید و کۆمپیوتەر (Chrome):
                </span>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                  <li>
                    کلیک لە سێ خاڵەکەی سەرەوەی وێبگەڕ <strong className="text-emerald-400">(⋮)</strong> بکە.
                  </li>
                  <li>
                    هەڵبژاردنی <strong>Install app</strong> یان <strong>Add to Home Screen</strong> (زیادکردن بۆ شاشەی سەرەکی).
                  </li>
                  <li>
                    پشتڕاستی بکەرەوە و لەمەودوا وەک ئەپێکی خێرای تەواو سەربەخۆ کاردەکات.
                  </li>
                </ol>
              </div>
            )}

            <button
              onClick={() => setShowGuideModal(false)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 rounded-xl text-xs transition-colors cursor-pointer mt-1"
            >
              تێگەیشتم
            </button>
          </div>
        </div>
      )}
    </>
  );
};
