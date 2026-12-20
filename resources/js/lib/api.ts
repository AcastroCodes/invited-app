import axios from 'axios';

const api = axios.create({
  baseURL: typeof window !== 'undefined' && window.location.pathname.startsWith('/invited') ? '/invited/api' : '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const prefixInvitedUrls = (val: any): any => {
  if (typeof val === 'string') {
    if (
      val.startsWith('/storage/') ||
      val.startsWith('/AssetsAppC/') ||
      val === '/dinvited.png' ||
      val === '/party_camera_blur.jpg'
    ) {
      return `/invited${val}`;
    }
    return val;
  }
  if (Array.isArray(val)) {
    return val.map(prefixInvitedUrls);
  }
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const k of Object.keys(val)) {
      out[k] = prefixInvitedUrls(val[k]);
    }
    return out;
  }
  return val;
};

api.interceptors.response.use(
  (response) => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/invited') && response?.data) {
      response.data = prefixInvitedUrls(response.data);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      const basePath = window.location.pathname.startsWith('/invited') ? '/invited' : '';
      if (window.location.pathname !== `${basePath}/` && window.location.pathname !== `${basePath}/login`) {
        window.location.href = `${basePath}/login`;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
