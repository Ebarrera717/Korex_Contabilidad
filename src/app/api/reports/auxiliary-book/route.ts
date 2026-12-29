import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/postgres';
import { executeSQLServerProcedure, getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';
import { boundary, validId } from '../report-params';

async function findAccount(sqlServer: boolean, id: number | null, code: string) {
  if (sqlServer) {
    const pool = await getSQLServerConnection();
    try {
      const request = pool.request().input('value', id ?? code);
      const result = await request.query(
        id === null
          ? 'SELECT id, code, allowsMovement FROM dbo.Account WHERE code=@value'
          : 'SELECT id, code, allowsMovement FROM dbo.Account WHERE id=@value',
      );
      return result.recordset[0];
    } finally {
      await pool.close();
    }
  }
  const result = await executeQuery(
    id === null
      ? 'SELECT id, code, "allowsMovement" FROM public."Account" WHERE code=$1'
      : 'SELECT id, code, "allowsMovement" FROM public."Account" WHERE id=$1',
    [id ?? code],
  );
  return result.rows[0];
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const companyId = Number(params.get('companyId') ?? 1);
  const id = params.has('accountId') ? Number(params.get('accountId')) : null;
  const code = params.get('accountCode')?.trim() ?? '';
  const thirdPartyId = params.has('thirdPartyId') ? Number(params.get('thirdPartyId')) : null;
  const year = new Date().getFullYear();
  const start = boundary(params.get('startDate') ?? `${year}-01-01`);
  const end = boundary(params.get('endDate') ?? `${year}-12-31`, true);
  const invalid = (message: string) => NextResponse.json({ success: false, message }, { status: 400 });
  if (!start || !end || start > end) return invalid('Verifique el intervalo de fechas.');
  if (!validId(companyId) || (thirdPartyId !== null && !validId(thirdPartyId)))
    return invalid('Empresa o tercero inválido.');
  if (id === null ? !code : !validId(id)) return invalid('Indique una cuenta válida.');
  try {
    const sqlServer = isSQLServerMode();
    const account = await findAccount(sqlServer, id, code);
    if (!account || (code && account.code !== code)) return invalid('La cuenta no coincide con el PUC.');
    if (!account.allowsMovement) return invalid('Elija una cuenta que admita movimientos.');
    const rows = sqlServer
      ? await executeSQLServerProcedure('spReporteLibroAuxiliar', {
          companyId,
          accountId: account.id,
          startDate: start.slice(0, -1),
          endDate: end.slice(0, -1),
          thirdPartyId,
        })
      : (
          await executeQuery('SELECT * FROM public."fnReporteLibroAuxiliar"($1, $2, $3, $4, $5)', [
            companyId,
            account.id,
            start,
            end,
            thirdPartyId,
          ])
        ).rows;
    return NextResponse.json({ success: true, accountCode: account.code, data: rows });
  } catch (error) {
    console.error('Error al consultar el libro auxiliar', error);
    return NextResponse.json(
      { success: false, message: 'No se pudo consultar el libro auxiliar.' },
      { status: 500 },
    );
  }
}
