export interface Board {
  _id: string;
  title: string;
  description?: string;
  owner: string;
  columnIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Column {
  _id: string;
  title: string;
  boardId: string;
  taskIds: string[];
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  deadline?: string;
  tags?: { title: string; color: string }[];
  columnId: string;
  boardId: string;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BoardWithColumns extends Board {
  columns: (Column & { tasks: Task[] })[];
}

export interface UserData {
  _id: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data?: UserData;
  error?: string | string[];
}

export interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  loginUser: (email: string, password: string) => Promise<AuthResponse>;
  registerUser: (email: string, password: string) => Promise<AuthResponse>;
  resetPasswordUser: (
    email: string,
    newPassword: string,
    reEnterPassword: string,
  ) => Promise<AuthResponse>;
  logout: () => Promise<AuthResponse>;
}

export interface JwtPayload {
  _id: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string | string[];
  message?: string;
}

export interface ApiErrorResponse {
  success: boolean;
  error: string | string[];
  message?: string;
}
