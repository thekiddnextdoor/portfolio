// Exported from the Figma icon components (icons/*), effects stripped.
// Colours are mapped to CSS variables: grey strokes -> --icon-main, orange -> --icon-accent.
const raw: Record<string, string> = {
  document: `<path d="M10.5 4H19.5C21.1569 4 22.5 5.34315 22.5 7V23C22.5 24.6569 21.1569 26 19.5 26H10.5C8.84315 26 7.5 24.6569 7.5 23V7C7.5 5.34315 8.84315 4 10.5 4Z" stroke-width="1.75" stroke="#6B6964"/><path d="M11.75 10.75C12.7165 10.75 13.5 9.9665 13.5 9C13.5 8.0335 12.7165 7.25 11.75 7.25C10.7835 7.25 10 8.0335 10 9C10 9.9665 10.7835 10.75 11.75 10.75Z" fill="#E0592A"/><path d="M11 14H19" stroke-width="1.75" stroke-linecap="round" stroke="#6B6964"/><path d="M11 18H19" stroke-width="1.75" stroke-linecap="round" stroke="#6B6964"/><path d="M11 22H15.5" stroke-width="1.75" stroke-linecap="round" stroke="#6B6964"/>`,
  linkedin: `<path d="M7.75 7.5C8.85457 7.5 9.75 6.60457 9.75 5.5C9.75 4.39543 8.85457 3.5 7.75 3.5C6.64543 3.5 5.75 4.39543 5.75 5.5C5.75 6.60457 6.64543 7.5 7.75 7.5Z" fill="#E0592A"/><path d="M7.75 11.125V22.375" stroke-width="1.75" stroke-linecap="round" stroke="#6B6964"/><path d="M13.375 22.375V11.125M13.375 16.75C13.375 13.625 15.625 11.125 18.375 11.125C21.125 11.125 23.375 13.625 23.375 16.75V22.375" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/>`,
  mail: `<path d="M5.90002 9.3L15 15.8L24.1 9.3M8 8H22C23.6569 8 25 9.34315 25 11V19C25 20.6569 23.6569 22 22 22H8C6.34315 22 5 20.6569 5 19V11C5 9.34315 6.34315 8 8 8Z" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><path d="M9.25 19.75C10.0784 19.75 10.75 19.0784 10.75 18.25C10.75 17.4216 10.0784 16.75 9.25 16.75C8.42157 16.75 7.75 17.4216 7.75 18.25C7.75 19.0784 8.42157 19.75 9.25 19.75Z" fill="#E0592A"/>`,
  power: `<path d="M20.1423 9.77164C22.7187 11.9334 23.6678 15.4758 22.5175 18.6362C21.3673 21.7965 18.3632 23.9 15 23.9C11.6368 23.9 8.63271 21.7965 7.48249 18.6362C6.33218 15.4758 7.28133 11.9334 9.85769 9.77164" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><path d="M15 6.1V14.1" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="stroke:var(--icon-accent)"/>`,
  dot: `<circle cx="15" cy="15" r="7" fill="#E0592A"/>`,
  details: `<path d="M5.5 11.5V8.25Q5.5 5.5 8.25 5.5H11.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><path d="M18.5 5.5H21.75Q24.5 5.5 24.5 8.25V11.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><path d="M24.5 18.5V21.75Q24.5 24.5 21.75 24.5H18.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><path d="M11.5 24.5H8.25Q5.5 24.5 5.5 21.75V18.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/><circle cx="15" cy="15" r="3" fill="#E0592A"/>`,
  "number-1": `<path d="M13.25 10.2L16.75 7V23" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/>`,
  "number-2": `<path d="M10.5 11.5C10.5 9 12.5 7 15 7C17.5 7 19.5 9 19.5 11.5C19.5 13.5 18.3 14.8 16.8 16.2L10.5 23H19.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/>`,
  "number-3": `<path d="M10.95 7H18.95L14.55 13.1C17.55 13.1 19.75 15.2 19.75 18C19.75 20.8 17.55 23 14.75 23C12.75 23 11.15 22 10.25 20.5" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/>`,
  "number-4": `<path d="M17 23V7L10 18H20" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" stroke="#6B6964"/>`,
};

export type IconName = keyof typeof raw;

export function iconSvg(name: string): string {
  const body = (raw[name] ?? "")
    .replaceAll('stroke="#6B6964"', 'style="stroke:var(--icon-main)"')
    .replaceAll('fill="#E0592A"', 'style="fill:var(--icon-accent)"');
  return `<svg class="icon" width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true" focusable="false"><g filter="url(#emboss)">${body}</g></svg>`;
}
