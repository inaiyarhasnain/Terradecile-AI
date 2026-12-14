"""Run against a disposable Compose environment with the local demo profile."""
from http.cookiejar import CookieJar
import json
import sys
import time
import urllib.request as http
import urllib.error
import uuid

base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8080'
class Client:
    def __init__(self):
        self.browser = http.build_opener(http.HTTPCookieProcessor(CookieJar()))
        self.token = self.call('/session')['token']
        self.email = 'smoke-' + uuid.uuid4().hex + '@example.org'

    def call(self, route, payload=None, expected=200):
        data = None if payload is None else json.dumps(payload).encode()
        req = http.Request(base+'/api'+route, data, {
            'Content-Type':'application/json', 'X-CSRF-TOKEN':getattr(self, 'token', '')})
        try:
            response = self.browser.open(req, timeout=30)
        except urllib.error.HTTPError as e:
            response = e
        assert response.status == expected, (route, response.status, expected)
        raw = response.read()
        if raw and response.status == 200:
            return json.loads(raw)

    def register(self, role='ADMIN', code=''):
        self.call('/register?start=true',dict(email=self.email, password=uuid.uuid4().hex,
            name='Example Tester', organization='Synthetic', jobTitle='Tester',designation=role,code=code))
        current = self.call('/session')
        self.token = current['token']
        assert current['user']['role'] == role

def main():
    for _ in range(100):
        try:
            with http.urlopen(base+'/actuator/health',timeout=4) as r:
                if r.status == 200: break
        except OSError:
            time.sleep(2)
    admin = Client()
    admin.call('/workspace', expected=401)
    admin.register()
    workspace = admin.call('/workspace?split=true')
    assert len(workspace['customers']) == 600 and not workspace['sales']
    assert len(admin.call('/sales')) == 1200
    assert len(admin.call('/team/list')) == 1
    assert admin.call('/assistant',dict(message='Plan priority calls'))['intent']=='PLAN'
    admin.call('/billing/checkout',dict(plan='PRO'),503)
    doctor = Client()
    code = admin.call('/team/invite',dict(email=doctor.email,role='DOCTOR',scope='2'))['code']
    doctor.register('DOCTOR',code)
    doctor.call('/sales',expected=403)
    doctor.call('/notifications',expected=403)
    admin.call('/calls',dict(ids=[2], planned=True))
    assert doctor.call('/doctor/visits')[0]['planned']
    doctor.call('/doctor/visits',dict(response='ACCEPTED'))
    for _ in range(60):
        feed=admin.call('/notifications')
        if any(e['kind']=='doctor.visit.responded' for e in feed): break
        time.sleep(1)
    else: raise AssertionError('Notification delivery timed out')
    assert len(set(e['id'] for e in feed))==len(feed)
    assert sum(e['kind']=='user.registered' for e in feed)==2
    other=Client()
    other.register()
    assert not {e['id'] for e in other.call('/notifications')} & {e['id'] for e in feed}
    admin.call('/logout',{},204)
    admin.call('/sales',expected=401)
    print('PASS across eight services, shared sessions, role isolation, visits, event delivery and logout')

if __name__=='__main__':
    main()
