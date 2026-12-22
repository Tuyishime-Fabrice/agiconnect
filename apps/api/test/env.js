// Tests always run against the separate test database with mocks only (build prompt Part 6.3).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://agi@localhost:5432/agi_test';
process.env.REDIS_URL = '';
process.env.PAYMENT_PROVIDER = 'mock';
process.env.MOCK_PAYMENT_DELAY_MS = '30';
process.env.EMAIL_TRANSPORT = 'log';
process.env.SMS_PROVIDER = 'mock';
process.env.WHATSAPP_PROVIDER = 'mock';
process.env.STORAGE_LOCAL_DIR = require('node:path').join(require('node:os').tmpdir(), 'agi-test-files');
process.env.APP_URL = 'http://localhost:3000';
delete process.env.VERCEL; // the API sends email at once on Vercel; tests choose with SEND_EMAIL_NOW
delete process.env.SEND_EMAIL_NOW;
