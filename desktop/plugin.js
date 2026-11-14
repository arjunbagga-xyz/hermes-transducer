import { PANES_AREA, STATUSBAR_AREAS, TRANSCRIPT_DIRECTIVE_AREA, host } from '@hermes/plugin-sdk';
import { useState, useEffect, useMemo } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

function TransducerDirectiveCard({ attrs }) {
  const [expanded, setExpanded] = useState(true);
  const payload = useMemo(() => {
    try { return typeof attrs === 'string' ? JSON.parse(attrs) : (attrs || {}); } catch { return {}; }
  }, [attrs]);
  const primaryM = payload.primary_m != null ? String(payload.primary_m) : 'no data';
  const resCm = payload.resolution_cm != null ? String(payload.resolution_cm) : '5.76';
  const hInf = payload.h_inf != null ? String(payload.h_inf) : '0.9997';
  const proximity = payload.proximity === 'true' || payload.proximity === true;

  return jsxs('div', {
    style: {
      border: '1px solid var(--ui-stroke-secondary, var(--ui-border))',
      borderRadius: '10px',
      background: proximity ? 'rgba(255, 107, 107, 0.10)' : 'var(--card, var(--ui-surface-2))',
      color: 'var(--foreground, var(--ui-text-primary))',
      padding: '10px 14px',
      margin: '4px 0',
      fontSize: '12px',
      borderLeft: proximity ? '4px solid var(--ui-accent)' : '1px solid var(--ui-stroke-secondary, var(--ui-border))',
    },
    children: [
      jsxs('div', {
        onClick: () => setExpanded(!expanded),
        style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: '8px' },
        children: [
          jsxs('div', {
            style: { display: 'flex', alignItems: 'center', gap: '8px' },
            children: [
              jsx('span', { style: { fontFamily: 'var(--ui-font-mono)', color: 'var(--ui-accent)', fontWeight: 700 }, children: primaryM === 'no data' ? '🦇 no data' : `🦇 ${primaryM} m` }),
              jsx('span', { style: { fontWeight: 600 }, children: 'transducer · 20kHz LFM Sonar & OS CSPRNG' }),
            ],
          }),
          jsx('span', { style: { fontFamily: 'var(--ui-font-mono)', fontSize: '11px', color: 'var(--ui-text-secondary)' }, children: `ΔR=${resCm}cm · H_∞=${hInf} ${expanded ? '▲' : '▼'}` }),
        ],
      }),
      expanded && jsx('div', {
        style: { marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--ui-stroke-secondary, var(--ui-border))' },
        children: jsxs('svg', {
          width: '100%',
          height: '96',
          viewBox: '0 0 500 96',
          preserveAspectRatio: 'xMidYMid meet',
          style: { display: 'block' },
          children: [
            jsx('rect', { x: 10, y: 8, width: 480, height: 64, rx: 6, fill: 'none', stroke: 'var(--ui-stroke-secondary, var(--ui-border))' }),
            jsx('polyline', { fill: 'none', stroke: 'var(--ui-accent)', strokeWidth: '2.4', points: '18,64 55,58 95,62 135,16 165,54 220,62 295,36 330,60 410,64 480,65' }),
            jsx('circle', { cx: 135, cy: 16, r: '4.2', fill: 'var(--ui-accent)' }),
            jsx('text', { x: 148, y: 22, fill: 'var(--ui-text-primary)', fontSize: '11', fontFamily: 'var(--ui-font-mono)', fontWeight: 600, children: primaryM === 'no data' ? 'No reflector detected' : `Primary Echo: ${primaryM}m` }),
            jsx('text', { x: 14, y: 88, fill: 'var(--ui-text-secondary)', fontSize: '10.5', fontFamily: 'var(--ui-font-mono)', children: 'R&D FMCW Sonar · Cepstrum Kurtosis · OS CSPRNG' }),
          ],
        }),
      }),
    ],
  });
}

function statCard(label, value, sub) {
  return jsx('div', {
    style: { flex: 1, background: 'var(--ui-surface-2)', padding: '6px 8px', borderRadius: '4px', border: '1px solid var(--ui-stroke-secondary, var(--ui-border))' },
    children: jsxs('div', { children: [
      jsx('div', { style: { fontSize: '10px', color: 'var(--ui-text-secondary)' }, children: label }),
      jsx('div', { style: { fontWeight: 600, color: 'var(--ui-text-primary)', fontFamily: 'var(--ui-font-mono)' }, children: value + sub }),
    ] }),
  });
}

function VelvetTransducerPane() {
  const [lastFrame, setLastFrame] = useState(null);
  useEffect(() => {
    const handleEvent = (e) => { if (e && e.payload) setLastFrame(e.payload); };
    host.onEvent('plugin.transducer.sonar_ping', handleEvent);
    host.onEvent('plugin.transducer.rnd_stream_frame', handleEvent);
    return () => { host.offEvent?.('plugin.transducer.sonar_ping', handleEvent); host.offEvent?.('plugin.transducer.rnd_stream_frame', handleEvent); };
  }, []);

  const sonar = lastFrame?.fmcw_sonar ?? {};
  const vib = lastFrame?.cepstrum_vibrometer ?? {};
  const trng = lastFrame?.silicon_and_trng ?? {};

  return jsx('div', { className: 'p-2 text-xs', children: jsxs('div', {
    style: { border: '1px solid var(--ui-stroke-secondary, var(--ui-border))', borderRadius: '8px', padding: '10px', background: 'var(--card, var(--ui-surface-2))' },
    children: [
      jsx('div', { style: { fontWeight: 600, color: 'var(--ui-accent)', marginBottom: '8px', fontSize: '12px' }, children: '🦇 Velvet Transducer — Live Telemetry' }),
      jsx('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '11px', marginBottom: '6px' }, children: [
        statCard('Primary Range', (sonar.primary_reflector_m != null ? sonar.primary_reflector_m.toFixed(2) : '—'), ' m'),
        statCard('Fan RPM', (vib.fan_rpm != null ? vib.fan_rpm.toFixed(0) : '—'), ' rpm'),
        statCard('H∞', (trng.min_entropy_h_inf != null ? trng.min_entropy_h_inf.toFixed(3) : '—'), ''),
      ] }),
      jsx('div', { style: { fontSize: '10px', color: 'var(--ui-text-secondary)', marginTop: '6px' }, children: lastFrame ? `Stream mode: ${lastFrame.stream_mode} · Sonar: ${sonar.sonar_status || 'ok'} · Vib: ${vib.vib_status || 'ok'}` : 'Waiting for telemetry...' }),
    ],
  } ) } );
}

function TransducerChip() {
  const [lastPing, setLastPing] = useState(null);
  useEffect(() => {
    const handleEvent = (e) => { if (e && e.payload) setLastPing(e.payload); };
    host.onEvent('plugin.transducer.sonar_ping', handleEvent);
    host.onEvent('plugin.transducer.rnd_stream_frame', handleEvent);
    return () => {
      host.offEvent?.('plugin.transducer.sonar_ping', handleEvent);
      host.offEvent?.('plugin.transducer.rnd_stream_frame', handleEvent);
    };
  }, []);

  const dist = lastPing?.primary_reflector_m ?? lastPing?.fmcw_sonar?.primary_reflector_m;
  const label = dist != null ? `∿ 20kHz · ${Number(dist).toFixed(2)}m` : '∿ 20kHz · no data';

  return jsx('button', {
    type: 'button',
    className: 'px-2 text-[0.6875rem] text-(--ui-text-secondary)',
    onClick: () => host.notify({ kind: 'info', message: 'Velvet Transducer: 20kHz LFM Sonar & OS CSPRNG active' }),
    children: label,
  });
}

export default {
  id: 'transducer',
  name: 'Velvet Ultrasonic Transducer',
  register(ctx) {
    ctx.register({
      id: 'directive',
      area: TRANSCRIPT_DIRECTIVE_AREA,
      data: {
        name: 'transducer',
        render: ({ attrs, sessionId }) => jsx(TransducerDirectiveCard, { attrs, sessionId }),
      },
    });
    ctx.register({
      id: 'pane',
      area: PANES_AREA,
      title: 'Velvet Transducer',
      data: { placement: 'right', width: '300px' },
      render: () => jsx(VelvetTransducerPane, {}),
    });
    ctx.register({
      id: 'chip',
      area: STATUSBAR_AREAS.right,
      order: 122,
      render: () => jsx(TransducerChip, {}),
    });
  },
};
