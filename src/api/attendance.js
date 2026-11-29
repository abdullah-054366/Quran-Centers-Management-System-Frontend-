import { api } from "./axiosClient";

const ATTENDANCE_ENDPOINT = "/Attendance";

// params اختيارية: { halaqaId, from: "YYYY-MM-DD", to: "YYYY-MM-DD" }
export const getAttendance = async (params = {}) => {
  try {
    const response = await api.get(`${ATTENDANCE_ENDPOINT}/All`, { params });
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance:", error);
    throw error;
  }
};

export const getAttendanceHalaqas = async () => {
  try {
    const response = await api.get(`${ATTENDANCE_ENDPOINT}/Halaqas`);
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance halaqas:", error);
    throw error;
  }
};

export const getStudentsByHalaqa = async (halaqaId) => {
  try {
    const response = await api.get(`${ATTENDANCE_ENDPOINT}/Halaqas/${halaqaId}/Students`);
    return response.data;
  } catch (error) {
    console.error("Error fetching halaqa students:", error);
    throw error;
  }
};

// offDayReason: سبب التسجيل في يوم ليس من أيام الحلقة. يرفض الخادم بدونه،
// ويقيّده في سجل التدقيق معه.
export const saveAttendance = async (attendanceRecords, offDayReason) => {
  try {
    const response = await api.post(`${ATTENDANCE_ENDPOINT}/Bulk`, attendanceRecords, {
      params: offDayReason ? { offDayReason } : undefined,
    });
    return response.data;
  } catch (error) {
    console.error("Error saving attendance:", error);
    throw error;
  }
};
