import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { price, utc } from '../../lib/format';
import { colors } from '../../theme';
import type { Quote, Timeframe } from '../../types';
import { TF_MS } from './ChartTools';

interface Candle { t: number; o: number; h: number; l: number; c: number }
const COUNT = 46;

function seed(priceNow: number, smooth: boolean, intervalMs: number): Candle[] {
  const now = Date.now();
  const out: Candle[] = [];
  const bodyVol = smooth ? 0.00006 : 0.0022;
  const wickVol = smooth ? 0.00002 : 0.0007;
  const drift = smooth ? 0.0001 : 0.0035;
  let p = priceNow * (1 - drift);
  for (let i = COUNT; i > 0; i--) {
    const o = p;
    const c = o * (1 + (Math.random() - 0.5) * bodyVol);
    const h = Math.max(o, c) * (1 + Math.random() * wickVol);
    const l = Math.min(o, c) * (1 - Math.random() * wickVol);
    out.push({ t: now - i * intervalMs, o, h, l, c });
    p = c;
  }
  const shift = priceNow / out[out.length - 1].c;
  return out.map((c) => ({
    t: c.t, o: c.o * shift, h: c.h * shift, l: c.l * shift, c: c.c * shift,
  }));
}

function ema(values: number[], period = 20): number[] {
  const k = 2 / (period + 1);
  let prev = values[0] ?? 0;
  return values.map((v, i) => {
    prev = i === 0 ? v : v * k + prev * (1 - k);
    return prev;
  });
}

function bollinger(values: number[], period = 20, mult = 2) {
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i - period + 1), i + 1);
    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length;
    const sd = Math.sqrt(variance);
    return { upper: mean + mult * sd, lower: mean - mult * sd };
  });
}

export interface ChartMarker {
  price: number;
  label: string;
  color: string;
}

export function CandleChart({
  symbol, quote, height = 250, smooth = false, digits = 2,
  timeframe = '1s', showEma = false, showBb = false, marker,
}: {
  symbol: string;
  quote?: Quote;
  height?: number;
  smooth?: boolean;
  digits?: number;
  timeframe?: Timeframe;
  showEma?: boolean;
  showBb?: boolean;
  marker?: ChartMarker | null;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const width = Math.max(280, screenWidth - 56);
  const [candles, setCandles] = useState<Candle[]>([]);
  const seededFor = useRef<string | null>(null);
  const intervalMs = TF_MS[timeframe];
  const seedKey = `${symbol}-${intervalMs}-${smooth}`;

  useEffect(() => {
    if (!quote || seededFor.current === seedKey) return;
    seededFor.current = seedKey;
    setCandles(seed(quote.price, smooth, intervalMs));
  }, [seedKey, quote?.price, smooth, intervalMs]);

  useEffect(() => {
    if (!quote || seededFor.current !== seedKey) return;
    setCandles((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (quote.ts - last.t >= intervalMs) {
        const next: Candle = {
          t: quote.ts,
          o: last.c,
          h: Math.max(last.c, quote.price),
          l: Math.min(last.c, quote.price),
          c: quote.price,
        };
        return [...prev.slice(-(COUNT - 1)), next];
      }
      const updated = {
        ...last,
        c: quote.price,
        h: Math.max(last.h, quote.price),
        l: Math.min(last.l, quote.price),
      };
      return [...prev.slice(0, -1), updated];
    });
  }, [quote?.ts, seedKey, intervalMs]);

  const padL = 6, padR = digits > 3 ? 70 : 58, padT = 10, padB = 22;
  const labelSize = digits > 3 ? 8 : 9;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  if (candles.length === 0) {
    return (
      <View style={[styles.wrap, { height, width }]}>
        <Text style={styles.loading}>Building chart…</Text>
      </View>
    );
  }

  const lows = candles.map((c) => c.l);
  const highs = candles.map((c) => c.h);
  let min = Math.min(...lows);
  let max = Math.max(...highs);
  const pad = (max - min) * 0.12 || 1;
  min -= pad;
  max += pad;
  const y = (p: number) => padT + ((max - p) / (max - min)) * plotH;
  const step = plotW / candles.length;
  const bodyW = Math.max(2, Math.min(8, step * 0.6));
  const x = (i: number) => padL + i * step + step / 2;
  const closes = candles.map((c) => c.c);
  const emaLine = showEma ? ema(closes) : null;
  const bands = showBb ? bollinger(closes) : null;
  const pathFrom = (values: number[]) =>
    values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(v)}`).join(' ');
  const linePath = pathFrom(closes);
  const last = candles[candles.length - 1];
  const lastY = Math.max(padT, Math.min(padT + plotH, y(last.c)));
  const lastUp = last.c >= last.o;

  return (
    <View style={[styles.wrap, { height, width }]}>
      <Svg width={width} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const gy = padT + f * plotH;
          const value = max - f * (max - min);
          return (
            <React.Fragment key={f}>
              <Line
                x1={padL} x2={padL + plotW} y1={gy} y2={gy}
                stroke={colors.border} strokeWidth={1} strokeDasharray="3 5"
              />
              <SvgText x={padL + plotW + 6} y={gy + 3} fill={colors.muted} fontSize={labelSize}>
                {price(symbol, value)}
              </SvgText>
            </React.Fragment>
          );
        })}

        <Path d={linePath} stroke={colors.accent} strokeWidth={1} opacity={0.16} fill="none" />

        {bands ? (
          <React.Fragment>
            <Path d={pathFrom(bands.map((b) => b.upper))} stroke={colors.push} strokeWidth={1} strokeDasharray="4 4" opacity={0.55} fill="none" />
            <Path d={pathFrom(bands.map((b) => b.lower))} stroke={colors.push} strokeWidth={1} strokeDasharray="4 4" opacity={0.55} fill="none" />
          </React.Fragment>
        ) : null}
        {emaLine ? (
          <Path d={pathFrom(emaLine)} stroke={colors.accent} strokeWidth={1.6} opacity={0.95} fill="none" />
        ) : null}

        {marker ? (() => {
          const my = Math.max(padT, Math.min(padT + plotH, y(marker.price)));
          return (
            <React.Fragment>
              <Line
                x1={padL} x2={padL + plotW} y1={my} y2={my}
                stroke={marker.color} strokeWidth={1} strokeDasharray="2 4" opacity={0.85}
              />
              <Rect x={padL + 2} y={my - 8} width={36} height={16} rx={3} fill={marker.color} />
              <SvgText x={padL + 6} y={my + 3} fill={colors.bg} fontSize={8} fontWeight="700">
                {marker.label}
              </SvgText>
            </React.Fragment>
          );
        })() : null}

        {candles.map((c, i) => {
          const cx = x(i);
          const up = c.c >= c.o;
          const color = up ? colors.up : colors.down;
          const top = y(Math.max(c.o, c.c));
          const bottom = y(Math.min(c.o, c.c));
          return (
            <React.Fragment key={`${c.t}-${i}`}>
              <Line x1={cx} x2={cx} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth={1} />
              <Rect
                x={cx - bodyW / 2} y={top} width={bodyW}
                height={Math.max(1.5, bottom - top)} fill={color} rx={1}
              />
            </React.Fragment>
          );
        })}

        <Line
          x1={padL} x2={padL + plotW} y1={lastY} y2={lastY}
          stroke={colors.accent} strokeWidth={1} strokeDasharray="5 4"
        />
        <Rect
          x={padL + plotW + 2} y={lastY - 9}
          width={padR - 8} height={18} rx={4}
          fill={lastUp ? colors.up : colors.down}
        />
        <SvgText
          x={padL + plotW + 6} y={lastY + 3.5}
          fill={colors.bg} fontSize={labelSize} fontWeight="700"
        >
          {price(symbol, last.c)}
        </SvgText>

        <SvgText x={padL} y={height - 5} fill={colors.muted} fontSize={labelSize}>
          {utc(candles[0].t).slice(0, 5)}
        </SvgText>
        <SvgText x={padL + plotW / 2} y={height - 5} fill={colors.muted} fontSize={labelSize} textAnchor="middle">
          {utc(candles[Math.floor(candles.length / 2)].t).slice(0, 5)}
        </SvgText>
        <SvgText x={padL + plotW} y={height - 5} fill={colors.muted} fontSize={labelSize} textAnchor="end">
          {utc(last.t).slice(0, 5)}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  loading: { color: colors.muted, fontSize: 12 },
});
