import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes';
import entitiesRoutes from './routes/entitiesRoutes';
import logsRoutes from './routes/logRoutes';
import tokenRoutes from './routes/tokenRoutes';
import { db } from './database/database';

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:5174', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'
];

const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    
    if (!origin) {
      console.log('No origin present, allowing the request.');
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin)) {
      console.log('Origin is allowed.');
      callback(null, true);
    } else {
      console.log('Origin is NOT allowed. Blocking the request.');
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/entities', entitiesRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/tokens', tokenRoutes);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'API de autenticação funcionando',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api', (req, res) => {
  res.json({
    name: 'Authentication API',
    version: '1.0.0',
    description: 'API de autenticação para sistemas com múltiplos bancos de dados',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        validate: 'GET /api/auth/validate',
        profile: 'GET /api/auth/profile'
      },
      tokens: {
        active: 'GET /api/tokens/active',
        revokeAll: 'DELETE /api/tokens/revoke-all'
      }
    }
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: `Rota não encontrada: ${req.method} ${req.originalUrl}`
  });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Erro não tratado:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Erro interno do servidor' 
      : err.message
  });
});

process.on('SIGTERM', async () => {
  console.log('Recebido SIGTERM, encerrando servidor...');
  
  const { SqlServerService } = require('./services/sqlServerService');
  await SqlServerService.closeAllConnections();
  
  db.close((err: any) => {
    if (err) {
      console.error('Erro ao fechar SQLite:', err);
      process.exit(1);
    } else {
      console.log('Conexões fechadas com sucesso');
      process.exit(0);
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📊 Banco SQLite inicializado`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`📚 API Docs: http://localhost:${PORT}/api`);
  console.log(`🌐 Ambiente: ${process.env.NODE_ENV || 'development'}`);
});