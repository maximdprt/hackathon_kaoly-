# Communications backend (emails, Teams, calls)

```
python -I backend/etl/clean_comms.py          # ~30 s, stdlib only
# data room path: --data <…/data> or $BREVANE_DATA, default ../kaoly-hackathon-2026/data
```

Writes `backend/out/{emails,teams_messages,calls}.csv`; `backend/sql/02_comms_schema.sql` creates the
`brevane.emails`, `brevane.teams_messages`, `brevane.calls` tables. `backend/etl/load.py` then loads them
(CSV with header, empty unquoted field = NULL, `text[]` as `{"a","b"}`, timestamps carry their Paris offset).

| table | rows | key | source |
|---|---|---|---|
| emails | 37 462 | `email_id` (M…) | messagerie/courriels.jsonl |
| teams_messages | 10 830 | `message_id` (T…) | messagerie/teams.jsonl |
| calls | 93 113 | `call_id` = `CALL-0000001`… in file order (the source has no id) | telephonie/appels_aircall.csv |

No rows dropped (no duplicate ids, no missing dates).

## Join keys for agents
Every email / Teams message has `text[]` columns, GIN-indexed where it matters:
`client_ids`, `invoice_refs` (FA…/LY-F…), `quote_refs` (DV…/DLY-…), `contract_refs` (CT-IDF/CT-LY-…),
`visit_refs`, `equipment_ids`, `part_refs` (COMP-POL-100…), `warranty_refs` (GAR-…, emails only).
Query: `where client_ids @> array['CLI-21642']`, `where invoice_refs && array['LY-F2025-00072']`.

`client_ids` on messages never come as ids in the text (the source text holds none). They come from:
- `email`: the other party's address equals a Paris (Sellsy) CRM email. Lyon EBP has no email column.
- `name`: an exact (case-insensitive) CRM client name in the subject/body, e.g. "Re: panne Le Comptoir de Jeanne II 30".
`client_match` says which. 29 081 / 37 462 emails and 1 468 Teams messages are linked. 4 332 emails get
more than one id (shared CRM emails, the same name in Paris and Lyon). Agents should treat those as candidates.

Calls: `client_id` is Aircall's own match (blank on 39 558 calls). `client_id_inferred` fills a blank when the
caller number maps to exactly one client (CRM phones + other calls): +24 969 calls, 78 524 linked in total.
That rule matched the raw client_ref on 100 % of 39 414 known calls.
`reason` is the Aircall tag (NULL when blank, ~30 %). `note` is the agent's free text.

## Other columns
- `site` ('idf'/'lyon'): emails come from the mailbox (sav@ → idf, sav-lyon@ → lyon), else from the refs and
  client ids when they agree. Teams comes from the channel (#dispatch-idf, #dispatch-lyon, #lyon), else from the refs.
  Calls come from the queue (SAV IDF / SAV Lyon), else from the client id prefix. Otherwise NULL.
- emails: `direction` is inbound/outbound/internal, from the @brevane-fc.fr domain. `counterparty_address` is the
  customer or supplier side. `attachment_names` holds filenames only, because the data room has no files.
- French full text: the `fts` generated tsvector column (GIN) on emails (subject + body) and Teams (body), e.g.
  `where fts @@ websearch_to_tsquery('french', 'facture erreur contrat')`.

## Security
RLS is enabled with no policies, and everything is revoked from `anon` / `authenticated`. Only the service role reads these tables.
