"""Disrupt only a disposable test stack. Set COMPOSE_FILE=compose.services.yaml."""
import os
import subprocess
import time
from smoke import Client
if os.environ.get("COMPOSE_FILE") != "compose.services.yaml":
    raise SystemExit("Use only on the disposable services Compose stack")
def compose(*args):
    return subprocess.check_output(["docker","compose",*args], text=True).strip()
def sql(query):
    return compose("exec","-T","db","psql","-U","terra","-Atc",query)

client=Client()
client.register()
compose("stop","kafka")
try:
    client.call('/calls',dict(ids=[2],planned=True))
    assert int(sql("select count(*) from event_outbox where kind='calls.updated'"))>0
    assert not any(e['kind']=='calls.updated' for e in client.call('/notifications'))
finally:
    compose("start","kafka")
for _ in range(90):
    rows=[e for e in client.call('/notifications') if e['kind']=='calls.updated']
    if rows: break
    time.sleep(1)
assert len(rows)==1
from uuid import UUID
event=str(UUID(rows[0]['id']))
sql(f"insert into event_outbox(id,org,kind) select id,org,kind from notifications where id='{event}'")
for _ in range(30):
    if sql(f"select count(*) from event_outbox where id='{event}'")=='0': break
    time.sleep(1)
else: raise AssertionError("Replay was not published")
client.call('/calls',dict(ids=[2],planned=False))
for _ in range(30):
    rows=[e for e in client.call('/notifications') if e['kind']=='calls.updated']
    if len(rows)>=2: break
    time.sleep(1)
assert len(rows)==2 and len({e['id'] for e in rows})==2
print("PASS outage recovery, replay deduplication and continued consumption")
