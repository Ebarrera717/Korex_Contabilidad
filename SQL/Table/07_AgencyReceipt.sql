CREATE TABLE IF NOT EXISTS public."AgencyReceipt" (
 reference varchar(40) PRIMARY KEY,
 fingerprint varchar(64) NOT NULL,
 journal integer NOT NULL UNIQUE REFERENCES public."JournalEntry"(id)
);
