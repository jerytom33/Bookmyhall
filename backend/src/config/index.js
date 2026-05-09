// Environment configuration
export const config = {
  port: process.env.PORT || 3000,
  host: '0.0.0.0',
  
  database: {
    url: process.env.DATABASE_URL || 'file:./zvenue.db'
  },
  
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'zvenue-access-secret-change-in-production',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'zvenue-refresh-secret-change-in-production',
    accessExpiresIn: '15m',
    refreshExpiresIn: '7d'
  },
  
  argon2: {
    type: 2, // argon2id
    memoryCost: 65536, // 64MB
    timeCost: 3,
    parallelism: 4
  },
  
  cors: {
    origin: true,
    credentials: true
  },
  
  upload: {
    maxSize: 10 * 1024 * 1024, // 10MB
    directory: './uploads'
  }
};

export default config;
