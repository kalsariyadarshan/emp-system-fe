import { api } from '../config/axios.config';
import type {
  Company,
  CreateCompanyDto,
  UpdateCompanyDto,
} from '../types/company';

export const companyApi = {
  // Get company information
  get: async (): Promise<Company | null> => {
    const response = await api.get('/company');
    return response.data;
  },

  // Create company information
  create: async (data: CreateCompanyDto): Promise<Company> => {
    const response = await api.post('/company', data);
    return response.data;
  },

  // Update company information
  update: async (data: UpdateCompanyDto): Promise<Company> => {
    const response = await api.patch('/company', data);
    return response.data;
  },

  // Delete company information
  delete: async (): Promise<void> => {
    await api.del('/company');
  },

  // Upload company logo
  uploadLogo: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post('/cloudinary/upload-company-logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  },

  // Get areas list
  getAreas: async (): Promise<string[]> => {
    const response = await api.get('/company/areas');
    return response.data.areaList;
  },

  // Add area to company
  addArea: async (area: string): Promise<Company> => {
    const company = await companyApi.get();
    if (company) {
      const updatedAreas = [...(company.areaList || []), area];
      return companyApi.update({ areaList: updatedAreas });
    }
    throw new Error('No company found');
  },

  // Remove area from company
  removeArea: async (areaToRemove: string): Promise<Company> => {
    const company = await companyApi.get();
    if (company) {
      const updatedAreas = (company.areaList || []).filter(area => area !== areaToRemove);
      return companyApi.update({ areaList: updatedAreas });
    }
    throw new Error('No company found');
  },

  // Download full database backup from backend
  downloadFullDatabaseBackup: async (): Promise<{ blob: Blob; fileName: string }> => {
    const response = await api.get('/company/backup/full-database', {
      responseType: 'blob',
    });

    const contentDisposition = response.headers?.['content-disposition'] as
      | string
      | undefined;
    const fileNameMatch = contentDisposition?.match(/filename="?([^"]+)"?/i);
    const fileName =
      fileNameMatch?.[1] ||
      `employee-system-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;

    return {
      blob: response.data as Blob,
      fileName,
    };
  },
};
