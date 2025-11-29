const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

class ApiService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  // Authentication endpoints
  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ email, password })
    });
    return this.handleResponse(response);
  }

  async register(userData: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(userData)
    });
    return this.handleResponse(response);
  }

  async verifyToken() {
    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  async updateProfile(userData: any) {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(userData)
    });
    return this.handleResponse(response);
  }

  // File upload endpoints
  async uploadImage(file: File, userId?: string) {
    const formData = new FormData();
    formData.append('image', file);
    if (userId) formData.append('userId', userId);

    const token = localStorage.getItem('authToken');
    const response = await fetch(`${API_BASE_URL}/upload/image`, {
      method: 'POST',
      headers: {
        ...(token && { 'Authorization': `Bearer ${token}` })
      },
      body: formData
    });
    return this.handleResponse(response);
  }

  // Hairstyle processing endpoints
  async processHairstyle(imageId: string, styleId: string) {
    const response = await fetch(`${API_BASE_URL}/hairstyles/process`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ imageId, styleId })
    });
    return this.handleResponse(response);
  }

  async getHairstyles() {
    const response = await fetch(`${API_BASE_URL}/hairstyles`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  async getUserResults(userId?: string) {
    const response = await fetch(`${API_BASE_URL}/results${userId ? `?userId=${userId}` : ''}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  async getResult(resultId: string) {
    const response = await fetch(`${API_BASE_URL}/results/${resultId}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  async deleteResult(resultId: string) {
    const response = await fetch(`${API_BASE_URL}/results/${resultId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  // Appointment endpoints
  async getAppointments() {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  async bookAppointment(appointmentData: {
    date: string;
    time: string;
    salon: string;
    service: string;
  }) {
    const response = await fetch(`${API_BASE_URL}/appointments`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(appointmentData)
    });
    return this.handleResponse(response);
  }

  async cancelAppointment(appointmentId: string) {
    const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }

  // AI Service endpoints
  async generateHairstyle(imageData: string, stylePrompt: string) {
    const response = await fetch(`${API_BASE_URL}/ai/generate`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ imageData, stylePrompt })
    });
    return this.handleResponse(response);
  }

  async getProcessingStatus(jobId: string) {
    const response = await fetch(`${API_BASE_URL}/ai/status/${jobId}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse(response);
  }
}

export const apiService = new ApiService();
export default apiService;
