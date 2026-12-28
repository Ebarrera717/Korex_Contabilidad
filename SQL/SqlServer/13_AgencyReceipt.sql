IF OBJECT_ID('dbo.AgencyReceipt','U') IS NULL
CREATE TABLE dbo.AgencyReceipt (
 reference varchar(40) PRIMARY KEY,
 fingerprint varchar(64) NOT NULL,
 journal int NOT NULL UNIQUE REFERENCES dbo.JournalEntry(id)
);
GO
