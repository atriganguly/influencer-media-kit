import type { MediaKitData } from '../types/mediaKit';
import { safeHref } from './url';

/** RFC 6350 text escaping for vCard values. */
const esc = (v: string): string =>
  v
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Strip control/newline characters from structured vCard fields (TEL, EMAIL, URL). */
const stripControl = (v: string): string => v.replace(/[\r\n\0]/g, '').trim();

export function downloadVCard(data: MediaKitData): void {
  const nameParts = data.creator.fullName.trim().split(/\s+/);
  const firstName = nameParts[0] ?? data.creator.fullName;
  const lastName = nameParts.slice(1).join(' ');
  const safeUrl = safeHref(stripControl(data.meta.liveUrl), '');

  const vcfLines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(lastName)};${esc(firstName)};;;`,
    `FN:${esc(`${data.creator.fullName} (${data.creator.handle})`)}`,
    `ORG:${esc(data.contact.managerName)}`,
    `TITLE:${esc(data.contact.representationLabel)}`,
    `TEL;TYPE=WORK,VOICE:${stripControl(data.contact.phoneDisplay)}`,
    `EMAIL;TYPE=PREF,INTERNET:${stripControl(data.contact.bookingEmail)}`,
    `EMAIL;TYPE=INTERNET:${stripControl(data.contact.pressEmail)}`,
    ...(safeUrl ? [`URL:${safeUrl}`] : []),
    `NOTE:${esc(`${data.creator.tagline} | ${data.contact.giftingCityNote}`)}`,
    'END:VCARD',
  ];

  const blob = new Blob([vcfLines.join('\r\n')], {
    type: 'text/vcard;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${data.creator.fullName.toLowerCase().replace(/\s+/g, '-')}-media-kit.vcf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
