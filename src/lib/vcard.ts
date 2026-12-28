import type { BusinessProfile } from '../types/holocard';

function escapeVCard(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadVCard(profile: BusinessProfile, cardUrl?: string): void {
  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escapeVCard(profile.contactName || profile.businessName)}`,
    `ORG:${escapeVCard(profile.businessName)}`,
  ];

  if (profile.contactName) {
    lines.push(`N:${escapeVCard(profile.contactName)};;;;`);
  }
  if (profile.roleTitle) {
    lines.push(`TITLE:${escapeVCard(profile.roleTitle)}`);
  }
  if (profile.phone) {
    lines.push(`TEL;TYPE=WORK,VOICE:${profile.phone.replace(/[^\d+]/g, '')}`);
  }
  if (profile.whatsapp) {
    const waDigits = profile.whatsapp.replace(/[^\d]/g, '');
    if (waDigits) {
      lines.push(`TEL;TYPE=CELL:+${waDigits}`);
    }
  }
  if (profile.email) {
    lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(profile.email)}`);
  }
  if (profile.website) {
    lines.push(`URL:${profile.website}`);
  }
  if (profile.address) {
    lines.push(`ADR;TYPE=WORK:;;${escapeVCard(profile.address)};;;;`);
  }

  const notes: string[] = [];
  if (profile.tagline) notes.push(profile.tagline);
  if (profile.hours?.trim()) notes.push(`Hours: ${profile.hours.trim()}`);
  if (profile.upiId?.trim()) notes.push(`UPI: ${profile.upiId.trim()}`);
  if (profile.ctaLabel?.trim() && profile.ctaUrl?.trim()) {
    notes.push(`${profile.ctaLabel.trim()}: ${profile.ctaUrl.trim()}`);
  }
  if (cardUrl) notes.push(`Interactive 3D Card: ${cardUrl}`);
  if (notes.length > 0) {
    lines.push(`NOTE:${escapeVCard(notes.join('\n'))}`);
  }

  lines.push('END:VCARD');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${profile.slug || 'contact'}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
