CREATE OR ALTER PROCEDURE dbo.spReporteBalanceGeneral
    @companyId INT, @cutoff DATETIME2, @maxLevel INT
AS
BEGIN
    SET NOCOUNT ON;
    WITH totals AS (
        SELECT a.code AS accountCode, a.name AS accountName, a.[level], a.nature,
               SUM(i.debit) AS totalDebit, SUM(i.credit) AS totalCredit
        FROM dbo.JournalEntry j
        JOIN dbo.JournalEntryItem i ON i.journalEntryId = j.id
        JOIN dbo.Account child ON child.id = i.accountId AND child.allowsMovement = 1
        JOIN dbo.Account a ON LEFT(child.code,LEN(a.code)) = a.code
        WHERE j.companyId = @companyId AND j.status = 'POSTED' AND j.entryDate <= @cutoff
          AND LEFT(a.code,1) IN ('1','2','3') AND a.[level] <= @maxLevel
        GROUP BY a.code, a.name, a.[level], a.nature
    )
    SELECT *, CASE LEFT(accountCode,1) WHEN '1' THEN 'ACTIVO' WHEN '2' THEN 'PASIVO' ELSE 'PATRIMONIO' END AS class,
           CASE WHEN nature='DEBIT' THEN totalDebit-totalCredit ELSE totalCredit-totalDebit END AS balance
    FROM totals WHERE totalDebit>0 OR totalCredit>0 ORDER BY accountCode;
END;
GO

CREATE OR ALTER PROCEDURE dbo.spReporteLibroAuxiliar
    @companyId INT, @accountId INT, @startDate DATETIME2, @endDate DATETIME2, @thirdPartyId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    -- Calcular el acumulado antes de limitar las filas visibles al período.
    WITH history AS (
        SELECT j.id AS journalId, i.id AS itemId, j.entryDate, j.entryNumber, i.documentReference,
               t.documentNumber AS thirdPartyNit, t.fullName AS thirdPartyName,
               COALESCE(i.description,j.concept) AS description, i.debit, i.credit,
               SUM(CASE WHEN a.nature='DEBIT' THEN i.debit-i.credit ELSE i.credit-i.debit END)
                   OVER (ORDER BY j.entryDate,j.id,i.id ROWS UNBOUNDED PRECEDING) AS runningBalance
        FROM dbo.JournalEntry j
        JOIN dbo.JournalEntryItem i ON i.journalEntryId=j.id
        JOIN dbo.Account a ON a.id=i.accountId
        LEFT JOIN dbo.ThirdParty t ON t.id=i.thirdPartyId
        WHERE j.companyId=@companyId AND j.status='POSTED' AND i.accountId=@accountId
          AND j.entryDate<=@endDate AND (@thirdPartyId IS NULL OR i.thirdPartyId=@thirdPartyId)
    )
    SELECT entryDate, entryNumber, documentReference, thirdPartyNit, thirdPartyName,
           description, debit, credit, runningBalance
    FROM history WHERE entryDate>=@startDate ORDER BY entryDate,journalId,itemId;
END;
GO
