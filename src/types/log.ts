export interface LogCreateRequest {
  Level: number;
  Aplication: string;
  user: string;
}

export interface LogUpdateRequest {
  idLogs: number;
  Begin?: string;
  EndResult?: number;
  EndMessage?: string;
}

export interface LogGetRequest {
  idLogs?: number;
  DateTime?: string;
  DateTimeBegin?: string;
  DateTimeEnd?: string;
  Level?: number;
  Aplication?: string;
  user?: string;
  EndResult?: number;
  idInstalacao?: number;
}

export interface LogHistoryRequest {
  idLogs: number;
  message: string;
}

export interface LogHistoryGetRequest {
  idLogs: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}