import { api } from "./axiosClient";

const STUDENTS_ENDPOINT = "/Students";

export const getStudents = async () => {
  try {
    const response = await api.get(`${STUDENTS_ENDPOINT}/All`);
    return response.data;
  } catch (error) {
    console.error("Error fetching students:", error);
    throw error;
  }
};

export const getStudentById = async (studentId) => {
  try {
    const response = await api.get(`${STUDENTS_ENDPOINT}/${studentId}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching student:", error);
    throw error;
  }
};

// إضافة طالب من المعلّم أو مسؤول المركز. المركز يُشتقّ في الخادم من الحلقة.
export const createStudent = async (student) => {
  const response = await api.post(STUDENTS_ENDPOINT, student);
  return response.data;
};
