// Line icons from the design (24×24, stroke), drawn with react-native-svg.
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useDir } from './ui';

const p = (d) => ['p', d];
const c = (cx, cy, r) => ['c', cx, cy, r];

const P = {
  back: [p('M15 18l-6-6 6-6')],
  chev: [p('M9 6l6 6-6 6')],
  pin: [p('M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z'), c(12, 10, 2.5)],
  search: [c(11, 11, 7), p('M20 20l-3.5-3.5')],
  up: [p('M12 19V5M5 12l7-7 7 7')],
  shield: [p('M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z'), p('M9 12l2 2 4-4')],
  list: [p('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01')],
  scale: [p('M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z')],
  mail: [p('M4 5h16v14H4z'), p('M4 7l8 6 8-6')],
  doc: [p('M14 3H6v18h12V7z'), p('M14 3v4h4M9 13h6M9 17h4')],
  pen: [p('M4 20h4L19 9l-4-4L4 16z'), p('M13 7l4 4')],
  user: [c(9, 8, 3.5), p('M2.5 20a6.5 6.5 0 0 1 13 0M17 11l2 2 3.5-3.5')],
  folder: [p('M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z')],
  home: [p('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z')],
  chat: [p('M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z')],
  clip: [p('M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7')],
  file: [p('M4 4h12l4 4v12H4z'), p('M8 12h8M8 16h5')],
  check: [p('M5 12l5 5L20 7')],
  warn: [p('M12 3l9 16H3z'), p('M12 10v4M12 17h.01')],
  info: [c(12, 12, 9), p('M12 8v5M12 16h.01')],
  ban: [c(12, 12, 9), p('M5.6 5.6l12.8 12.8')],
  card: [['r', 3, 5, 18, 14, 2], c(9, 11, 2.2), p('M5.5 16a3.5 3.5 0 0 1 7 0M15 10h3M15 13h3')],
  arrow: [p('M7 17L17 7M9 7h8v8')],
  down: [p('M12 4v12M6 11l6 6 6-6M5 20h14')],
  plane: [p('M22 2L11 13M22 2l-7 20-4-9-9-4z')],
  brief: [p('M3 7h18v13H3zM8 7V4h8v3')],
  bubble: [p('M4 5h16v11H8l-4 4z')],
  clock: [c(12, 12, 9), p('M12 7v5l3 2')]
};

/** n = icon name, s = size, w = stroke width, color, flip = mirror in Arabic (for arrows). */
export function I({ n, s = 20, w = 2, color = '#14211D', flip, style }) {
  const { rtl } = useDir();
  const stroke = { stroke: color, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24" style={[flip && rtl ? { transform: [{ scaleX: -1 }] } : null, style]} accessible={false}>
      {(P[n] || []).map(([k, ...a], i) => {
        if (k === 'p') return <Path key={i} d={a[0]} {...stroke} />;
        if (k === 'c') return <Circle key={i} cx={a[0]} cy={a[1]} r={a[2]} {...stroke} />;
        return <Rect key={i} x={a[0]} y={a[1]} width={a[2]} height={a[3]} rx={a[4]} {...stroke} />;
      })}
    </Svg>
  );
}
