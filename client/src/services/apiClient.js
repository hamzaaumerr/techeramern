import axios from "axios";

class ApiClient {
  constructor(baseURL) {
    this.client = axios.create({
      baseURL,
      timeout: 15000,
    });

    // Auto inject token in headers
    this.client.interceptors.request.use((config) => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") : null;

      if (token) {
        config.headers["Authorization"] = `Bearer ${token}`;
      }
      return config;
    });

    // Handle all errors globally
    this.client.interceptors.response.use(
      (res) => res,
      (err) => {
        console.error("API Error:", err.response?.data || err.message);
        return Promise.reject(err);
      }
    );
  }

  get(url, params = {}) {
    return this.client.get(url, { params });
  }

  post(url, data = {}) {
    return this.client.post(url, data);
  }

  put(url, data = {}) {
    return this.client.put(url, data);
  }

  delete(url) {
    return this.client.delete(url);
  }
}

// Export ONE instance
const api = new ApiClient("http://localhost:5000/api");
export default api;