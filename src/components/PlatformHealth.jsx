import { Activity, Cpu, Database, HardDrive, MemoryStick, RefreshCw } from "lucide-react";

const bytes = (n) => {
  if (n == null) return "—";
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} ك.ب`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} م.ب`;
  return `${(n / 1024 ** 3).toFixed(1)} ج.ب`;
};

const pct = (used, total) => (total > 0 ? Math.round((used / total) * 100) : null);

const TONES = {
  ok: { label: "سليم", chip: "bg-emerald-50 text-emerald-800", bar: "bg-emerald-600" },
  warn: { label: "انتباه", chip: "bg-amber-50 text-amber-800", bar: "bg-amber-500" },
  high: { label: "مضغوط", chip: "bg-rose-50 text-rose-700", bar: "bg-rose-600" },
  down: { label: "متوقف", chip: "bg-rose-100 text-rose-800", bar: "bg-rose-600" },
};

const levelOf = (value, warn, high) =>
  value == null ? null : value >= high ? "high" : value >= warn ? "warn" : "ok";

function Gauge({ icon: Icon, label, percent, detail, level }) {
  const tone = TONES[level] ?? TONES.ok;
  return (
    <div className="rounded-xl bg-slate-50 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Icon size={14} className="text-slate-400" />
          {label}
        </span>
        <span className="text-sm font-extrabold text-slate-800">{percent == null ? "—" : `${percent}%`}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, percent ?? 0)}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-slate-500">{detail}</p>
    </div>
  );
}

/** رسم أعمدة للطلبات دقيقة بدقيقة؛ الأحمر = أخطاء خادم في تلك الدقيقة. */
function RequestSpark({ points }) {
  if (!points?.length) return null;
  const max = Math.max(1, ...points.map((p) => p.count));
  return (
    <div className="flex h-16 items-end gap-[2px]" role="img" aria-label="حركة الطلبات في آخر 30 دقيقة">
      {points.map((point) => {
        const height = Math.max(point.count ? 6 : 2, (point.count / max) * 100);
        const failing = point.errors > 0;
        return (
          <div
            key={point.minutesAgo}
            title={`قبل ${point.minutesAgo} دقيقة · ${point.count} طلب${point.errors ? ` · ${point.errors} خطأ` : ""}`}
            className={`flex-1 rounded-sm ${failing ? "bg-rose-500" : point.count ? "bg-emerald-600" : "bg-slate-200"}`}
            style={{ height: `${height}%` }}
          />
        );
      })}
    </div>
  );
}

export default function PlatformHealth({ status, error, loading, onRefresh }) {
  if (error) {
    return (
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold text-slate-800">صحة النظام</h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
      </section>
    );
  }

  if (!status) {
    return (
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-400">جارٍ قراءة حالة النظام…</p>
      </section>
    );
  }

  const memUsed =
    status.hostMemoryTotalBytes != null && status.hostMemoryAvailableBytes != null
      ? status.hostMemoryTotalBytes - status.hostMemoryAvailableBytes
      : null;
  const memPercent = memUsed == null ? null : pct(memUsed, status.hostMemoryTotalBytes);

  const diskUsed =
    status.diskTotalBytes != null && status.diskFreeBytes != null
      ? status.diskTotalBytes - status.diskFreeBytes
      : null;
  const diskPercent = diskUsed == null ? null : pct(diskUsed, status.diskTotalBytes);

  // متوسط الحمل يُقارن بعدد الأنوية: 100% تعني أن الخادم مشغول تماماً.
  const cores = status.processorCount || 1;
  const loadPercent = status.loadAverage1 == null ? null : Math.round((status.loadAverage1 / cores) * 100);

  const requests = status.requests;
  const errorRate =
    requests && requests.requests > 0 ? Math.round((requests.serverErrors / requests.requests) * 100) : 0;

  const levels = [
    levelOf(memPercent, 80, 92),
    levelOf(diskPercent, 80, 92),
    levelOf(loadPercent, 80, 120),
    levelOf(status.databaseLatencyMs, 150, 500),
    levelOf(errorRate, 1, 5),
  ].filter(Boolean);

  const overall = !status.databaseOk
    ? "down"
    : levels.includes("high")
      ? "high"
      : levels.includes("warn")
        ? "warn"
        : "ok";
  const tone = TONES[overall];
  const hostUnavailable = memPercent == null && loadPercent == null;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-extrabold text-slate-800">صحة النظام</h2>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-3 py-1 font-bold ${tone.chip}`}>{tone.label}</span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="تحديث الآن"
              aria-label="تحديث حالة النظام"
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          )}
          <span className={`rounded-full px-3 py-1 font-semibold ${status.databaseOk ? "bg-slate-100 text-slate-600" : "bg-rose-50 text-rose-700"}`}>
            قاعدة البيانات {status.databaseOk ? "متصلة" : "غير متصلة"}
            {status.databaseLatencyMs != null && status.databaseOk ? ` · ${status.databaseLatencyMs} م.ث` : ""}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Activity size={14} className="text-slate-400" />
              سير الطلبات · آخر {requests?.windowMinutes ?? 30} دقيقة
            </span>
            <span className="text-sm font-extrabold text-slate-800">{requests?.requests ?? 0} طلب</span>
          </div>
          <RequestSpark points={requests?.perMinute} />
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
            <span>{requests?.requestsLastMinute ?? 0} في الدقيقة الأخيرة</span>
            <span>متوسط الاستجابة {requests?.averageLatencyMs == null ? "—" : `${requests.averageLatencyMs} م.ث`}</span>
            <span className={requests?.serverErrors ? "font-bold text-rose-600" : ""}>
              {requests?.serverErrors ?? 0} خطأ خادم
            </span>
            {requests?.clientErrors > 0 && <span>{requests.clientErrors} طلب مرفوض</span>}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {hostUnavailable ? (
            <p className="text-xs text-slate-500 sm:col-span-3">
              قراءات الجهاز تظهر على خادم لينكس فقط.
            </p>
          ) : (
            <>
              <Gauge
                icon={Cpu}
                label="الحمل"
                percent={loadPercent}
                level={levelOf(loadPercent, 80, 120)}
                detail={`${cores} نواة · ${status.loadAverage1?.toFixed(2) ?? "—"}`}
              />
              <Gauge
                icon={MemoryStick}
                label="الذاكرة"
                percent={memPercent}
                level={levelOf(memPercent, 80, 92)}
                detail={`${bytes(status.hostMemoryAvailableBytes)} متاحة`}
              />
              <Gauge
                icon={HardDrive}
                label="القرص"
                percent={diskPercent}
                level={levelOf(diskPercent, 80, 92)}
                detail={`${bytes(status.diskFreeBytes)} حرة`}
              />
            </>
          )}
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400">
        <Database size={12} />
        {status.databaseConnections != null
          ? `${status.databaseConnections} اتصال نشط بقاعدة البيانات من ${status.databaseMaxConnections ?? "؟"} · `
          : ""}
        يُحدَّث كل 7 دقائق · العدّاد يُصفَّر عند إعادة تشغيل الخادم
      </p>
    </section>
  );
}
