# Places for data

## Which store

| The need | Take |
|---|---|
| Records that belong together and must agree | PostgreSQL, MySQL, SQL Server |
| One program, one machine, a phone, a game save | SQLite (WAL mode; one writer at a time) |
| Adding up millions of rows over few columns | DuckDB and Parquet files; ClickHouse, BigQuery and their like for many users |
| Quick, short-lived, may be lost | Redis or Valkey, never the only copy |
| Pictures, documents, backups | object storage, with the path and owner in the database |
| Search in text | the database's own full text first, a search engine when it falls short |
| Alike in meaning | a vector column beside the data (pgvector) before a store of its own |
| Readings by time | the usual database split by time; an extension when that is full |
| People edit it by hand | a sheet, one row one thing, one header row, imported with checks |

## Shapes that come back

- **Many to many:** a table of pairs with both keys as its key, and an index the other way round.
- **History:** a row for each change with from and to, or an append-only list of events and a table of what is true now.
- **Kinds of the same thing:** shared columns in one table, and a table for each kind's own. A JSON column for what truly varies and is never searched; what is searched becomes a column.
- **Many customers in one database:** the customer's key in every table, first in every index, and enforced by the database (row level security).
- **Deleted but kept:** a time of deletion, and unique rules that look only at the living. Check that every reader leaves them out.
- **Keys:** a meaningless key for the row and a unique rule on the natural one. Random UUIDs scatter writes; version 7 goes in order.
- **Counting often:** a summary table refreshed by a job, or by the same transaction. Say how old it may be.

## Indexes and plans

- `(customer, created)` serves one customer's newest; it serves a search by `created` alone poorly, if at all.
- Foreign keys do not get an index by themselves in PostgreSQL or SQLite: deleting a parent then reads the whole child table.
- A partial index for the few rows asked about (`where status = 'open'`), a covering one to spare the visit to the table.
- An index on `lower(email)` serves only a question written the same way.
- After loading much, refresh the statistics (`ANALYZE`).
- Split a table by time when old parts are dropped whole, or when it no longer fits in memory; hardly before a hundred million rows.

## Changing it while people use it

Expand, then contract: add the new beside the old and empty; write to both; copy the old rows over in small batches; compare; read from the new; stop writing the old; remove it in a later release. Each step up to stopping the old writes can be undone alone; after that, going back means copying the new rows over, and the removal needs a backup.

- Adding a column with a computed default, changing a type, or a plain index build can lock a large table. Set a short `lock_timeout`, and use the way that does not block.
- A backup counts once it has been restored somewhere. Take one before, and time the restoring.

## Bringing data in

Land it raw and unchanged with its source and time of arrival. Check it (columns, types, count, keys, dates in range). Then merge by key, so that the same file twice changes nothing. Bad rows go to a table of their own with the reason. CSV: say the encoding, separator and date order; watch for leading zeros, `1.234,50`, and dates a spreadsheet has changed.
