import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isSQLServerMode, getSQLServerConnection } from '@/lib/sqlserver';
import { verifySessionToken, SessionTokenPayload } from '@/lib/session-token';
import { hasPermission } from '@/lib/permissions';

export interface AuthorizedApiContext {
    session: SessionTokenPayload;
    roleName: string;
}

export async function requireApiSession(
    request: NextRequest
): Promise<{ ok: true; session: SessionTokenPayload } | { ok: false; response: NextResponse }> {
    const token = request.cookies.get('auth_token')?.value;
    const session = token ? await verifySessionToken(token) : null;
    if (!session) {
        return {
            ok: false,
            response: NextResponse.json(
                { success: false, message: 'No autenticado o sesión inválida' },
                { status: 401 }
            )
        };
    }
    return { ok: true, session };
}

export async function requireApiPermission(
    request: NextRequest,
    type: 'module' | 'master' | 'action',
    key: string
): Promise<{ ok: true; context: AuthorizedApiContext } | { ok: false; response: NextResponse }> {
    const auth = await requireApiSession(request);
    if (!auth.ok) return auth;

    const userId = Number(auth.session.id);
    if (!Number.isInteger(userId) || userId <= 0) {
        return {
            ok: false,
            response: NextResponse.json(
                { success: false, message: 'Identidad de sesión inválida' },
                { status: 401 }
            )
        };
    }

    let isActive = false;
    let roleName = auth.session.role;
    let rawPermissions: unknown = null;

    if (isSQLServerMode()) {
        const pool = await getSQLServerConnection();
        const res = await pool
            .request()
            .input('userId', userId)
            .query(`
                SELECT u.[isActive], r.[name] AS [roleName], r.[permissions] AS [rolePermissions]
                FROM dbo.[User] u
                LEFT JOIN dbo.[Role] r ON r.[id] = u.[roleId]
                WHERE u.[id] = @userId
            `);
        const row = res.recordset?.[0];
        if (row) {
            isActive = Boolean(row.isActive);
            roleName = row.roleName || roleName;
            if (typeof row.rolePermissions === 'string') {
                try {
                    rawPermissions = JSON.parse(row.rolePermissions);
                } catch {
                    rawPermissions = null;
                }
            } else {
                rawPermissions = row.rolePermissions ?? null;
            }
        }
    } else {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { role: true }
        });
        if (user) {
            isActive = Boolean(user.isActive);
            roleName = user.role?.name || roleName;
            rawPermissions = user.role?.permissions ?? null;
        }
    }

    if (!isActive) {
        return {
            ok: false,
            response: NextResponse.json(
                { success: false, message: 'Usuario inactivo o no encontrado' },
                { status: 403 }
            )
        };
    }

    const allowed = hasPermission(rawPermissions, type, key, roleName);
    if (!allowed) {
        return {
            ok: false,
            response: NextResponse.json(
                { success: false, message: `Sin permiso para ${type}:${key}` },
                { status: 403 }
            )
        };
    }

    return { ok: true, context: { session: auth.session, roleName } };
}
