"""Runs the python blocks of data/new_lessons/sy75-feature-flags-config.md against independent references:
bucketing (nesting, uniformity, independence), evaluation order, never-throw client behaviour, conditional
fetches, and a propagation simulation."""
import re, sys, random, hashlib, itertools
src = open(sys.argv[1], encoding='utf-8').read()
ns = {}
for b in re.findall(r"```python\n(.*?)```", src, re.S):
    exec(b, ns)
bucket, evaluate, ConfigServer, FlagClient = ns['bucket'], ns['evaluate'], ns['ConfigServer'], ns['FlagClient']
valid_snapshot = ns['valid_snapshot']

def refused(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return True
    return False

def flag(key, salt='s', percent=None, serve=True, default=False, rules=(), enabled=True):
    f = {'key': key, 'salt': salt, 'enabled': enabled, 'default': default, 'rules': list(rules)}
    f['rollout'] = None if percent is None else {'percent': percent, 'serve': serve}
    return f

# ---- bucketing ---------------------------------------------------------------------------------------------------
assert all(0 <= bucket('f', 's', i) < 10000 for i in range(2000))
# golden values: sha256 of "s:f:u1", first 8 bytes big-endian, mod the bucket count. Any SDK must reproduce these exactly;
# another hash, another field order or another delimiter changes them.
assert bucket('f', 's', 'u1') == 2895 and bucket('f', 's', 'u1', buckets=100) == 95 and bucket('checkout', 'v2', 42) == 3197
assert int.from_bytes(hashlib.sha256(b's:f:u1').digest()[:8], 'big') % 10000 == 2895   # the stated string, hashed here
# ':' separates the fields, so it may not appear in a key or a salt: otherwise ('f:1', 's', '2') and ('f', 's', '1:2') collide
assert refused(bucket, 'f:1', 's', '2') and refused(bucket, 'a', 's:b', 'u')
assert not refused(bucket, 'f', 's', '1:2')                                  # the unit id is last, so it may contain ':'
diff_salt = sum(bucket('f', 's1', i) != bucket('f', 's2', i) for i in range(2000))
diff_key = sum(bucket('f1', 's', i) != bucket('f2', 's', i) for i in range(2000))
assert diff_salt > 1990 and diff_key > 1990                               # salt and flag key both feed the hash
N = 200_000
counts = [0] * 100
for i in range(N):
    counts[bucket('f', 's', i) // 100] += 1
assert max(abs(c - N / 100) for c in counts) < 5 * (N / 100) ** 0.5 * 1.0 + 1, counts   # about 5 sigma around 2,000

# ---- a ramp is nested, and exact at the ends -----------------------------------------------------------------------
ids = range(60_000)
def exposed(percent, key='f', salt='s'):
    f = flag(key, salt, percent)
    return {i for i in ids if evaluate(f, {'id': i})[0] is True}
prev = set()
for p in (0, 1, 5, 25, 50, 100):
    cur = exposed(p)
    assert prev <= cur, p                                                  # nobody leaves the rollout as it grows
    assert abs(len(cur) - len(ids) * p / 100) <= 5 * (len(ids) * p / 100 * (1 - p / 100)) ** 0.5 + 1, (p, len(cur))
    prev = cur
assert exposed(0) == set() and len(exposed(100)) == len(ids)              # 0% is nobody, 100% is everybody
# the flag key is in the hashed string, so two DIFFERENT flags split independently even when they share a salt
a, b = exposed(50, 'fa', 'sa'), exposed(50, 'fb', 'sb')
assert abs(len(a & b) / len(ids) - 0.25) < 0.01, len(a & b)
c, d = exposed(50, 'fa', 'same'), exposed(50, 'fb', 'same')              # different keys, one shared salt
assert c != d and abs(len(c & d) / len(ids) - 0.25) < 0.01, len(c & d)     # still about the product of the shares
# the same key and the same salt is the same flag: a second DEFINITION (other values served, other default, a rule nobody
# matches) still splits exactly the same users, because only key, salt and id are hashed
twin = flag('fa', 'same', 50, serve='new-ui', default='old-ui', rules=[{'when': {'tier': ['nobody']}, 'serve': 'x'}])
assert {i for i in ids if evaluate(twin, {'id': i}) == ('new-ui', 'SPLIT')} == c
# the salt re-randomises ONE flag: same key, new salt, about a quarter of users in both the old and the new 50% set
e = exposed(50, 'fa', 'fresh')
assert e != c and abs(len(c & e) / len(ids) - 0.25) < 0.01, len(c & e)

# ---- evaluation order -----------------------------------------------------------------------------------------------
rule_vip = {'when': {'tier': ['vip']}, 'serve': 'vip-value'}
rule_two = {'when': {'tier': ['pro', 'vip'], 'country': ['IN']}, 'serve': 'in-pro'}
f = flag('x', percent=100, serve='rolled', default='dflt', rules=[rule_vip, rule_two])
assert evaluate(f, {'id': 1, 'tier': 'vip'}) == ('vip-value', 'TARGETING_MATCH')   # rules beat the rollout
assert evaluate(f, {'id': 1, 'tier': 'pro', 'country': 'IN'}) == ('in-pro', 'TARGETING_MATCH')
assert evaluate(f, {'id': 1, 'tier': 'pro', 'country': 'US'}) == ('rolled', 'SPLIT')   # every attribute of a rule must match
assert evaluate(f, {'tier': 'free'}) == ('dflt', 'DEFAULT')                             # no id: cannot be bucketed, never crashes
assert evaluate(f, {'id': 1}) == ('rolled', 'SPLIT')                                     # no tier at all: the rules do not match, the rollout does
assert evaluate(f, {'id': 1, 'tier': 'pro'}) == ('rolled', 'SPLIT')                      # a rule attribute (country) missing: no match, no error
# fractional percentages are whole buckets (basis points): 0.07% is buckets 0 to 6, 0.14% is 0 to 13
def first_id(b):
    return next(i for i in itertools.count() if bucket('x', 's', i) == b)
for pct, inside, outside in ((0.07, 6, 7), (0.14, 13, 14), (5, 499, 500)):
    assert evaluate(flag('x', percent=pct, serve='on', default='off'), {'id': first_id(inside)}) == ('on', 'SPLIT'), pct
    assert evaluate(flag('x', percent=pct, serve='on', default='off'), {'id': first_id(outside)}) == ('off', 'DEFAULT'), pct
assert evaluate(flag('x', percent=0, default='dflt'), {'id': 1}) == ('dflt', 'DEFAULT')
off = flag('x', percent=100, default='dflt', rules=[rule_vip], enabled=False)
assert evaluate(off, {'id': 1, 'tier': 'vip'}) == ('dflt', 'DISABLED')                  # the kill switch beats every rule
assert evaluate(flag('x', rules=[{'when': {}, 'serve': 'all'}]), {'id': 1}) == ('all', 'TARGETING_MATCH')  # an empty condition matches everyone

# ---- the server and the client ---------------------------------------------------------------------------------------
snap1 = {'f': flag('f', percent=100, serve='on', default='off')}
server = ConfigServer(snap1)
assert server.fetch(None, 0) == (200, snap1, 1)
assert server.fetch(1, 1) == (304, None, 1)                              # unchanged: no body
server.publish({'f': flag('f', percent=100, serve='on2', default='off')})
assert server.fetch(1, 2)[0] == 200 and server.fetch(2, 3)[0] == 304
assert server.full_sends == 2 and server.fetches == 4

server = ConfigServer(snap1, outages=[(100, 200)])
cl = FlagClient(server, poll_interval=30, phase=0)
assert cl.get('f', {'id': 1}, 'builtin') == ('builtin', 'ERROR')           # before the first fetch: the caller's default
cl.tick(0)
assert cl.get('f', {'id': 1}, 'builtin') == ('on', 'SPLIT')
assert cl.get('nope', {'id': 1}, 'builtin') == ('builtin', 'ERROR')        # an unknown flag is an error, not a crash
cl.tick(10)
assert server.fetches == 1                                                # not due yet: no request
cl.tick(30); cl.tick(60); cl.tick(90)
assert server.fetches == 4 and server.full_sends == 1                     # three conditional polls, no repeated bodies
assert cl.get('f', {'id': 1}, 'builtin') == ('on', 'SPLIT')                # a 304 is a success: the client is current, not STALE
cl.tick(120)                                                            # during the outage
assert cl.get('f', {'id': 1}, 'builtin') == ('on', 'STALE')                # last good config, labelled as possibly out of date
server.publish({'f': flag('f', percent=100, serve='on2', default='off')})
cl.tick(150)
assert cl.get('f', {'id': 1}, 'builtin') == ('on', 'STALE')                # still down
cl.tick(210)
assert cl.get('f', {'id': 1}, 'builtin') == ('on2', 'SPLIT')               # recovered, new value seen, no longer stale
assert ConfigServer(snap1, outages=[(10, 20)]).fetch(None, 20)[0] == 200  # an outage [s, e) ends at e
try:
    ConfigServer(snap1, outages=[(10, 20)]).fetch(None, 19)
    raise SystemExit('a fetch inside an outage must fail')
except ConnectionError:
    pass
# any failure, not only a refused connection, keeps the last good snapshot and labels it STALE; tick never raises
class FlakyServer(ConfigServer):
    def fetch(self, etag, now):
        if 30 <= now < 90:
            raise TimeoutError('slow config service')
        if 90 <= now < 120:
            raise OSError('reset by peer')
        return super().fetch(etag, now)
fl = FlagClient(FlakyServer(snap1), poll_interval=30)
fl.tick(0)
fl.tick(30)
assert fl.get('f', {'id': 1}, 'builtin') == ('on', 'STALE')
fl.tick(90)
assert fl.get('f', {'id': 1}, 'builtin') == ('on', 'STALE')
fl.tick(120)
assert fl.get('f', {'id': 1}, 'builtin') == ('on', 'SPLIT')
# a 200 whose body is broken never replaces the last good copy: it is rejected and the old snapshot is served as STALE
good = {'f': flag('f', percent=100, serve='on', default='off')}
for broken in (None, [], {'f': {'key': 'f'}}, {'f': flag('g', percent=100)}, {'f': 'on'}, {'f': flag('f', salt='a:b', percent=100)}):
    assert not valid_snapshot(broken), broken
    srv = ConfigServer(good)
    c2 = FlagClient(srv, poll_interval=30)
    c2.tick(0)
    srv.publish(broken)
    c2.tick(30)
    assert c2.get('f', {'id': 1}, 'builtin') == ('on', 'STALE'), broken
    srv.publish({'f': flag('f', percent=100, serve='on2', default='off')})
    c2.tick(60)
    assert c2.get('f', {'id': 1}, 'builtin') == ('on2', 'SPLIT'), broken   # the next good publish is taken as usual
assert valid_snapshot(good) and valid_snapshot({})
# a client that never got a good snapshot answers with the caller's default
bad = FlagClient(ConfigServer({'g': {'key': 'g'}}), poll_interval=1)
bad.tick(0)
assert bad.get('g', {'id': 1}, 'safe') == ('safe', 'ERROR')
# a flag that is well-formed enough to load but breaks evaluation (a string percent raises TypeError) never raises out of get()
odd = {'g': {'key': 'g', 'salt': 's', 'default': 'safe', 'rollout': {'percent': '50', 'serve': 'x'}}}
assert valid_snapshot(odd)
bad = FlagClient(ConfigServer(odd), poll_interval=1)
bad.tick(0)
assert bad.get('g', {'id': 1}, 'safe') == ('safe', 'ERROR')

# ---- propagation: a publish reaches clients within one interval, half of it on average ---------------------------------
def propagation(period, n, seed, step=0.25):
    rnd = random.Random(seed)
    srv = ConfigServer({'f': flag('f', percent=100, serve='on', default='off')})
    clients = [FlagClient(srv, period, phase=rnd.uniform(0, period)) for _ in range(n)]
    t, t_pub, seen = 0.0, 4 * period, {}
    while len(seen) < n:
        if abs(t - t_pub) < step / 2:
            srv.publish({'f': flag('f', percent=100, serve='off-now', default='off', enabled=False)})   # the kill switch
        for i, c in enumerate(clients):
            c.tick(t)
            if t >= t_pub and i not in seen and c.get('f', {'id': 1}, 'builtin')[1] == 'DISABLED':
                seen[i] = t - t_pub
        t += step
    return list(seen.values())
for period in (30, 5):
    lag = propagation(period, 600, seed=period)
    mean = sum(lag) / len(lag)
    assert abs(mean - period / 2) < period * 0.05, (period, mean)
    assert max(lag) <= period + 0.25, (period, max(lag))   # one interval plus the quarter-second simulation step

# ---- an outage does not multiply polls: a failed client still waits its interval before retrying -----------------
class CountingServer(ConfigServer):
    attempts = 0
    def fetch(self, etag, now):
        self.attempts += 1
        return super().fetch(etag, now)
srv = CountingServer({'f': flag('f', percent=100, serve='on', default='off')}, outages=[(10, 400)])
cl = FlagClient(srv, poll_interval=30, phase=0)
cl.tick(0)
before = srv.attempts
for t in range(10, 400):                                                  # a tick every second through the outage
    cl.tick(t)
assert srv.attempts - before == 13, srv.attempts - before                 # exactly one attempt per interval (30, 60, ..., 390), not one per tick
assert cl.get('f', {'id': 1}, 'builtin') == ('on', 'STALE')
for stale_text in ("If the snapshot is missing, stale or malformed, the caller's own default is the answer",
                   'The fleet applies whatever snapshot it receives', '(the model has no validator)',
                   'an evaluation might raise | `get` catches it'):
    assert stale_text not in src, 'lesson text still contains stale wording: %r' % stale_text
for figure in ('2895', 'basis points', 'TimeoutError', 'STALE'):
    assert figure in src, 'lesson text is missing: %r' % figure
print("sy75 code checks passed")
