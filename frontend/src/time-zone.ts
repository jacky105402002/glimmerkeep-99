// IANA Etc/GMT sign convention is reversed. Keep the stored scheduling zone unchanged.
export function timeZoneLabel(zone: string, date = new Date()) {
  if (zone === 'Asia/Taipei' || zone === 'Etc/GMT-8') return '台灣時間 UTC+8';
  try {
    const offset = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, timeZoneName: 'shortOffset'
    }).formatToParts(date).find(part => part.type === 'timeZoneName')?.value
      .replace('GMT', 'UTC').replace(/^UTC[+-]0$/, 'UTC');
    if (!offset) return zone;
    return zone.startsWith('Etc/') || zone === 'UTC' ? offset : zone + ' · ' + offset;
  } catch {
    return zone;
  }
}
