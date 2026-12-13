import 'reflect-metadata';
import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Request, Response, NextFunction } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { resolve } from 'node:path';
import helmet from 'helmet';
import { Pool } from 'pg';
import { MemberController, memberSchema } from './member.js';
import { VoyageController, voyageSchema } from './voyage.js';

const rule = 'nine-first-demo-v1';

export async function initialize(db: Pool) {
  // Additive tables. Member journeys never import trial saves.
  await db.query(`
    CREATE TABLE IF NOT EXISTS trial_floors (
      rule_id text PRIMARY KEY,
      guardian text NOT NULL,
      prompt text NOT NULL
    );
    INSERT INTO trial_floors VALUES
      ('nine-first-demo-v1', '晚鐘守衛', '總想等準備好了再開始？今天，先翻開第一頁。')
      ON CONFLICT (rule_id) DO NOTHING;
    ${memberSchema}
    ${voyageSchema}
  `);
}

@Controller('api')
class GameController {
  constructor(private readonly db: Pool) {}

  @Get('v1/trial/first-light')
  async firstLight() {
    try {
      const { rows } = await this.db.query(
        'SELECT rule_id, guardian, prompt FROM trial_floors WHERE rule_id = $1', [rule]);
      if (rows[0]) return rows[0];
    } catch {
      // Do not forward driver errors or connection details to the browser.
    }
    throw new ServiceUnavailableException();
  }

  @Get('health')
  async health() {
    await this.firstLight();
    return { status: 'ok', version: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 12) || 'local' };
  }
}

export function previewGate(password: string) {
  const expected = Buffer.from('Basic ' + Buffer.from('tester:' + password).toString('base64'));
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/api/health') return next();
    const given = Buffer.from(req.headers.authorization || '');
    if (given.length === expected.length && timingSafeEqual(given, expected)) return next();
    res.set('WWW-Authenticate', 'Basic realm="Glimmerkeep staging"').sendStatus(401);
  };
}

@Module({})
class Application {}

export async function createApp(db: Pool, password: string | undefined) {
  if ((process.env.RAILWAY_ENVIRONMENT_ID || process.env.NODE_ENV === 'production') && !password) {
    throw new Error('Missing preview access configuration');
  }
  const app = await NestFactory.create<NestExpressApplication>({
    module: Application, controllers: [GameController, MemberController, VoyageController], providers: [{ provide: Pool, useValue: db }]
  }, { logger: false });
  app.use(helmet({ contentSecurityPolicy: { directives: {
    'upgrade-insecure-requests': null, 'frame-ancestors': ["'none'"]
  } } }));
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.set('X-Robots-Tag', 'noindex, nofollow');
    res.set('Cache-Control', 'private, no-store');
    next();
  });
  if (password) app.use(previewGate(password));
  app.useStaticAssets(resolve(import.meta.dirname, '../../frontend/dist-react19'));
  return app;
}
