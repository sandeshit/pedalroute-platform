import http from 'k6/http';

export const options = { vus: 2, duration: '90s' };

export default function () {
  const from = Math.floor(Math.random() * 100) + 1;
  const to = Math.floor(Math.random() * 100) + 1;
  if (from === to) return;
  const url = 'http://pedalroute.default/route?from=' + from + '&to=' + to;
  const res = http.get(url, { timeout: '10s' });
  if (res.status !== 200) console.log('FAILED: ' + res.error);
}
