export interface Params {
  search?: string;
  recordsPerPage?: number;
  pageNo?: number;
  sortBy?: string;
  sortOrder?: string;
  status?: string;
  university_id?: number | null;
  platform_id?: number | null;
  role_id?: number | null;
  user_status?: string;
  archived?: boolean;
  role_ids?: number[];
}


const paramsToString = (params: Params) => {
  const parts: string[] = [];
  if (params.search !== undefined) parts.push(`search=${encodeURIComponent(params.search)}`);
  if (params.recordsPerPage !== undefined) parts.push(`recordsPerPage=${params.recordsPerPage}`);
  if (params.pageNo !== undefined) parts.push(`pageNo=${params.pageNo}`);
  if (params.sortBy !== undefined) parts.push(`sort_by=${params.sortBy}`);
  if (params.sortOrder !== undefined) parts.push(`sort_order=${params.sortOrder}`);
  if (params.status !== undefined && params.status !== null) parts.push(`status=${params.status}`);
  if (params.archived !== undefined) parts.push(`archived=${params.archived}`);
  if (params.university_id !== undefined && params.university_id !== null) parts.push(`university_id=${params.university_id}`);
  if (params.platform_id !== undefined && params.platform_id !== null) parts.push(`platform_id=${params.platform_id}`);
  if (params.user_status !== undefined) parts.push(`user_status=${params.user_status}`);
  if (params.role_ids !== undefined && params.role_ids.length > 0) parts.push(`role_ids=${params.role_ids.join(',')}`);

  return parts.length > 0 ? `?${parts.join('&')}` : '';
};

export const endpoints = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    logout: '/auth/logout',
    authMe: '/auth/users/me',
    updateProfile: '/auth/profile',
    dashboard: '/auth/dashboard',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
  },
  user: {
    profile: '/user/profile',
    update: '/user/update',
    users: (params: Params) => {
      let query = paramsToString(params);
      // user_status is now handled by paramsToString for consistency
      if (params.role_id && !query.includes('role_id=')) {
        const join = query ? '&' : '?';
        query += `${join}role_id=${params.role_id}`;
      }
      return `/users${query}`;
    },
    createUser: '/users/create',
    userDetail: (id: number) => `/users/view/${id}`,
    userStatusChange: (id: number, status: string) => `/users/change-status/${id}/${status}`,
    userUpdate: (id: number) => `/users/update/${id}`,
    userDelete: (id: number) => `/users/delete/${id}`,
    schoolAdmin: (universityId: number) => `/users?platform_id=${universityId}&role_id=2`,
    fileUpload: '/users/upload/',
    uploadExcel: '/users/upload-excel',
    bulkUpload: '/users/bulk-upload',
    downloadSample: '/users/download-sample',
    userArchive: (id: number, archived: boolean) => `/users/archive/${id}?archived=${archived}`,

  },
  role: {
    roleList: 'role/roles-list',
    createRole: '/roles/create',
    rolePermission: (id: number) => `/role/roles-with-permissions/${id}`,
    rolePermissionUpdate: (id: number) => `role/permissions-update/${id}`,
    roleDelete: (id: number) => `/roles/delete/${id}`,
  },
  courseLog: {
    addCourseLog: '/course-logs/user-course-logs',
    courseLogList: (id: number) => `/course-logs/user-course-logs/${id}`,
    manageCredits: (id: number) => `/course-logs/manage-credits/${id}`,
    myCredits: '/course-logs/my-credits',
    courseList: (params: Params) => `/courses/courses/${paramsToString(params)}`,
  },
  university: {
    addUniversity: '/universities',
    universityDropdown: `/universities/dropdown`,
    countriesDropdown: '/universities/countries',
    lmsPlatformList: (params: Params) => `/lms-platforms/lms-platforms/${paramsToString(params)}`,
    universityList: (params: Params) => `/universities/${paramsToString(params)}`,
    universityDetail: (id: number) => `/universities/${id}`,
    universityWithStats: (id: number) => `/universities/${id}/details`,
    updateUniversity: (id: number) => `/universities/${id}`,
    deleteUniversity: (id: number) => `/universities/${id}`,
    archiveUniversity: (id: number) => `/universities/${id}/archive`,
    exportExcel: (archived?: boolean | null, search?: string) => {
      const params = new URLSearchParams();
      if (archived !== undefined && archived !== null) {
        params.append('archived', String(archived));
      }
      if (search) params.append('search', search);
      return `/universities/export/excel?${params.toString()}`;
    },
    subscriptionHistory: (id: number) => `/subscription-logs/${id}`,
  },
  notification: {
    base: '/notifications',
    markRead: (id: number) => `/notifications/${id}/read`,
    requestCredits: '/notifications/request-credits',
  },
  reports: {
    userActivity: (universityId?: number, start?: string, end?: string) => {
      const params = new URLSearchParams();
      if (universityId) params.append("university_id", universityId.toString());
      if (start) params.append("start_date", start);
      if (end) params.append("end_date", end);
      return `/reports/user-activity?${params.toString()}`;
    },
    courseGeneration: (universityId?: number, start?: string, end?: string) => {
      const params = new URLSearchParams();
      if (universityId) params.append("university_id", universityId.toString());
      if (start) params.append("start_date", start);
      if (end) params.append("end_date", end);
      return `/reports/course-generation?${params.toString()}`;
    },
    topCreators: (universityId?: number, limit: number = 5, start?: string, end?: string) => {
      const params = new URLSearchParams();
      if (universityId) params.append("university_id", universityId.toString());
      if (start) params.append("start_date", start);
      if (end) params.append("end_date", end);
      params.append("limit", limit.toString());
      return `/reports/top-creators?${params.toString()}`;
    },
    deviceUtilization: (universityId?: number, start?: string, end?: string) => {
      const params = new URLSearchParams();
      if (universityId) params.append("university_id", universityId.toString());
      if (start) params.append("start_date", start);
      if (end) params.append("end_date", end);
      return `/reports/device-utilization?${params.toString()}`;
    },
    export: (type: string, universityId?: number, start?: string, end?: string) => {
      const params = new URLSearchParams();
      params.append("report_type", type);
      if (universityId) params.append("university_id", universityId.toString());
      if (start) params.append("start_date", start);
      if (end) params.append("end_date", end);
      return `/reports/export?${params.toString()}`;
    },
  },
  course: {
    create: '/course/create',
    update: (id: string) => `/course/update/${id}`,
    get: (id: string) => `/course/get/${id}`,
    list: '/course/list',
    delete: (id: string) => `/course/delete/${id}`,
    regenerate: (id: string) => `/course/regenerate/${id}`,
    generateAI: '/course/generate-ai',
    import: '/course/import-course',
    downloadIMSCC: '/course/download-imscc',
    taskStatus: (taskId: string) => `/course/task/${taskId}`,
  }
};