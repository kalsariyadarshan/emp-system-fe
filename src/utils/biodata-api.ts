import { api } from '../config/axios.config';
import type {
  Biodata,
  BiodataListResponse,
  CreateBiodataDto,
  QueryBiodataDto,
  UpdateBiodataDto,
} from '../types/biodata';

export const biodataApi = {
  // Get all biodata records with pagination and search
  getAll: async (query: QueryBiodataDto = {}): Promise<BiodataListResponse> => {
    const response = await api.get('/biodata', { params: query });
    return response.data;
  },

  // Get biodata by ID
  getById: async (id: string): Promise<Biodata> => {
    const response = await api.get(`/biodata/${id}`);
    return response.data;
  },

  // Create new biodata
  create: async (data: CreateBiodataDto): Promise<Biodata> => {
    const response = await api.post('/biodata', data);
    return response.data;
  },

  // Update biodata
  update: async (id: string, data: UpdateBiodataDto): Promise<Biodata> => {
    const response = await api.patch(`/biodata/${id}`, data);
    return response.data;
  },

  // Delete biodata
  delete: async (id: string): Promise<void> => {
    await api.del(`/biodata/${id}`);
  },

  // Generate PDF
  generatePdf: async (id: string): Promise<Blob> => {
    const response = await api.get(`/biodata/${id}/pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Download PDF
  downloadPdf: async (id: string, filename?: string): Promise<void> => {
    const blob = await biodataApi.generatePdf(id);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `biodata-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Generate Aadhar PDF
  generateAadharPdf: async (id: string): Promise<Blob> => {
    const response = await api.get(`/biodata/${id}/aadhar-pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },

  // Download Aadhar PDF
  downloadAadharPdf: async (id: string, filename?: string): Promise<void> => {
    const blob = await biodataApi.generateAadharPdf(id);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `aadhar-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  // Export all biodata as CSV
  exportCsv: async (): Promise<void> => {
    const response = await api.get('/biodata/export/csv', {
      responseType: 'blob',
    });
    
    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'biodata-export.csv';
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

  // Upload Aadhar card front (direct to Cloudinary)
  uploadAadharFront: async (
    file: File
  ): Promise<{ secure_url: string; public_id: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post(
      '/cloudinary/upload-biodata-aadhar-front',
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
      '/cloudinary/upload-biodata-aadhar-back',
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
      '/cloudinary/upload-biodata-banking-details',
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
