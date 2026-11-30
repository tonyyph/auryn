import { newBoard, seededRng } from '../../engine';
import { en } from '../../i18n/en';
import { vi } from '../../i18n/vi';
import { gridOf, shareFromBoard, shareFromDaily, shareMessage } from '../share';

describe('share data', () => {
  const board = newBoard(seededRng(7));

  it('lays the board out row by row', () => {
    const grid = gridOf(board);
    expect(grid).toHaveLength(16);
    for (const t of board.tiles) expect(grid[t.row * 4 + t.col]).toBe(t.value);
  });

  it('writes a daily message with day, streak and colour grid', () => {
    const msg = shareMessage(vi, 'vi', shareFromDaily({ key: '2026-12-03', day: 6, score: 12480, top: 1024, moves: 400, grid: Array(16).fill(0), streak: 3 }));
    expect(msg).toContain('#6');
    expect(msg).toContain('12.480');
    expect(msg).toContain('1.024');
    expect(msg).toContain('⬛⬛⬛⬛\n⬛⬛⬛⬛');
    expect(msg).toContain('https://auryn-play.vercel.app/c/2026-12-03?s=12480&t=1024');
  });

  it('writes a plain brag for a classic run', () => {
    const msg = shareMessage(en, 'en', { ...shareFromBoard(board, 'run'), score: 22172, top: 2048 });
    expect(msg).toContain('22,172');
    expect(msg).toContain('2,048');
  });
});
