import { useState } from "react";
import { Check, Copy, KeyRound, X } from "lucide-react";
import { resetUserPassword } from "../../api/users";
import { getErrorMessage } from "../../api/axiosClient";
import { fieldClass, ghostBtn, primaryBtn } from "../AdminUi";

// كلمة مرور مبدئية يسلّمها المسؤول باليد؛ لا تُحفظ ولا تُعرض مرة أخرى.
const generatePassword = () => {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 10 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
};

export default function ResetPasswordDialog({ userId, name, onClose }) {
  const [password, setPassword] = useState(generatePassword);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (saving || password.length < 8) return;
    setSaving(true);
    setError("");
    try {
      await resetUserPassword(userId, password);
      // لا نغلق فوراً: كلمة المرور لا تظهر مرة أخرى، فلا بد أن تُنسخ أولاً.
      setDone(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("تعذّر النسخ. انسخ كلمة المرور يدوياً.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
            <KeyRound size={18} className="text-emerald-700" />
            كلمة مرور جديدة
          </h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <p className="mb-3 text-sm text-slate-600">
          الحساب: <b className="text-slate-800">{name}</b>
        </p>

        {done ? (
          <>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="mb-2 text-sm font-bold text-amber-900">
                سلّمها الآن — لن تظهر مرة أخرى، وجلسات الحساب الأخرى انتهت.
              </p>
              <p dir="ltr" className="text-left font-mono text-base font-bold text-slate-800">{password}</p>
              <button type="button" onClick={copy} className={`${ghostBtn} mt-3 inline-flex items-center gap-2 border border-amber-300`}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "تم النسخ" : "نسخ"}
              </button>
            </div>
            {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <button type="button" onClick={onClose} className={`${primaryBtn} mt-4 w-full`}>تم</button>
          </>
        ) : (
          <>
            <label className="block text-sm font-semibold text-slate-700">
              كلمة المرور
              <div className="mt-1.5 flex gap-2">
                <input
                  dir="ltr"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                  className={`${fieldClass} mt-0 text-left font-mono`}
                />
                <button type="button" onClick={() => setPassword(generatePassword())} className={`${ghostBtn} shrink-0 border border-slate-200`}>
                  توليد
                </button>
              </div>
            </label>

            {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

            <div className="mt-4 flex gap-2">
              <button type="submit" disabled={saving || password.length < 8} className={`${primaryBtn} flex-1`}>
                {saving ? "جارٍ الحفظ..." : "إعادة التعيين"}
              </button>
              <button type="button" onClick={onClose} className={`${ghostBtn} border border-slate-200`}>إلغاء</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
