import { load, save } from './persistence.ts';

type GetElement = <T extends HTMLElement = HTMLElement>(id: string) => T;

export function mountTracker(get: GetElement): void {
  const daysKey = 'motion16_days';
  const trackerLength = 64;
  const savedDays = load<unknown>(daysKey);
  const days = new Set<number>(Array.isArray(savedDays)
    ? savedDays.filter(day => Number.isInteger(day) && day >= 1 && day <= trackerLength)
    : []);
  const dayButtons: HTMLButtonElement[] = [];

  function updateDays(): void {
    for (const [index, button] of dayButtons.entries()) {
      button.setAttribute('aria-pressed', String(days.has(index + 1)));
    }
    get('day-count').textContent = days.size + ' / ' + trackerLength;
    get<HTMLButtonElement>('mark-day').disabled = days.size === trackerLength;
    get<HTMLButtonElement>('clear-days').disabled = days.size === 0;
  }

  function saveDays(): void {
    save(daysKey, [...days]);
    updateDays();
  }

  for (let day = 1; day <= trackerLength; day++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(day);
    button.setAttribute('aria-label', 'Day ' + day);
    button.addEventListener('click', () => {
      if (days.has(day)) days.delete(day);
      else days.add(day);
      saveDays();
    });
    get('days').append(button);
    dayButtons.push(button);
  }

  get<HTMLButtonElement>('mark-day').addEventListener('click', () => {
    const index = dayButtons.findIndex((_, dayIndex) => !days.has(dayIndex + 1));
    if (index < 0) return;
    days.add(index + 1);
    saveDays();
  });

  get<HTMLButtonElement>('clear-days').addEventListener('click', () => {
    if (!window.confirm('Clear all tracker days?')) return;
    days.clear();
    saveDays();
  });

  updateDays();
}
