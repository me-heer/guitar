// A repeating calendar event, so your phone's own calendar does the reminding.
import { h } from './dom.js';
import { store } from './store.js';

export function calendarFile(time, minutes, url, now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  // No time zone on purpose: the reminder stays at this time of day wherever you are.
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Guitar Coach//EN', 'BEGIN:VEVENT',
    `UID:practice-${now.getTime()}@guitar-coach`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${day}T${time.replace(':', '')}00`, `DURATION:PT${minutes}M`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Play guitar', `DESCRIPTION:Open your session: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Play guitar', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

export function reminderControl() {
  const input = h('input', { type: 'time', value: store.state.settings.remindAt ?? '20:00', 'aria-label': 'Practice time' });
  return h('div', { class: 'stack-s' }, h('span', { class: 'legend' }, 'Daily reminder'),
    h('div', { class: 'row' }, input,
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          if (!input.value) return;
          store.update((s) => { s.settings.remindAt = input.value; });
          const file = calendarFile(input.value, store.state.settings.minutes, `${location.origin}${location.pathname}#/session`);
          const url = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
          h('a', { href: url, download: 'guitar-practice.ics' }).click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        },
      }, 'Add to my calendar')));
}
