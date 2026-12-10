import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { recordTraceEvent } from '@/lib/traceability';
import { requireApiPermission } from '@/lib/api-auth';

const DEFAULT_ROLES = [
  {
    name: 'Administrador',
    description: 'Acceso total y configuración del sistema contable',
    permissions: { all: true }
  },
  {
    name: 'Contador General',
    description: 'Emisión de estados financieros, cierre fiscal y parametrización PUC',
    permissions: {
      dashboard: { view: true, edit: true, approve: true },
      puc: { view: true, edit: true, approve: true },
      thirdParties: { view: true, edit: true, approve: true },
      parameters: { view: true, edit: true, approve: true },
      journalEntries: { view: true, edit: true, approve: true },
      treasury: { view: true, edit: true, approve: true },
      receivables: { view: true, edit: true, approve: true },
      payables: { view: true, edit: true, approve: true },
      fixedAssets: { view: true, edit: true, approve: true },
      reports: { view: true, edit: true, approve: true },
      taxes: { view: true, edit: true, approve: true },
      interfaces: { view: true, edit: true, approve: true }
    }
  },
  {
    name: 'Auxiliar Contable',
    description: 'Causación de comprobantes, recibos, facturas y tesorería',
    permissions: {
      dashboard: { view: true },
      puc: { view: true },
      thirdParties: { view: true, edit: true },
      journalEntries: { view: true, edit: true },
      treasury: { view: true, edit: true },
      receivables: { view: true, edit: true },
      payables: { view: true, edit: true },
      reports: { view: true }
    }
  },
  {
    name: 'Auditor / Revisor Fiscal',
    description: 'Consulta y auditoría de libros oficiales e informes DIAN',
    permissions: {
      dashboard: { view: true },
      puc: { view: true },
      thirdParties: { view: true },
      journalEntries: { view: true },
      reports: { view: true },
      taxes: { view: true }
    }
  }
];

function parsePermissions(raw: any) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiPermission(req, 'master', 'Role');
    if (!auth.ok) return auth.response;
    if (isSQLServerMode()) {
      const pool = await getSQLServerConnection();
      try {
        let res = await pool.request().query(`SELECT [id], [name], [description], [permissions], [isActive] FROM dbo.[Role] ORDER BY [id] ASC`);
        let roles = res.recordset || [];

        if (roles.length === 0) {
          for (const r of DEFAULT_ROLES) {
            await pool
              .request()
              .input('name', r.name)
              .input('desc', r.description)
              .input('perms', JSON.stringify(r.permissions))
              .query(`
                IF NOT EXISTS (SELECT 1 FROM dbo.[Role] WHERE [name] = @name)
                INSERT INTO dbo.[Role] ([name], [description], [permissions], [isActive]) VALUES (@name, @desc, @perms, 1)
              `);
          }
          res = await pool.request().query(`SELECT [id], [name], [description], [permissions], [isActive] FROM dbo.[Role] ORDER BY [id] ASC`);
          roles = res.recordset || [];
        }

        const formatted = roles.map((r: any) => ({
          ...r,
          isActive: Boolean(r.isActive),
          permissions: parsePermissions(r.permissions)
        }));

        return NextResponse.json({ success: true, data: formatted });
      } finally {
        await pool.close().catch(() => {});
      }
    }

    let roles = await prisma.role.findMany({
      orderBy: { id: 'asc' }
    });

    if (roles.length === 0) {
      for (const r of DEFAULT_ROLES) {
        await prisma.role.upsert({
          where: { name: r.name },
          update: {},
          create: {
            name: r.name,
            description: r.description,
            permissions: r.permissions
          }
        });
      }
      roles = await prisma.role.findMany({
        orderBy: { id: 'asc' }
      });
    }

    return NextResponse.json({
      success: true,
      data: roles.map((r) => ({ ...r, permissions: parsePermissions(r.permissions) }))
    });
  } catch (error: any) {
    console.error('Error en GET /api/roles:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiPermission(req, 'master', 'Role');
    if (!auth.ok) return auth.response;
    const body = await req.json();
    const { id = null, name, description = '', permissions = {}, isActive = true } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ success: false, message: 'El nombre del rol es obligatorio.' }, { status: 400 });
    }

    const cleanName = String(name).trim();
    const permJson = typeof permissions === 'string' ? permissions : JSON.stringify(permissions || {});
    let savedId = id ? Number(id) : null;

    if (isSQLServerMode()) {
      const pool = await getSQLServerConnection();
      try {
        if (savedId) {
          await pool
            .request()
            .input('id', savedId)
            .input('name', cleanName)
            .input('desc', description || null)
            .input('perms', permJson)
            .input('active', isActive !== false ? 1 : 0)
            .query(`
              UPDATE dbo.[Role]
              SET [name] = @name, [description] = @desc, [permissions] = @perms, [isActive] = @active, [updatedAt] = GETDATE()
              WHERE [id] = @id
            `);
        } else {
          const ins = await pool
            .request()
            .input('name', cleanName)
            .input('desc', description || null)
            .input('perms', permJson)
            .input('active', isActive !== false ? 1 : 0)
            .query(`
              INSERT INTO dbo.[Role] ([name], [description], [permissions], [isActive])
              OUTPUT INSERTED.id
              VALUES (@name, @desc, @perms, @active)
            `);
          savedId = ins.recordset[0]?.id || null;
        }
      } finally {
        await pool.close().catch(() => {});
      }
    } else {
      const parsedPerms = parsePermissions(permJson);
      if (savedId) {
        const updated = await prisma.role.update({
          where: { id: savedId },
          data: {
            name: cleanName,
            description: description || null,
            permissions: parsedPerms,
            isActive: isActive !== false
          }
        });
        savedId = updated.id;
      } else {
        const created = await prisma.role.create({
          data: {
            name: cleanName,
            description: description || null,
            permissions: parsedPerms,
            isActive: isActive !== false
          }
        });
        savedId = created.id;
      }
    }

    await recordTraceEvent({
      module: 'SEGURIDAD',
      screen: 'Roles y Permisos',
      action: id ? 'UPDATE' : 'INSERT',
      eventType: id ? 'UPDATE' : 'INSERT',
      stepName: id ? 'Rol Actualizado' : 'Rol Creado',
      affectedId: cleanName,
      inputData: body
    });

    return NextResponse.json({ success: true, id: savedId, message: 'Rol y permisos guardados exitosamente.' });
  } catch (error: any) {
    console.error('Error en POST /api/roles:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
