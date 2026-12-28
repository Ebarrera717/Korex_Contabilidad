import { NextRequest, NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/api-auth';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';

export async function GET(req: NextRequest) {
    const auth = await requireApiSession(req);
    if (!auth.ok) return auth.response;
    const user = Number(auth.session.id);
    const ms = isSQLServerMode();
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth() + 1;
    const schema = ms ? 'dbo' : 'public';
    const query = `SELECT c."businessName", c."documentType", c."documentNumber", c."taxRegime", p.status
        FROM ${schema}."User" u
        LEFT JOIN ${schema}."Company" c ON u."companyId"=c.id AND c."isActive"=${ms ? 1 : 'true'}
        LEFT JOIN ${schema}."FiscalPeriod" p ON p."year"=${ms ? '@year' : '$2'} AND p."month"=${ms ? '@month' : '$3'}
        WHERE u.id=${ms ? '@id' : '$1'} AND u."isActive"=${ms ? 1 : 'true'}`;
    const pool = ms ? await getSQLServerConnection() : null;
    try {
        const [row] = pool
            ? (await pool.request().input('id', user).input('year', year).input('month', month).query(query)).recordset
            : await executePostgresQuery(query, [user, year, month]);
        if (!row) return NextResponse.json({message: 'Usuario inactivo'}, {status:403});
        const period = row.status === 'OPEN' ? 'Abierto' : row.status === 'CLOSED' ? 'Cerrado' : 'Sin apertura confirmada';
        return NextResponse.json({
            engine: ms ? 'SQL Server' : 'PostgreSQL',
            company: row.businessName || 'Sin empresa asignada',
            detail: [row.documentNumber && [row.documentType, row.documentNumber].filter(Boolean).join(' '), row.taxRegime].filter(Boolean).join(' • '),
            period: year + '-' + String(month).padStart(2, '0') + ' · ' + period,
            open: row.status === 'OPEN'
        }, {headers:{'Cache-Control':'private, no-store'}});
    } finally {
        await pool?.close();
    }
}
