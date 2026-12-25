#!/usr/bin/env python3
"""Lấy lượt tài xế quẹt thẻ trên GPS3 (chỉ đọc) rồi gửi lên web để đối chiếu với người lái ghi trên Citybus.

    DIEUDO_MK='mật khẩu web' ~/.venv/bin/python cong-cu/quet-the.py [từ ngày] [đến ngày]      # yyyy-mm-dd, mặc định hôm qua

Chạy trên máy Mac của anh, vì dùng tài khoản GPS3 của ~/agent/bus_agent. Không ghi tên, SĐT hay mật khẩu vào repo.
"""
import collections, datetime, importlib.util, os, pathlib, re, sys, unicodedata

GOC = pathlib.Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sp = importlib.util.spec_from_file_location('lay_cong', GOC / 'lay-cong.py'); lc = importlib.util.module_from_spec(sp); sp.loader.exec_module(lc)
sys.path.insert(0, str(lc.BUS)); os.chdir(lc.BUS)
import gps3_api  # noqa: E402

bien = lambda v: re.sub(r'[^0-9A-Z]', '', str(v or '').upper())
def khong_dau(s):
    s = unicodedata.normalize('NFD', (s or '').replace('Đ', 'D').replace('đ', 'd'))
    return re.sub(r'\s+', ' ', re.sub(r'[^A-Z ]', '', ''.join(c for c in s if not unicodedata.combining(c)).upper())).strip()[:60]


def quet(c, xe, ngay):
    """{biển: [[phút vào, phút ra, tên, km]]} của 1 ngày, hỏi 1 lần cho mọi xe"""
    goc = datetime.datetime.combine(ngay, datetime.time())
    phut = lambda s: round((datetime.datetime.fromisoformat(s[:19]) - goc).total_seconds() / 60)
    r = c.post(f'{gps3_api.BASE}/api/v1/check-in-check-out-detail/page', timeout=120, json={
        'pageIndex': 0, 'pageSize': 5000, 'fromDate': f'{ngay}T00:00:00', 'toDate': f'{ngay}T23:59:59', 'vehicleIds': [v['id'] for v in xe.values()],
        'companyId': next(iter(xe.values())).get('companyId'), 'languageId': 1}).json()
    if r.get('statusCode') not in (200, 204):
        raise SystemExit(f'GPS3 trả lỗi {r.get("statusCode")} ngày {ngay}')
    d = r.get('data') or {}; ds = d if isinstance(d, list) else d.get('items') or []; ma = {str(v['id']): b for b, v in xe.items()}; kq = collections.defaultdict(list)
    for i in ds:
        b = ma.get(str(i.get('vehicleId')))
        if b and i.get('startTime') and i.get('endTime'):
            kq[b].append([max(0, phut(i['startTime'])), phut(i['endTime']), khong_dau(i.get('driverName')), round(float(i.get('totalKm') or 0), 1)])
    return dict(kq)


def main():
    ds = [x for x in sys.argv[1:] if not x.startswith('--')]; nay = datetime.datetime.now(lc.VN).date()
    tu = datetime.date.fromisoformat(ds[0]) if ds else nay - datetime.timedelta(1); den = datetime.date.fromisoformat(ds[1]) if len(ds) > 1 else tu
    c = gps3_api.login(); moi = {bien(v.get('privateCode')): v for v in gps3_api.online(c)}; the = lc.goi('dangNhap', os.environ['DIEUDO_MK'])
    while tu <= den:
        bs = {bien((t.get('vehicle') or {}).get('plate')) for r in lc.TUYEN for t in lc.chuyen(r, tu)} - {''}
        xe = {b: moi[b] for b in bs if b in moi}; q = quet(c, xe, tu); r = lc.goi('luuGps', tu.isoformat(), q, the=the)
        print(f"{tu}: {len(xe)} xe, {sum(map(len, q.values()))} lượt quẹt | {r['n']} chuyến, khớp {r['khop']}, không quẹt thẻ {r['khong']}, quên rút thẻ {r['quenThe']}, Citybus sai {r['lech']} chỗ", flush=True)
        tu += datetime.timedelta(1)


if __name__ == '__main__':
    main()
