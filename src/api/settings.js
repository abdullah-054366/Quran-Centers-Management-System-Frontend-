import { api } from "./axiosClient";

const centerParams = (centerId) => (centerId ? { params: { centerId } } : undefined);

export const getProfile = async () => (await api.get("/Account/me")).data;
export const updateProfile = async (payload) => (await api.put("/Account/me", payload)).data;
export const changePassword = async (payload) =>
  (await api.post("/Account/change-password", payload)).data;
export const logoutEverywhere = async () => (await api.post("/Account/logout-all")).data;

export const getCenterSettings = async (centerId) =>
  (await api.get("/Settings/center", centerParams(centerId))).data;
export const updateCenterSettings = async (payload, centerId) =>
  (await api.put("/Settings/center", payload, centerParams(centerId))).data;
export const setSelfRegistration = async (codeEnabled, centerId) =>
  (await api.put("/Settings/center/self-registration", { codeEnabled }, centerParams(centerId))).data;
export const regenerateMyCenterCode = async (centerId) =>
  (await api.post("/Settings/center/regenerate-code", null, centerParams(centerId))).data;

export const getSystemStatus = async () => (await api.get("/Settings/system")).data;

// صحّة النظام وحدها: بلا عدّادات الجداول، فهي رخيصة ويجوز استدعاؤها دورياً.
// getSystemStatus الكاملة تُستدعى مرة واحدة في صفحة الإعدادات لا في حلقة.
export const getSystemHealth = async () => (await api.get("/Settings/health")).data;

// نسخة احتياطية فورية: ملف .sql.gz يُنشئه الخادم ويُرسله في الاستجابة.
// المهلة أطول بكثير من الافتراضية (15 ثانية) لأن pg_dump قد يطول على قاعدة كبيرة.
export const downloadBackup = async () => {
  try {
    const response = await api.get("/Backup/download", {
      responseType: "blob",
      timeout: 600000,
    });
    const disposition = response.headers?.["content-disposition"] ?? "";
    const match = /filename\*?=(?:UTF-8'')?"?([^;"]+)"?/i.exec(disposition);
    const name = match
      ? decodeURIComponent(match[1].trim())
      : `halaqa_db_${new Date().toISOString().slice(0, 10)}.sql.gz`;
    return { blob: response.data, name };
  } catch (error) {
    // مع responseType: blob تأتي رسالة الخطأ Blob لا نصاً، فنقرأها ليظهر السبب الحقيقي.
    const data = error?.response?.data;
    if (data instanceof Blob) {
      const text = await data.text().catch(() => "");
      if (text) {
        try {
          error.response.data = JSON.parse(text);
        } catch {
          error.response.data = text;
        }
      }
    }
    throw error;
  }
};

// إعدادات المنصّة (التقويم). يقرؤها كل مسجَّل، ويضبطها مدير المنصّة وحده.
export const getPlatformSettings = async () => (await api.get("/Settings/platform")).data;
export const updatePlatformSettings = async (payload) =>
  (await api.put("/Settings/platform", payload)).data;

// محو كل بيانات المنصّة. لا رجعة فيه؛ الخادم يطلب عبارة التأكيد وكلمة المرور.
export const wipeAllData = async (confirm, password) =>
  (await api.post("/Maintenance/wipe", { confirm, password })).data;
