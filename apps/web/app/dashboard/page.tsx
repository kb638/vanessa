'use client';

import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

type CallRow = {
  id: string;
  phone: string;
  direction: string;
  status: string;
  outcome: string | null;
  location: string | null;
  meta: any | null;
  createdAt: string;
  updatedAt: string;
};

export default function CallsPage() {
  const API = process.env.NEXT_PUBLIC_API_URL!;
  const [rows, setRows] = useState<CallRow[]>([]);
  const [connected, setConnected] = useState(false);

  // initial load
  useEffect(() => {
    if (!API) {
      console.error('Missing NEXT_PUBLIC_API_URL');
      return;
    }
    fetch(`${API}/calls`)
      .then(r => r.json())
      .then((data: CallRow[]) =>
        setRows(data.sort((a,b)=>+new Date(b.updatedAt)-+new Date(a.updatedAt)))
      )
      .catch(err => console.error('GET /calls failed:', err));
  }, [API]);

  // realtime socket
  useEffect(() => {
    if (!API) return;

    const socket = io(API, {
      transports: ['websocket'],
      // set this if your server uses a custom path; default is '/socket.io'
      // path: '/socket.io',
      // withCredentials: true, // only if you need cookies
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('hello', (p) => console.log('[socket] hello', p));

    socket.on('call:update', (call: CallRow) => {
      setRows(prev => {
        const i = prev.findIndex(r => r.id === call.id);
        if (i >= 0) {
          const next = prev.slice();
          next[i] = call;
          return next.sort((a,b)=>+new Date(b.updatedAt)-+new Date(a.updatedAt));
        }
        return [call, ...prev].sort((a,b)=>+new Date(b.updatedAt)-+new Date(a.updatedAt));
      });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('hello');
      socket.off('call:update');
      socket.close();
    };
  }, [API]);

  const badge = useMemo(() => (
    <span className={`px-2 py-1 rounded text-xs ${connected ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
      {connected ? 'live' : 'offline'}
    </span>
  ), [connected]);

  return (
    <main className="p-6">
      <header className="mb-4 flex items-center gap-3">
        <h1 className="text-2xl font-semibold">Calls</h1>
        {badge}
      </header>

      <div className="overflow-x-auto rounded border">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-3 py-2">Created</th>
              <th className="px-3 py-2">Phone</th>
              <th className="px-3 py-2">Direction</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Outcome</th>
              <th className="px-3 py-2">Location</th>
              <th className="px-3 py-2">Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} className="border-t hover:bg-gray-50">
                <td className="px-3 py-2">{new Date(r.createdAt).toLocaleString()}</td>
                <td className="px-3 py-2">{r.phone}</td>
                <td className="px-3 py-2">{r.direction}</td>
                <td className="px-3 py-2">{r.status}</td>
                <td className="px-3 py-2">{r.outcome ?? '—'}</td>
                <td className="px-3 py-2">{r.location ?? 'N/A'}</td>
                <td className="px-3 py-2">{new Date(r.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td className="px-3 py-6 text-neutral-500" colSpan={6}>No calls yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
