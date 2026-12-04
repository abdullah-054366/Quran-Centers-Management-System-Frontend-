import { getStudentById } from "./students";

/** أيام افتراضية (0 = الأحد ... 6 = السبت): السبت إلى الخميس — لطالب بلا حلقة. */
export const DEFAULT_STUDY_DAYS = [6, 0, 1, 2, 3, 4];

/** أيام انعقاد حلقة الطالب الحالية (halaqaDays)، وإلا الافتراضية. */
export function studyDaysOf(student) {
  const days = String(student?.halaqaDays ?? student?.HalaqaDays ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number)
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return days.length ? days : DEFAULT_STUDY_DAYS;
}

/** أيام دراسة طالب محدد من حلقته؛ عند تعذّر الجلب نرجع الافتراضية بدل كسر الصفحة. */
export async function getStudyDays(studentId) {
  if (!studentId) return DEFAULT_STUDY_DAYS;
  try {
    return studyDaysOf(await getStudentById(studentId));
  } catch {
    return DEFAULT_STUDY_DAYS;
  }
}
