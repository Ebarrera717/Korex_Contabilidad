import { NextRequest, NextResponse } from 'next/server';
import { executePostgresQuery } from '@/lib/postgres';
import { getSQLServerConnection, isSQLServerMode } from '@/lib/sqlserver';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const startDate = searchParams.get('startDate') || null;
        const endDate = searchParams.get('endDate') || null;
        const documentTypeId = searchParams.get('documentTypeId') ? Number(searchParams.get('documentTypeId')) : null;
        const status = searchParams.get('status') || null;
        const accountId = searchParams.get('accountId') ? Number(searchParams.get('accountId')) : null;
        const accountFrom = searchParams.get('accountFrom') || null;
        const accountTo = searchParams.get('accountTo') || null;
        const thirdPartyId = searchParams.get('thirdPartyId') ? Number(searchParams.get('thirdPartyId')) : null;
        const costCenterId = searchParams.get('costCenterId') ? Number(searchParams.get('costCenterId')) : null;
        const documentReference = searchParams.get('documentReference') || null;
        const searchText = searchParams.get('searchText') || null;
        const minAmount = searchParams.get('minAmount') ? Number(searchParams.get('minAmount')) : null;
        const maxAmount = searchParams.get('maxAmount') ? Number(searchParams.get('maxAmount')) : null;
        const viewMode = (searchParams.get('viewMode') || 'DETAIL').toUpperCase();

        if (isSQLServerMode()) {
            const pool = await getSQLServerConnection();
            try {
                const request = pool.request();
                let where = 'WHERE 1=1';

                if (startDate) {
                    request.input('startDate', startDate);
                    where += ` AND CAST(j.[entryDate] AS DATE) >= CAST(@startDate AS DATE)`;
                }
                if (endDate) {
                    request.input('endDate', endDate);
                    where += ` AND CAST(j.[entryDate] AS DATE) <= CAST(@endDate AS DATE)`;
                }
                if (documentTypeId) {
                    request.input('docTypeId', documentTypeId);
                    where += ` AND j.[documentTypeId] = @docTypeId`;
                }
                if (status && status !== 'ALL') {
                    request.input('status', status);
                    where += ` AND j.[status] = @status`;
                }

                let query = '';
                if (viewMode === 'SUMMARY') {
                    if (thirdPartyId) {
                        request.input('tpId', thirdPartyId);
                        where += ` AND j.[thirdPartyId] = @tpId`;
                    }
                    if (searchText) {
                        request.input('searchText', `%${searchText}%`);
                        where += ` AND (j.[entryNumber] LIKE @searchText OR j.[concept] LIKE @searchText OR t.[fullName] LIKE @searchText)`;
                    }
                    if (minAmount !== null && !isNaN(minAmount)) {
                        request.input('minAmount', minAmount);
                        where += ` AND j.[totalDebit] >= @minAmount`;
                    }
                    if (maxAmount !== null && !isNaN(maxAmount)) {
                        request.input('maxAmount', maxAmount);
                        where += ` AND j.[totalDebit] <= @maxAmount`;
                    }

                    query = `
                        SELECT TOP 1000
                            j.[id],
                            j.[entryDate],
                            dt.[code] AS [documentTypeCode],
                            dt.[name] AS [documentTypeName],
                            j.[entryNumber],
                            j.[status],
                            t.[documentNumber] AS [thirdPartyDoc],
                            t.[fullName] AS [thirdPartyName],
                            j.[concept],
                            j.[totalDebit] AS [debit],
                            j.[totalCredit] AS [credit]
                        FROM dbo.[JournalEntry] j
                        INNER JOIN dbo.[DocumentType] dt ON dt.[id] = j.[documentTypeId]
                        LEFT JOIN dbo.[ThirdParty] t ON t.[id] = j.[thirdPartyId]
                        ${where}
                        ORDER BY j.[entryDate] DESC, j.[id] DESC
                    `;
                } else {
                    if (accountId) {
                        request.input('accountId', accountId);
                        where += ` AND l.[accountId] = @accountId`;
                    }
                    if (accountFrom) {
                        request.input('accountFrom', accountFrom);
                        where += ` AND a.[code] >= @accountFrom`;
                    }
                    if (accountTo) {
                        request.input('accountTo', accountTo);
                        where += ` AND a.[code] <= @accountTo`;
                    }
                    if (thirdPartyId) {
                        request.input('tpId', thirdPartyId);
                        where += ` AND COALESCE(l.[thirdPartyId], j.[thirdPartyId]) = @tpId`;
                    }
                    if (costCenterId) {
                        request.input('ccId', costCenterId);
                        where += ` AND l.[costCenterId] = @ccId`;
                    }
                    if (documentReference) {
                        request.input('docRef', `%${documentReference}%`);
                        where += ` AND l.[documentReference] LIKE @docRef`;
                    }
                    if (searchText) {
                        request.input('searchText', `%${searchText}%`);
                        where += ` AND (j.[entryNumber] LIKE @searchText OR j.[concept] LIKE @searchText OR l.[description] LIKE @searchText OR a.[code] LIKE @searchText OR a.[name] LIKE @searchText OR t.[fullName] LIKE @searchText)`;
                    }
                    if (minAmount !== null && !isNaN(minAmount)) {
                        request.input('minAmount', minAmount);
                        where += ` AND (l.[debit] >= @minAmount OR l.[credit] >= @minAmount)`;
                    }
                    if (maxAmount !== null && !isNaN(maxAmount)) {
                        request.input('maxAmount', maxAmount);
                        where += ` AND (l.[debit] <= @maxAmount AND l.[credit] <= @maxAmount)`;
                    }

                    query = `
                        SELECT TOP 2000
                            l.[id],
                            j.[id] AS [journalEntryId],
                            j.[entryDate],
                            dt.[code] AS [documentTypeCode],
                            j.[entryNumber],
                            j.[status],
                            a.[code] AS [accountCode],
                            a.[name] AS [accountName],
                            t.[documentNumber] AS [thirdPartyDoc],
                            t.[fullName] AS [thirdPartyName],
                            cc.[code] AS [costCenterCode],
                            cc.[name] AS [costCenterName],
                            l.[documentReference],
                            COALESCE(l.[description], j.[concept]) AS [description],
                            l.[baseAmount],
                            l.[debit],
                            l.[credit]
                        FROM dbo.[JournalEntryLine] l
                        INNER JOIN dbo.[JournalEntry] j ON j.[id] = l.[journalEntryId]
                        INNER JOIN dbo.[DocumentType] dt ON dt.[id] = j.[documentTypeId]
                        INNER JOIN dbo.[Account] a ON a.[id] = l.[accountId]
                        LEFT JOIN dbo.[ThirdParty] t ON t.[id] = COALESCE(l.[thirdPartyId], j.[thirdPartyId])
                        LEFT JOIN dbo.[CostCenter] cc ON cc.[id] = l.[costCenterId]
                        ${where}
                        ORDER BY j.[entryDate] DESC, j.[id] DESC, l.[lineNumber] ASC
                    `;
                }

                const res = await request.query(query);
                const rows = res.recordset || [];
                const totalDebit = rows.reduce((s: number, r: any) => s + Number(r.debit || 0), 0);
                const totalCredit = rows.reduce((s: number, r: any) => s + Number(r.credit || 0), 0);

                return NextResponse.json({
                    success: true,
                    data: rows,
                    totals: { totalDebit, totalCredit, count: rows.length }
                });
            } finally {
                await pool.close().catch(() => {});
            }
        }

        // PostgreSQL
        const params: any[] = [];
        const addParam = (val: any) => {
            params.push(val);
            return `$${params.length}`;
        };

        let where = 'WHERE 1=1';
        if (startDate) where += ` AND j."entryDate"::date >= ${addParam(startDate)}::date`;
        if (endDate) where += ` AND j."entryDate"::date <= ${addParam(endDate)}::date`;
        if (documentTypeId) where += ` AND j."documentTypeId" = ${addParam(documentTypeId)}`;
        if (status && status !== 'ALL') where += ` AND j.status = ${addParam(status)}`;

        let query = '';
        if (viewMode === 'SUMMARY') {
            if (thirdPartyId) where += ` AND j."thirdPartyId" = ${addParam(thirdPartyId)}`;
            if (searchText) {
                const p = addParam(`%${searchText}%`);
                where += ` AND (j."entryNumber" ILIKE ${p} OR j.concept ILIKE ${p} OR t."fullName" ILIKE ${p})`;
            }
            if (minAmount !== null && !isNaN(minAmount)) where += ` AND j."totalDebit" >= ${addParam(minAmount)}`;
            if (maxAmount !== null && !isNaN(maxAmount)) where += ` AND j."totalDebit" <= ${addParam(maxAmount)}`;

            query = `
                SELECT
                    j.id, j."entryDate", dt.code AS "documentTypeCode", dt.name AS "documentTypeName",
                    j."entryNumber", j.status, t."documentNumber" AS "thirdPartyDoc", t."fullName" AS "thirdPartyName",
                    j.concept, j."totalDebit" AS debit, j."totalCredit" AS credit
                FROM public."JournalEntry" j
                INNER JOIN public."DocumentType" dt ON dt.id = j."documentTypeId"
                LEFT JOIN public."ThirdParty" t ON t.id = j."thirdPartyId"
                ${where}
                ORDER BY j."entryDate" DESC, j.id DESC
                LIMIT 1000
            `;
        } else {
            if (accountId) where += ` AND l."accountId" = ${addParam(accountId)}`;
            if (accountFrom) where += ` AND a.code >= ${addParam(accountFrom)}`;
            if (accountTo) where += ` AND a.code <= ${addParam(accountTo)}`;
            if (thirdPartyId) where += ` AND COALESCE(l."thirdPartyId", j."thirdPartyId") = ${addParam(thirdPartyId)}`;
            if (costCenterId) where += ` AND l."costCenterId" = ${addParam(costCenterId)}`;
            if (documentReference) where += ` AND l."documentReference" ILIKE ${addParam(`%${documentReference}%`)}`;
            if (searchText) {
                const p = addParam(`%${searchText}%`);
                where += ` AND (j."entryNumber" ILIKE ${p} OR j.concept ILIKE ${p} OR l.description ILIKE ${p} OR a.code ILIKE ${p} OR a.name ILIKE ${p} OR t."fullName" ILIKE ${p})`;
            }
            if (minAmount !== null && !isNaN(minAmount)) {
                const p = addParam(minAmount);
                where += ` AND (l.debit >= ${p} OR l.credit >= ${p})`;
            }
            if (maxAmount !== null && !isNaN(maxAmount)) {
                const p = addParam(maxAmount);
                where += ` AND (l.debit <= ${p} AND l.credit <= ${p})`;
            }

            query = `
                SELECT
                    l.id, j.id AS "journalEntryId", j."entryDate", dt.code AS "documentTypeCode",
                    j."entryNumber", j.status, a.code AS "accountCode", a.name AS "accountName",
                    t."documentNumber" AS "thirdPartyDoc", t."fullName" AS "thirdPartyName",
                    cc.code AS "costCenterCode", cc.name AS "costCenterName",
                    l."documentReference", COALESCE(l.description, j.concept) AS description,
                    l."baseAmount", l.debit, l.credit
                FROM public."JournalEntryLine" l
                INNER JOIN public."JournalEntry" j ON j.id = l."journalEntryId"
                INNER JOIN public."DocumentType" dt ON dt.id = j."documentTypeId"
                INNER JOIN public."Account" a ON a.id = l."accountId"
                LEFT JOIN public."ThirdParty" t ON t.id = COALESCE(l."thirdPartyId", j."thirdPartyId")
                LEFT JOIN public."CostCenter" cc ON cc.id = l."costCenterId"
                ${where}
                ORDER BY j."entryDate" DESC, j.id DESC, l."lineNumber" ASC
                LIMIT 2000
            `;
        }

        const rows = await executePostgresQuery(query, params);
        const totalDebit = rows.reduce((s: number, r: any) => s + Number(r.debit || 0), 0);
        const totalCredit = rows.reduce((s: number, r: any) => s + Number(r.credit || 0), 0);

        return NextResponse.json({
            success: true,
            data: rows,
            totals: { totalDebit, totalCredit, count: rows.length }
        });
    } catch (err: any) {
        console.error('[API_ACCOUNTING_QUERY_ERROR]', err);
        return NextResponse.json({ success: false, message: err.message }, { status: 500 });
    }
}
