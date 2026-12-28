import crypto from 'node:crypto';
import { encryptPassword, decryptPassword } from './security';
import { getPostgresPool } from './postgres';
import { isSQLServerMode, getSQLServerConnection } from './sqlserver';

const PAIRING_PARAM_CODE = 'AGENCIASNEW_PAIRING';

export interface AgencyPairingConfig {
  enabled: boolean;
  secret: string;
  source: string;
  companyId: number;
  userId: number;
  target: string;
  updatedAt?: string;
  origin?: 'DATABASE' | 'ENV';
}

interface StoredPairingPayload {
  enabled: boolean;
  secret: string;
  source: string;
  companyId: number;
  userId: number;
  target: string;
  updatedAt: string;
}

export async function getAgencyPairingConfig(): Promise<AgencyPairingConfig | null> {
  try {
    let rawValue: string | null = null;

    if (isSQLServerMode()) {
      let pool;
      try {
        pool = await getSQLServerConnection();
        const res = await pool
          .request()
          .input('code', PAIRING_PARAM_CODE)
          .query('SELECT TOP 1 [value] FROM dbo.[SystemParameter] WHERE [code] = @code');
        rawValue = res.recordset[0]?.value || null;
      } finally {
        if (pool) await pool.close().catch(() => {});
      }
    } else {
      const pool = getPostgresPool();
      const res = await pool.query(
        'SELECT "value" FROM public."SystemParameter" WHERE code = $1 LIMIT 1',
        [PAIRING_PARAM_CODE]
      );
      rawValue = res.rows[0]?.value || null;
    }

    if (rawValue) {
      const parsed = JSON.parse(rawValue) as StoredPairingPayload;
      const decryptedSecret = decryptPassword(parsed.secret || '');
      if (parsed.enabled && decryptedSecret) {
        return {
          enabled: true,
          secret: decryptedSecret,
          source: parsed.source || 'AGENCIASNEW',
          companyId: Number(parsed.companyId),
          userId: Number(parsed.userId),
          target: parsed.target || '',
          updatedAt: parsed.updatedAt,
          origin: 'DATABASE',
        };
      }
    }
  } catch (err) {
    console.error('[AGENCY-PAIRING] Error leyendo configuración en BD:', err instanceof Error ? err.message : err);
  }

  // Fallback a variables de entorno si aún no se ha activado en BD
  const envSecret = process.env.KOREX_WEBHOOK_SECRET || '';
  if (envSecret) {
    return {
      enabled: true,
      secret: envSecret,
      source: process.env.KOREX_AGENCY_SOURCE || 'AGENCIASNEW',
      companyId: Number(process.env.KOREX_AGENCY_COMPANY_ID || 0),
      userId: Number(process.env.KOREX_AGENCY_USER_ID || 0),
      target: process.env.KOREX_AGENCY_TARGET || '',
      origin: 'ENV',
    };
  }

  return null;
}

export async function activateAgencyPairing(
  originUrl: string,
  requestedCompanyId?: number,
  requestedUserId?: number,
  requestedSource?: string
): Promise<{
  code: string;
  companyId: number;
  userId: number;
  source: string;
  target: string;
  updatedAt: string;
}> {
  const ms = isSQLServerMode();
  let companyId = requestedCompanyId && Number.isSafeInteger(requestedCompanyId) ? requestedCompanyId : 0;
  let userId = requestedUserId && Number.isSafeInteger(requestedUserId) ? requestedUserId : 0;
  const source = (requestedSource || '').trim() || process.env.KOREX_AGENCY_SOURCE || 'sqlserver/Korex_Pruebas';
  let target = '';

  if (ms) {
    let pool;
    try {
      pool = await getSQLServerConnection();
      const dbRes = await pool.request().query('SELECT DB_NAME() AS db');
      target = `sqlserver/${dbRes.recordset[0]?.db || ''}`;

      if (!companyId) {
        const compRes = await pool
          .request()
          .query('SELECT TOP 1 id FROM dbo.[Company] WHERE [isActive] = 1 ORDER BY id ASC');
        companyId = Number(compRes.recordset[0]?.id || 0);
      }
      if (!companyId) throw new Error('No hay una empresa activa configurada en Korex Contabilidad.');

      if (!userId) {
        const userRes = await pool
          .request()
          .input('companyId', companyId)
          .query('SELECT TOP 1 id FROM dbo.[User] WHERE ([companyId] = @companyId OR [companyId] IS NULL) AND [isActive] = 1 ORDER BY CASE WHEN [companyId] = @companyId THEN 0 ELSE 1 END, id ASC');
        userId = Number(userRes.recordset[0]?.id || 0);
      }
      if (!userId) throw new Error('No hay un usuario activo disponible en Korex Contabilidad.');
    } finally {
      if (pool) await pool.close().catch(() => {});
    }
  } else {
    const pool = getPostgresPool();
    const dbRes = await pool.query('SELECT current_database() AS db');
    target = `postgresql/${dbRes.rows[0]?.db || ''}`;

    if (!companyId) {
      const compRes = await pool.query(
        'SELECT id FROM public."Company" WHERE "isActive" = true ORDER BY id ASC LIMIT 1'
      );
      companyId = Number(compRes.rows[0]?.id || 0);
    }
    if (!companyId) throw new Error('No hay una empresa activa configurada en Korex Contabilidad.');

    if (!userId) {
      const userRes = await pool.query(
        'SELECT id FROM public."User" WHERE ("companyId" = $1 OR "companyId" IS NULL) AND "isActive" = true ORDER BY CASE WHEN "companyId" = $1 THEN 0 ELSE 1 END, id ASC LIMIT 1',
        [companyId]
      );
      userId = Number(userRes.rows[0]?.id || 0);
    }
    if (!userId) throw new Error('No hay un usuario activo disponible en Korex Contabilidad.');
  }

  const secret = crypto.randomBytes(32).toString('hex');
  const updatedAt = new Date().toISOString();
  const payload: StoredPairingPayload = {
    enabled: true,
    secret: encryptPassword(secret),
    source,
    companyId,
    userId,
    target,
    updatedAt,
  };
  const serialized = JSON.stringify(payload);

  if (ms) {
    let pool;
    try {
      pool = await getSQLServerConnection();
      await pool
        .request()
        .input('code', PAIRING_PARAM_CODE)
        .input('name', 'Emparejamiento AgenciasNew')
        .input('value', serialized)
        .input('desc', 'Configuración y secreto cifrado para recepción /api/interfaces/external/agency')
        .input('cat', 'INTEGRATION')
        .query(`
          IF EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE [code] = @code)
            UPDATE dbo.[SystemParameter]
            SET [value] = @value, [isEncrypted] = 1, [updatedAt] = GETDATE()
            WHERE [code] = @code;
          ELSE
            INSERT INTO dbo.[SystemParameter] ([code], [name], [value], [description], [category], [isEditable], [isEncrypted], [createdAt], [updatedAt])
            VALUES (@code, @name, @value, @desc, @cat, 1, 1, GETDATE(), GETDATE());
        `);
    } finally {
      if (pool) await pool.close().catch(() => {});
    }
  } else {
    const pool = getPostgresPool();
    await pool.query(
      `INSERT INTO public."SystemParameter" (code, name, value, description, category, "isEditable", "isEncrypted", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT (code) DO UPDATE
       SET value = EXCLUDED.value, "isEncrypted" = true, "updatedAt" = CURRENT_TIMESTAMP`,
      [
        PAIRING_PARAM_CODE,
        'Emparejamiento AgenciasNew',
        serialized,
        'Configuración y secreto cifrado para recepción /api/interfaces/external/agency',
        'INTEGRATION',
      ]
    );
  }

  const cleanOrigin = originUrl.replace(/\/+$/, '');
  const code =
    'KXPAIR:' +
    Buffer.from(
      JSON.stringify({
        url: cleanOrigin,
        secret,
        userId,
        company: companyId,
      })
    ).toString('base64url');

  return {
    code,
    companyId,
    userId,
    source,
    target,
    updatedAt,
  };
}
