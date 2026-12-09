export interface SupportedPhoneDialCode {
  readonly code: string;
  readonly dialCode: string;
  readonly compactLabel: string;
  readonly countryName: string;
  readonly fullNameLabel: string;
  readonly placeholder: string;
  readonly popular: boolean;
}

export const SUPPORTED_PHONE_DIAL_CODES: readonly SupportedPhoneDialCode[] = [
  {
    code: 'VN',
    dialCode: '+84',
    compactLabel: 'VN (+84)',
    countryName: 'Việt Nam',
    fullNameLabel: 'Việt Nam (+84)',
    placeholder: '912 345 678',
    popular: true,
  },
  {
    code: 'KR',
    dialCode: '+82',
    compactLabel: 'KR (+82)',
    countryName: 'Hàn Quốc',
    fullNameLabel: 'Hàn Quốc (+82)',
    placeholder: '10 1234 5678',
    popular: true,
  },
  {
    code: 'JP',
    dialCode: '+81',
    compactLabel: 'JP (+81)',
    countryName: 'Nhật Bản',
    fullNameLabel: 'Nhật Bản (+81)',
    placeholder: '90 1234 5678',
    popular: true,
  },
  {
    code: 'SG',
    dialCode: '+65',
    compactLabel: 'SG (+65)',
    countryName: 'Singapore',
    fullNameLabel: 'Singapore (+65)',
    placeholder: '8123 4567',
    popular: true,
  },
  {
    code: 'MY',
    dialCode: '+60',
    compactLabel: 'MY (+60)',
    countryName: 'Malaysia',
    fullNameLabel: 'Malaysia (+60)',
    placeholder: '12 345 6789',
    popular: true,
  },
  {
    code: 'TH',
    dialCode: '+66',
    compactLabel: 'TH (+66)',
    countryName: 'Thái Lan',
    fullNameLabel: 'Thái Lan (+66)',
    placeholder: '81 234 5678',
    popular: false,
  },
  {
    code: 'CN',
    dialCode: '+86',
    compactLabel: 'CN (+86)',
    countryName: 'Trung Quốc',
    fullNameLabel: 'Trung Quốc (+86)',
    placeholder: '138 0013 8000',
    popular: false,
  },
  {
    code: 'TW',
    dialCode: '+886',
    compactLabel: 'TW (+886)',
    countryName: 'Đài Loan',
    fullNameLabel: 'Đài Loan (+886)',
    placeholder: '912 345 678',
    popular: false,
  },
  {
    code: 'HK',
    dialCode: '+852',
    compactLabel: 'HK (+852)',
    countryName: 'Hồng Kông',
    fullNameLabel: 'Hồng Kông (+852)',
    placeholder: '5123 4567',
    popular: false,
  },
  {
    code: 'AU',
    dialCode: '+61',
    compactLabel: 'AU (+61)',
    countryName: 'Úc',
    fullNameLabel: 'Úc (+61)',
    placeholder: '412 345 678',
    popular: false,
  },
  {
    code: 'GB',
    dialCode: '+44',
    compactLabel: 'GB (+44)',
    countryName: 'Vương quốc Anh',
    fullNameLabel: 'Vương quốc Anh (+44)',
    placeholder: '7700 900123',
    popular: false,
  },
  {
    code: 'FR',
    dialCode: '+33',
    compactLabel: 'FR (+33)',
    countryName: 'Pháp',
    fullNameLabel: 'Pháp (+33)',
    placeholder: '6 12 34 56 78',
    popular: false,
  },
  {
    code: 'DE',
    dialCode: '+49',
    compactLabel: 'DE (+49)',
    countryName: 'Đức',
    fullNameLabel: 'Đức (+49)',
    placeholder: '151 23456789',
    popular: false,
  },
  {
    code: 'US',
    dialCode: '+1',
    compactLabel: 'US (+1)',
    countryName: 'Hoa Kỳ / Canada',
    fullNameLabel: 'Hoa Kỳ / Canada (+1)',
    placeholder: '202 555 0143',
    popular: false,
  },
  {
    code: 'RU',
    dialCode: '+7',
    compactLabel: 'RU (+7)',
    countryName: 'Nga',
    fullNameLabel: 'Nga (+7)',
    placeholder: '912 345 67 89',
    popular: false,
  },
];

export const SORTED_PHONE_DIAL_CODES_BY_LENGTH: readonly SupportedPhoneDialCode[] = [
  ...SUPPORTED_PHONE_DIAL_CODES,
].sort((a, b) => b.dialCode.length - a.dialCode.length);

export function findPhoneDialCodeOption(dialCode: string): SupportedPhoneDialCode | undefined {
  const normalized = dialCode.trim();
  return SUPPORTED_PHONE_DIAL_CODES.find((opt) => opt.dialCode === normalized);
}

export function matchDialCodeFromE164(phone: string): SupportedPhoneDialCode | undefined {
  const cleaned = phone.replace(/[\s\-.\(\)]/g, '');
  if (!cleaned.startsWith('+')) {
    return undefined;
  }
  return SORTED_PHONE_DIAL_CODES_BY_LENGTH.find((opt) => cleaned.startsWith(opt.dialCode));
}

/**
 * Preserves existing readable spaces when already grouped, or groups contiguous local digits
 * into natural country-appropriate chunks (e.g. `912 345 678`, `10 1234 5678`, `8123 4567`).
 */
export function formatLocalPhoneForDisplay(rawLocal: string, dialCode = '+84'): string {
  const trimmed = rawLocal.trim();
  if (!trimmed) return '';

  // Preserve intentional user digit-grouping spaces if already formatted cleanly
  if (/^\d+(?:\s+\d+)+$/.test(trimmed)) {
    return trimmed.replace(/\s+/g, ' ');
  }

  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return trimmed;

  if (dialCode === '+84') {
    if (digits.length === 10 && digits.startsWith('0')) {
      return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    }
    if (digits.length === 9) {
      return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    }
  }

  if (dialCode === '+82' || dialCode === '+81') {
    if (digits.length === 10) {
      return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
    }
    if (digits.length === 9) {
      return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
    }
  }

  if (digits.length === 8) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  }
  if (digits.length === 9) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }

  return digits;
}
