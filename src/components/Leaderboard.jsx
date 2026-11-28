import { useEffect, useState } from "react";
import { Award, Medal, Trophy } from "lucide-react";
import { getLeaderboard } from "../api/leaderboard";
import { apiErrorMessage } from "../lib/apiError";

const PERIODS = [
  { id: "currentWeek", label: "هذا الأسبوع" },
  { id: "lastWeek", label: "الأسبوع الماضي" },
  { id: "lastMonth", label: "الشهر الماضي" },
];

// الثلاثة الأوائل لهم أيقونة؛ الرابع والخامس رقم عادي حتى لا يفقد التمييز معناه.
const RANKS = [
  { icon: Trophy, tone: "bg-amber-50 text-amber-700" },
  { icon: Medal, tone: "bg-slate-100 text-slate-600" },
  { icon: Award, tone: "bg-orange-50 text-orange-700" },
];

function Row({ entry }) {
  const badge = RANKS[entry.rank - 1];
  const Icon = badge?.icon;

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${badge?.tone ?? "bg-slate-50 text-slate-400"}`}>
        {Icon ? <Icon size={16} /> : entry.rank}
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-slate-800">{entry.name}</p>
        <p className="text-xs text-slate-500">
          {entry.pages > 0 ? `${entry.pages} صفحة` : "بلا تسميع"}
          {entry.sessionDays > 0 ? ` · حضر ${entry.attendedDays} من ${entry.sessionDays}` : ""}
        </p>
      </div>

      <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-extrabold text-emerald-800">
        {entry.score}
      </span>
    </li>
  );
}

function Board({ board, showHalaqaName }) {
  return (
    <div>
      {showHalaqaName && (
        <p className="mb-1 text-sm font-extrabold text-slate-700">{board.halaqaName}</p>
      )}
      {board.top.length === 0 ? (
        <p className="py-3 text-sm text-slate-400">{board.notice || "لا نشاط مسجّل في هذه الفترة."}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {board.top.map((entry) => (
            <Row key={entry.studentId} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Leaderboard() {
  const [period, setPeriod] = useState("lastWeek");
  const [boards, setBoards] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setBoards(null);
    setError("");
    getLeaderboard(period)
      .then((data) => alive && setBoards(data))
      .catch((err) => alive && setError(apiErrorMessage(err, "تعذّر تحميل قائمة المتميّزين.")));
    return () => { alive = false; };
  }, [period]);

  // المركز الذي أطفأ اللوحة يرجع قائمة فارغة: لا نعرض بطاقة فارغة.
  if (!error && boards?.length === 0) return null;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-800">
          <Trophy size={18} className="text-amber-600" />
          المتميّزون
        </h2>

        <div className="flex gap-1 rounded-xl bg-slate-50 p-1">
          {PERIODS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                period === item.id ? "bg-white text-emerald-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!error && !boards && <p className="py-4 text-sm text-slate-400">جارٍ التحميل…</p>}

      {boards && boards.length > 0 && (
        <div className={boards.length > 1 ? "space-y-5" : ""}>
          {boards.map((board) => (
            <Board key={board.halaqaId} board={board} showHalaqaName={boards.length > 1} />
          ))}
        </div>
      )}
    </section>
  );
}
