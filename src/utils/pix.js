function removeAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tlv(id, value) {
  const str = String(value);
  const len = String(str.length).padStart(2, '0');
  return `${id}${len}${str}`;
}

function crc16Ccitt(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function normalizePixKey(rawKey) {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (trimmed.startsWith('+')) {
    return `+${trimmed.replace(/\D/g, '')}`;
  }
  const digits = trimmed.replace(/\D/g, '');
  // Telefone celular brasileiro (DDD + 9 + 8 dígitos) -> formato E.164 +55 exigido pelo BR Code
  if (digits.length === 11 && digits[2] === '9' && !trimmed.includes('.')) {
    return `+55${digits}`;
  }
  if (digits.length === 10 && !trimmed.includes('.')) {
    return `+55${digits}`;
  }
  return digits || trimmed;
}

export function buildPixBrCode({
  pixKey,
  merchantName = 'YASMIN E LUCAS',
  merchantCity = 'BRASIL',
  amount = 0,
  txid = 'CHADEPANELA',
}) {
  const normalizedKey = normalizePixKey(pixKey);
  if (!normalizedKey) return '';

  const cleanName = (removeAccents(merchantName) || 'CHADEPANELA').slice(0, 25).toUpperCase();
  const cleanCity = (removeAccents(merchantCity) || 'BRASIL').slice(0, 15).toUpperCase();
  const cleanTxid = (txid.replace(/[^a-zA-Z0-9]/g, '') || '***').slice(0, 25);

  const merchantAccount = tlv('00', 'br.gov.bcb.pix') + tlv('01', normalizedKey);
  const additionalData = tlv('05', cleanTxid);

  let payload =
    tlv('00', '01') +
    tlv('26', merchantAccount) +
    tlv('52', '0000') +
    tlv('53', '986');

  if (Number(amount) > 0) {
    payload += tlv('54', Number(amount).toFixed(2));
  }

  payload +=
    tlv('58', 'BR') +
    tlv('59', cleanName) +
    tlv('60', cleanCity) +
    tlv('62', additionalData) +
    '6304';

  return payload + crc16Ccitt(payload);
}
