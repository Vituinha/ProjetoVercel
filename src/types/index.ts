export interface UserFromExternal {
  id: number;
  nome: string;
  ultimoLogin: string | null;
  senha: string;
  status: number;
  email: string | null;
  idTipoUsuario: number;
  idVendedor: number | null;
  obsU: string | null;
  senhaNB: string | null;
  heartbeat: string | null;
  idRepresentante: number | null;
  receberAvisosMaisEntregas: boolean | null;
  idCompradorU: number | null;
  dataUltimaTrocaSenha: string | null;
  senhaWebsite: string | null;
  idEmpresaPadrao: number | null;
}

export interface LoginRequest {
  username: string; // Formato: "usuario@banco"
  password: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: {
    id: number;
    nome: string;
    email: string | null;
    database: string;
    idTipoUsuario: number;
    ultimoLogin: string | null;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  total?: number;
}

export interface AuthToken {
  id: number;
  external_user_id: number;
  external_database: string;
  token: string;
  refresh_token: string;
  expires_at: string;
  refresh_expires_at: string;
  created_at: string;
}