#!/usr/bin/env python3
"""Lấy số chuyến chạy thật của từng người trên Citybus (chỉ đọc) rồi đưa lên web điều độ.

    DIEUDO_MK='mật khẩu web' python3 cong-cu/lay-cong.py [từ ngày] [đến ngày]      # yyyy-mm-dd, mặc định: hôm qua và hôm nay
    python3 cong-cu/lay-cong.py 2026-12-01 2026-12-25 --xem                        # chỉ xem, không đưa lên

Chạy trên máy Mac của anh vì cần công cụ ~/agent/bus_agent (đã đăng nhập Citybus). Không ghi tên, SĐT hay mật khẩu vào repo.
Tính 1 chuyến cho lái xe và 1 cho tiếp viên khi chuyến đã chạy: FINISHED, IN_PROGRESS, và PROPOSE_LOST_TRIP (đề xuất mất chuyến, xe vẫn có chạy).
"""
import collections, datetime, json, os, pathlib, re, subprocess, sys, urllib.request

BUS = pathlib.Path.home() / 'agent' / 'bus_agent'
TUYEN = {'30': 218, '55': 223, '157': 170, '158': 171}
CHAY = {'FINISHED', 'IN_PROGRESS', 'PROPOSE_LOST_TRIP'}
API = re.search(r"https://script\.google\.com/macros/s/[\w-]+/exec", (pathlib.Path(__file__).parent.parent / 'index.html').read_text()).group(0)
VN = datetime.timezone(datetime.timedelta(hours=7))


def chuyen(tuyen, ngay):
    a = int(datetime.datetime.combine(ngay, datetime.time(), VN).timestamp() * 1000)
    ra = subprocess.run(['./bus', 'api.py', 'futa', f'/bus-management/routes/{TUYEN[tuyen]}/trips', f'from={a}', f'to={a + 86399999}', 'page=0', 'size=500', '--max=8000000'],
                        cwd=BUS, capture_output=True, text=True).stdout
    o = json.JSONDecoder(strict=False).raw_decode(ra[ra.index('{'):])[0]
    if o.get('http') != 200:
        raise SystemExit(f'Citybus trả lỗi {o.get("http")} cho tuyến {tuyen} ngày {ngay}')
    d = o['body']['data']
    return d if isinstance(d, list) else d['items']


def bo_trung(ds):  # đề xuất mất chuyến rồi ghi lại chuyến mới thì Citybus giữ 2 dòng cùng lịch chạy (cùng chiều, hoặc cùng xe): chỉ lấy dòng đã chạy
    h = lambda t: (t.get('schedule') or {}).get('start_time')
    k = lambda t: {('chiều', (t.get('line') or {}).get('id'), h(t)), ('xe', (t.get('vehicle') or {}).get('plate'), h(t))}
    co = set().union(*(k(t) for t in ds if t.get('status') in ('FINISHED', 'IN_PROGRESS')))
    return [t for t in ds if t.get('status') != 'PROPOSE_LOST_TRIP' or not k(t) & co]


def dem(ds, ten):
    c = collections.Counter()
    ds = bo_trung(ds)
    for t in ds:
        if t.get('status') in CHAY:
            for vai in ('driver', 'conductor'):
                p = t.get(vai) or {}
                if str(p.get('employee_id') or '').isdigit() and 'mất chuy' not in (p.get('full_name') or '').lower():
                    c[str(p['employee_id'])] += 1
                    ten[str(p['employee_id'])] = [p.get('full_name') or '', 'LX' if vai == 'driver' else 'TV']
    return dict(c)


def goi(ham, *a, the=''):
    r = json.load(urllib.request.urlopen(urllib.request.Request(API, json.dumps({'ham': ham, 'a': a, 'the': the}).encode()), timeout=90))
    if not r['ok']:
        raise SystemExit('Web báo lỗi: ' + r['loi'])
    return r['kq']


def main():
    ds = [x for x in sys.argv[1:] if not x.startswith('--')]
    nay = datetime.datetime.now(VN).date()
    tu = datetime.date.fromisoformat(ds[0]) if ds else nay - datetime.timedelta(1)
    den = datetime.date.fromisoformat(ds[1]) if len(ds) > 1 else nay if not ds else tu
    kq, ten = [], {}
    while tu <= den:
        dong = []
        for t in TUYEN:
            c = dem(chuyen(t, tu), ten)
            if c:
                kq.append({'ngay': tu.isoformat(), 'tuyen': t, 'c': c})
            dong.append(f'{t}: {sum(c.values())} lượt/{len(c)} người')
        print(tu, ' | '.join(dong), flush=True)
        tu += datetime.timedelta(1)
    if '--xem' in sys.argv:
        pathlib.Path('/tmp/cong-dieudo.json').write_text(json.dumps(kq))
        return
    the = goi('dangNhap', os.environ['DIEUDO_MK'])
    print('Đã đưa lên web:', goi('luuCong', kq, ten, the=the), 'ngày-tuyến')


if __name__ == '__main__':
    main()
