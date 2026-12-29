import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/postgres';

import { executeSQLServerProcedure, isSQLServerMode } from '@/lib/sqlserver';
import { boundary, validId } from '../report-params';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = Number(searchParams.get('companyId') ?? 1);
    const cutoff = boundary(
      searchParams.get('cutoffDate') ?? searchParams.get('endDate') ?? new Date().toISOString(),
      true,
    );
    const maxLevel = Number(searchParams.get('level') ?? 3);
    if (!cutoff || !validId(companyId) || !validId(maxLevel)) {
      return NextResponse.json(
        { success: false, message: 'Revise empresa, fecha de corte y nivel.' },
        { status: 400 },
      );
    }
    const accounts = isSQLServerMode()
      ? await executeSQLServerProcedure('spReporteBalanceGeneral', {
          companyId,
          cutoff: cutoff.slice(0, -1),
          maxLevel,
        })
      : (
          await executeQuery('SELECT * FROM public."fnReporteBalanceGeneral"($1, $2, $3)', [
            companyId,
            cutoff,
            maxLevel,
          ])
        ).rows;
    let totalActivo = 0;
    let totalPasivo = 0;
    let totalPatrimonio = 0;

    accounts.forEach((acc: { class: string; level: number; balance: string }) => {
      if (acc.class === 'ACTIVO' && acc.level === 1) totalActivo += Number(acc.balance);
      if (acc.class === 'PASIVO' && acc.level === 1) totalPasivo += Number(acc.balance);
      if (acc.class === 'PATRIMONIO' && acc.level === 1) totalPatrimonio += Number(acc.balance);
    });

    return NextResponse.json({
      success: true,
      data: accounts,
      summary: {
        totalActivo,
        totalPasivo,
        totalPatrimonio,
        equationBalance: Math.abs(totalActivo - (totalPasivo + totalPatrimonio)) < 0.01,
      },
    });
  } catch (error) {
    console.error('Error al generar el balance', error);
    return NextResponse.json({ success: false, message: 'No se pudo generar el balance.' }, { status: 500 });
  }
}
