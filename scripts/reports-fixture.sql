BEGIN;
WITH entries AS (
 INSERT INTO "JournalEntry" ("companyId","documentTypeId","entryNumber","entryDate",concept,status,"createdById","totalDebit","totalCredit")
 SELECT 1,1,num,dt::timestamp,'Prueba de corte',st,1,amount,amount FROM (VALUES
 ('PR-0','2025-12-31','POSTED',20),
 ('PR-1','2026-01-01','POSTED',100),
 ('PR-2','2026-12-31 23:59:59.999','POSTED',30),
 ('PR-3','2027-01-01','POSTED',500),
 ('PR-4','2026-12-01','DRAFT',400),
 ('PR-5','2026-02-01','ANNULLED',800)) x(num,dt,st,amount)
 RETURNING id, "totalDebit" AS amount
)
INSERT INTO "JournalEntryItem" ("journalEntryId","accountId",debit,credit)
SELECT id,25,amount,0 FROM entries UNION ALL SELECT id,32,0,amount FROM entries;
COMMIT;
