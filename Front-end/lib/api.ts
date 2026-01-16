import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Video APIs
export const videoAPI = {
  getAll: () => api.get('/videos'),
  getById: (id: string) => api.get(`/videos/${id}`),
  delete: (id: string) => api.delete(`/videos/${id}`),
  update: (id: string, data: any) => api.patch(`/videos/${id}`, data),
  getSummary: (id: string) => api.get(`/videos/${id}/summary`),
  getQuiz: (id: string) => api.get(`/videos/${id}/quiz`),
};

// Upload APIs
export const uploadAPI = {
  uploadVideo: (formData: FormData) => 
    api.post('/api/upload/video', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getStatus: (videoId: string) => 
    api.get(`/api/upload/video/${videoId}/status`),
  deleteVideo: (videoId: string) => 
    api.delete(`/api/upload/video/${videoId}`),
};

// Chat APIs
export const chatAPI = {
  sendMessage: (messages: any[], videoId?: string) =>
    api.post('/chat', { messages, videoId }),
  generateSummary: (videoId: string) =>
    api.post('/chat/summary', { videoId }),
  generateQuiz: (videoId: string, numQuestions?: number) =>
    api.post('/chat/quiz', { videoId, numQuestions }),
};
