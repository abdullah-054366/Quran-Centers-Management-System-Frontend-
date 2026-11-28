import { api } from "./axiosClient";

// أفضل خمسة في كل حلقة. النطاق يُفرض في الخادم: المعلّم حلقاته والطالب حلقته.
export const getLeaderboard = async (period = "lastWeek", halaqaId) => {
  const response = await api.get("/Leaderboard", { params: { period, halaqaId } });
  return Array.isArray(response.data) ? response.data : [];
};
