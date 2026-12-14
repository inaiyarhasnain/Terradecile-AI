"""Build the public demo from the bundled fixtures only. Never read tenant data."""
import json, sqlite3
from pathlib import Path
folder = Path(__file__).resolve().parent
db = sqlite3.connect(':memory:')
db.row_factory = sqlite3.Row
db.executescript((folder.parents[1]/'src/main/resources/db/migration/V4__fixtures.sql').read_text())
rows=db.execute("""
 select a.id, a.name, a.region, a.rep, a.zip, a.brand,
 sum(s.nrx+s.refills) as trx,sum(s.nrx) as nrx,sum(s.retail+s.institutional) as sales,
 (select count(*) from sample_accounts c where c.kind='HCP' and
 (c.direct=a.id or (c.direct is null and c.zip=a.zip))) as hcps
 from sample_areas a join sample_sales s on s.territory_id=a.id
 where s.period between '2026-01-01' and '2026-12-01'
 group by a.id order by sales desc
""")
(folder/'sample.json').write_text(json.dumps(list(map(dict,rows)),indent=2)+'\n')
