import { api } from '../config/axios.config';
import type {
  Gunman,
  CreateGunmanDto,
  UpdateGunmanDto,
  QueryGunmanDto,
  GunmanResponse,
} from '../types/gunman';

export const gunmanApi = {
  // Get all gunman records with pagination and search
  getAll: async (query: QueryGunmanDto = {}): Promise<GunmanResponse> => {
    const response = await api.get('/gunman', { params: query });
    return response.data;
  },

  // Get gunman by ID
  getById: async (id: string): Promise<Gunman> => {
    const response = await api.get(`/gunman/${id}`);
    return response.data;
  },

  // Create new gunman
  create: async (data: CreateGunmanDto): Promise<Gunman> => {
    const response = await api.post('/gunman', data);
    return response.data;
  },

  // Update gunman
  update: async (id: string, data: UpdateGunmanDto): Promise<Gunman> => {
    const response = await api.patch(`/gunman/${id}`, data);
    return response.data;
  },

  // Delete gunman
  delete: async (id: string): Promise<void> => {
    await api.del(`/gunman/${id}`);
  },

  // Generate PDF
  generatePdf: async (id: string): Promise<Blob> => {
    const response = await api.get(`/gunman/${id}/pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Download PDF
  downloadPdf: async (id: string, filename?: string): Promise<void> => {
    const blob = await gunmanApi.generatePdf(id);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `gunman-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Generate Aadhar PDF
  generateAadharPdf: async (id: string): Promise<Blob> => {
    const response = await api.get(`/gunman/${id}/aadhar-pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Download Aadhar PDF
  downloadAadharPdf: async (id: string, filename?: string): Promise<void> => {
    const blob = await gunmanApi.generateAadharPdf(id);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `aadhar-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export all gunman as CSV
  exportCsv: async (): Promise<void> => {
    const response = await api.get('/gunman/export/csv', {
      responseType: 'blob',
    });
    
    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gunman-export.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Upload photo (direct to Cloudinary)
  uploadPhoto: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-gunman-photo',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Upload Aadhar card front (direct to Cloudinary)
  uploadAadharFront: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-gunman-aadhar-front',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Upload Aadhar card back (direct to Cloudinary)
  uploadAadharBack: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-biodata-photo',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Upload banking details (direct to Cloudinary)
  uploadBankingDetails: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-gunman-banking-details',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Upload gunman license (direct to Cloudinary)
  uploadGunmanLicense: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-gunman-license',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Upload renewal date (direct to Cloudinary)
  uploadRenewalDate: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-gunman-renewal-date',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};
