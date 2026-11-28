import { useEffect, useState } from "react";
import { Check, Copy, UserPlus, X } from "lucide-react";
import { createStudent } from "../../api/students";
import { getHalaqas } from "../../api/halaqa";
import { getErrorMessage } from "../../api/axiosClient";
import { fieldClass, ghostBtn, primaryBtn } from "../AdminUi";

// كلمة مرور مبدئية يسلّمها المعلّم لوليّ الأمر؛ لا تُحفظ ولا تُعرض مرة أخرى.
const generatePassword = () => {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 10 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
};

const asList = (data) => (Array.isArray(data) ? data : data?.data ?? []);

function Field({ label, hint, children }) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-400">{hint}</span>}
    </label>
  );
}

export default function AddStudentModal({ onClose, onCreated }) {
  const [halaqat, setHalaqat] = useState([]);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    halaqaId: "",
    password: generatePassword(),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    getHalaqas()
      .then((data) => {
        if (!alive) return;
        const list = asList(data).filter((item) => item.isActive !== false);
        setHalaqat(list);
        if (list.length === 1) {
          setForm((current) => ({ ...current, halaqaId: String(list[0].halaqaId ?? list[0].id) }));
        }
      })
      .catch(() => alive && setError("تعذّر تحميل الحلقات."));
    return () => { alive = false; };
  }, []);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const invalid =
    !form.firstName.trim() || !form.email.trim() || !form.halaqaId || form.password.length < 8;

  const submit = async (event) => {
    event.preventDefault();
    if (invalid || saving) return;
    setSaving(true);
    setError("");
    try {
      const student = await createStudent({
        halaqaId: Number(form.halaqaId),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        password: form.password,
        isActive: true,
      });
      // لا نغلق فوراً: كلمة المرور لا تظهر مرة أخرى، فلا بد أن تُنسخ أولاً.
      setCreated({ ...student, password: form.password });
      onCreated?.();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const copyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(`${created.email}\n${created.password}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("تعذّر النسخ. انسخ البيانات يدوياً.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
            <UserPlus size={19} className="text-emerald-700" />
            {created ? "تم إنشاء الطالب" : "إضافة طالب"}
          </h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        {created ? (
          <div className="space-y-4">
            <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
              أُضيف <b>{[created.firstName, created.lastName].filter(Boolean).join(" ")}</b> إلى الحلقة.
            </p>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="mb-3 text-sm font-bold text-amber-900">
                سلّم هذه البيانات لوليّ الأمر الآن — كلمة المرور لن تظهر مرة أخرى.
              </p>
              <dl className="space-y-1.5 text-sm" dir="ltr">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-mono font-bold text-slate-800">{created.email}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Password</dt>
                  <dd className="font-mono font-bold text-slate-800">{created.password}</dd>
                </div>
              </dl>
              <button type="button" onClick={copyCredentials} className={`${ghostBtn} mt-3 inline-flex items-center gap-2 border border-amber-300`}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "تم النسخ" : "نسخ البيانات"}
              </button>
            </div>
            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <button type="button" onClick={onClose} className={`${primaryBtn} w-full`}>تم</button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field label="الاسم الأول">
                <input name="firstName" value={form.firstName} onChange={update} className={fieldClass} required />
              </Field>
              <Field label="اسم العائلة">
                <input name="lastName" value={form.lastName} onChange={update} className={fieldClass} />
              </Field>
            </div>

            <Field label="الحلقة">
              <select name="halaqaId" value={form.halaqaId} onChange={update} className={fieldClass} required>
                <option value="">اختر الحلقة</option>
                {halaqat.map((halaqa) => (
                  <option key={halaqa.halaqaId ?? halaqa.id} value={halaqa.halaqaId ?? halaqa.id}>
                    {halaqa.halaqaName ?? halaqa.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="البريد الإلكتروني" hint="يُستخدم للدخول. للطفل: بريد وليّ الأمر.">
              <input name="email" type="email" dir="ltr" value={form.email} onChange={update} className={`${fieldClass} text-left`} required />
            </Field>

            <Field label="جهة التواصل" hint="جوّال وليّ الأمر للطفل، أو جوّال الطالب نفسه للكبير.">
              <input name="phoneNumber" dir="ltr" value={form.phoneNumber} onChange={update} className={`${fieldClass} text-left`} />
            </Field>

            <Field label="كلمة المرور المبدئية" hint="تُعرض مرة واحدة بعد الحفظ، فسلّمها لوليّ الأمر.">
              <div className="flex gap-2">
                <input name="password" dir="ltr" value={form.password} onChange={update} className={`${fieldClass} text-left font-mono`} minLength={8} required />
                <button type="button" onClick={() => setForm((c) => ({ ...c, password: generatePassword() }))} className={`${ghostBtn} shrink-0 border border-slate-200`}>
                  توليد
                </button>
              </div>
            </Field>

            {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={invalid || saving} className={`${primaryBtn} flex-1`}>
                {saving ? "جارٍ الحفظ..." : "إضافة الطالب"}
              </button>
              <button type="button" onClick={onClose} className={`${ghostBtn} border border-slate-200`}>إلغاء</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
