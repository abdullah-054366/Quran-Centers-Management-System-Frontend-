import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Printer } from "lucide-react";
import { getCenterReport, getHalaqaReport } from "../api/reports";
import { getHalaqas } from "../api/halaqa";
import { getPlatformSettings } from "../api/settings";
import { getErrorMessage } from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { periodLabel, periodRange, shiftAnchor, toKey } from "../lib/calendar";
import { buildXlsxBlob, downloadBlob } from "../lib/xlsx";
import { ghostBtn, primaryBtn } from "../components/AdminUi";

const PERIODS = [
  { id: "week", label: "أسبوعي" },
  { id: "month", label: "شهري" },
  { id: "year", label: "سنوي" },
];

const CENTER_SCOPE = "center";
const asList = (data) => (Array.isArray(data) ? data : data?.data ?? []);
const todayKey = () => toKey(new Date());

function Cell({ children, head, numeric, colSpan }) {
  const Tag = head ? "th" : "td";
  return (
    <Tag
      colSpan={colSpan}
      className={`border border-slate-200 px-3 py-2 ${head ? "bg-slate-50 font-bold" : ""} ${numeric ? "text-center tabular-nums" : ""}`}
    >
      {children}
    </Tag>
  );
}

export default function ReportsPage() {
  const { role } = useAuth();
  const isCenterAdmin = role === "CenterAdmin";

  const [calendar, setCalendar] = useState("gregorian");
  const [halaqat, setHalaqat] = useState([]);
  const [scope, setScope] = useState("");
  const [period, setPeriod] = useState("month");
  const [anchor, setAnchor] = useState(todayKey);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const range = useMemo(() => periodRange(period, anchor, calendar), [period, anchor, calendar]);
  const label = useMemo(() => periodLabel(period, range, calendar), [period, range, calendar]);
  const isCenter = scope === CENTER_SCOPE;
  // معلّم بحلقة واحدة لا يملك ما يختار، فالقائمة تُخفى ويُختار نطاقه وحده.
  const scopeOptions = useMemo(
    () => [
      ...(isCenterAdmin ? [{ value: CENTER_SCOPE, label: "المركز كاملاً (كل الحلقات)" }] : []),
      ...halaqat.map((halaqa) => ({ value: String(halaqa.halaqaId), label: halaqa.halaqaName })),
    ],
    [isCenterAdmin, halaqat],
  );
  const onlyScope = scopeOptions.length === 1 ? scopeOptions[0] : null;

  useEffect(() => {
    getPlatformSettings()
      .then((data) => setCalendar(data?.calendar === "hijri" ? "hijri" : "gregorian"))
      .catch(() => setCalendar("gregorian"));
  }, []);

  useEffect(() => {
    getHalaqas()
      .then((data) => {
        const list = asList(data).filter((item) => item.isActive !== false);
        setHalaqat(list);
        setScope((current) => current || (isCenterAdmin ? CENTER_SCOPE : String(list[0]?.halaqaId ?? "")));
      })
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [isCenterAdmin]);

  const load = useCallback(async () => {
    if (!scope) return;
    setLoading(true);
    setError("");
    try {
      setReport(isCenter
        ? await getCenterReport(range.from, range.to)
        : await getHalaqaReport(Number(scope), range.from, range.to));
    } catch (requestError) {
      setReport(null);
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [scope, isCenter, range.from, range.to]);

  // التقرير لا يُجلب تلقائياً عند كل تغيير: كل جلب يُسجَّل في التدقيق،
  // فلا نملأ السجل بتقارير لم يطلبها أحد.
  const title = isCenter
    ? `تقرير ${report?.centerName ?? "المركز"}`
    : `تقرير ${report?.halaqaName ?? "الحلقة"}`;

  const exportExcel = () => {
    if (!report) return;
    const head = isCenter
      ? ["الحلقة", "المعلم", "الطلاب", "أيام الانعقاد", "نسبة الحضور %", "صفحات الحفظ", "صفحات المراجعة"]
      : ["الطالب", "حاضر", "متأخر", "غائب", "مستأذن", "أيام الانعقاد", "نسبة الحضور %", "صفحات الحفظ", "صفحات المراجعة", "الجلسات"];

    const body = isCenter
      ? report.rows.map((row) => [row.halaqaName, row.teacherName ?? "—", row.students, row.sessionDays, row.attendanceRate, row.memorizationPages, row.reviewPages])
      : report.rows.map((row) => [row.name, row.present, row.late, row.absent, row.excused, row.sessionDays, row.attendanceRate, row.memorizationPages, row.reviewPages, row.sessions]);

    const totals = isCenter
      ? ["الإجمالي", "", report.totals.students, report.totals.sessionDays, report.totals.attendanceRate, report.totals.memorizationPages, report.totals.reviewPages]
      : ["الإجمالي", "", "", "", "", report.totals.sessionDays, report.totals.attendanceRate, report.totals.memorizationPages, report.totals.reviewPages, report.totals.sessions];

    const rows = [
      [{ v: title, b: true }],
      [{ v: label }],
      [],
      head.map((text) => ({ v: text, b: true })),
      ...body,
      totals.map((value) => ({ v: value, b: true })),
    ];

    downloadBlob(
      buildXlsxBlob({ sheetName: "التقرير", rows, colWidths: head.map((_, i) => (i === 0 ? 28 : 14)) }),
      `${title} ${label}.xlsx`,
    );
  };

  return (
    <main dir="rtl" className="mx-auto max-w-6xl space-y-5 p-4 md:p-8">
      <header className="print:hidden">
        <h1 className="text-xl font-extrabold text-slate-800">تصدير التقارير</h1>
        <p className="mt-1 text-sm text-slate-500">
          تقرير حضور وتسميع لحلقة أو للمركز كاملاً. اطبعه كـ PDF أو صدّره Excel.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm print:hidden sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto]">
          {onlyScope ? null : (
            <label className="block text-sm font-semibold text-slate-700">
              النطاق
              <select
                aria-label="النطاق"
                value={scope}
                onChange={(event) => { setScope(event.target.value); setReport(null); }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-700"
              >
                {scopeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          )}

          <div className="text-sm font-semibold text-slate-700">
            الفترة
            <div className="mt-1.5 flex gap-1 rounded-xl bg-slate-50 p-1">
              {PERIODS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setPeriod(item.id); setReport(null); }}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    period === item.id ? "bg-white text-emerald-800 shadow-sm" : "text-slate-500"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-sm font-semibold text-slate-700">
            المدة
            <div className="mt-1.5 flex items-center gap-1">
              <button type="button" onClick={() => { setAnchor(shiftAnchor(period, anchor, calendar, -1)); setReport(null); }} aria-label="السابق" className={`${ghostBtn} border border-slate-200 px-2`}>
                <ChevronRight size={16} />
              </button>
              <span className="min-w-44 rounded-xl bg-slate-50 px-3 py-2.5 text-center text-xs font-bold text-slate-700">{label}</span>
              <button type="button" onClick={() => { setAnchor(shiftAnchor(period, anchor, calendar, 1)); setReport(null); }} aria-label="التالي" className={`${ghostBtn} border border-slate-200 px-2`}>
                <ChevronLeft size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={load} disabled={loading || !scope} className={primaryBtn}>
            {loading ? "جارٍ التحضير..." : "عرض التقرير"}
          </button>
          {report && (
            <>
              <button type="button" onClick={() => window.print()} className={`${ghostBtn} inline-flex items-center gap-2 border border-slate-200`}>
                <Printer size={16} /> طباعة / PDF
              </button>
              <button type="button" onClick={exportExcel} className={`${ghostBtn} inline-flex items-center gap-2 border border-slate-200`}>
                <FileSpreadsheet size={16} /> تصدير Excel
              </button>
            </>
          )}
        </div>

        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      </section>

      {report && (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm print:border-0 print:p-0 print:shadow-none">
          <div className="mb-4 text-center">
            <h2 className="text-lg font-extrabold text-slate-800">{title}</h2>
            <p className="text-sm text-slate-500">{label}</p>
            {!isCenter && report.teacherName && (
              <p className="text-xs text-slate-400">المعلم: {report.teacherName} · {report.centerName}</p>
            )}
          </div>

          {report.rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">لا نشاط مسجّل في هذه الفترة.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm print-compact">
                <thead>
                  <tr>
                    {isCenter ? (
                      <>
                        <Cell head>الحلقة</Cell><Cell head>المعلم</Cell><Cell head>الطلاب</Cell>
                        <Cell head>أيام الانعقاد</Cell><Cell head>الحضور</Cell>
                        <Cell head>صفحات الحفظ</Cell><Cell head>صفحات المراجعة</Cell>
                      </>
                    ) : (
                      <>
                        <Cell head>الطالب</Cell><Cell head>حاضر</Cell><Cell head>متأخر</Cell>
                        <Cell head>غائب</Cell><Cell head>مستأذن</Cell><Cell head>الحضور</Cell>
                        <Cell head>صفحات الحفظ</Cell><Cell head>صفحات المراجعة</Cell><Cell head>الجلسات</Cell>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row) => (
                    <tr key={isCenter ? row.halaqaId : row.studentId}>
                      {isCenter ? (
                        <>
                          <Cell>{row.halaqaName}</Cell>
                          <Cell>{row.teacherName ?? "—"}</Cell>
                          <Cell numeric>{row.students}</Cell>
                          <Cell numeric>{row.sessionDays}</Cell>
                          <Cell numeric>{row.attendanceRate}%</Cell>
                          <Cell numeric>{row.memorizationPages}</Cell>
                          <Cell numeric>{row.reviewPages}</Cell>
                        </>
                      ) : (
                        <>
                          <Cell>{row.name}</Cell>
                          <Cell numeric>{row.present}</Cell>
                          <Cell numeric>{row.late}</Cell>
                          <Cell numeric>{row.absent}</Cell>
                          <Cell numeric>{row.excused}</Cell>
                          <Cell numeric>{row.attendanceRate}%</Cell>
                          <Cell numeric>{row.memorizationPages}</Cell>
                          <Cell numeric>{row.reviewPages}</Cell>
                          <Cell numeric>{row.sessions}</Cell>
                        </>
                      )}
                    </tr>
                  ))}
                  <tr className="font-extrabold">
                    {isCenter ? (
                      <>
                        <Cell head>الإجمالي</Cell><Cell head> </Cell>
                        <Cell head numeric>{report.totals.students}</Cell>
                        <Cell head numeric>{report.totals.sessionDays}</Cell>
                        <Cell head numeric>{report.totals.attendanceRate}%</Cell>
                        <Cell head numeric>{report.totals.memorizationPages}</Cell>
                        <Cell head numeric>{report.totals.reviewPages}</Cell>
                      </>
                    ) : (
                      <>
                        <Cell head>الإجمالي</Cell>
                        <Cell head numeric colSpan={4}> </Cell>
                        <Cell head numeric>{report.totals.attendanceRate}%</Cell>
                        <Cell head numeric>{report.totals.memorizationPages}</Cell>
                        <Cell head numeric>{report.totals.reviewPages}</Cell>
                        <Cell head numeric>{report.totals.sessions}</Cell>
                      </>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-center text-[11px] text-slate-400">
            نسبة الحضور محسوبة على أيام انعقاد الحلقة فعلاً، لا على أيام التقويم.
          </p>
        </section>
      )}
    </main>
  );
}
