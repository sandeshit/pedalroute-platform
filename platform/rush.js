// Morning rush: riders asking for routes back to back, each waiting for the answer.
import http from 'k6/http';

export const options = {
  vus: Number(__ENV.RIDERS || 16),
  duration: '90m',
  discardResponseBodies: true,
};

export default function () {
  const from = Math.floor(Math.random() * 100) + 1;
  const to = ((from + Math.floor(Math.random() * 98)) % 100) + 1;
  http.get(`http://pedalroute.default/route?from=${from}&to=${to}`);
}
