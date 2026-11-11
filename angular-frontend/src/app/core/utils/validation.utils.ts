/**
 * Centralized Regulatory & Field Validation Utilities for WMS
 * Enforces Indian Tax, Logistics, Identity and Contact validation standards.
 */

// -------------------------------------------------------------
// 1. Contact & Identity Validation
// -------------------------------------------------------------

/**
 * Standard RFC 5322 Email regex pattern.
 */
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * Validates email format.
 * Returns true if valid, false if invalid format or empty.
 */
export function isValidEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Validates phone / mobile number.
 * Accepts:
 * - 10-digit Indian mobile starting with 6, 7, 8, or 9
 * - Prefixed with +91 or 0 (e.g. +91 98200 12345, 09820012345)
 * - Standard international format (+1234567890)
 */
export function isValidPhone(phone: string | null | undefined): boolean {
  if (!phone) return false;
  const clean = phone.replace(/[\s\-\(\)\.]/g, '');
  if (!clean) return false;

  // Indian standard mobile: 10 digits starting with 6-9 (optional +91 or 0)
  const indianMobileRegex = /^(?:\+91|0)?[6-9]\d{9}$/;
  if (indianMobileRegex.test(clean)) return true;

  // International general format: 8 to 15 digits with optional leading +
  const intlRegex = /^\+?[1-9]\d{7,14}$/;
  return intlRegex.test(clean);
}

// -------------------------------------------------------------
// 2. Statutory, Tax & Regulatory Compliance Validation
// -------------------------------------------------------------

/**
 * Valid Indian GST State Codes (01 to 38).
 */
export const VALID_GST_STATE_CODES = new Set([
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38'
]);

/**
 * Standard 15-character Indian GSTIN Regex:
 * 2 digits (State Code) + 5 letters (PAN letters) + 4 digits (PAN digits) + 1 letter (PAN letter) +
 * 1 char (Entity Number 1-9 or A-Z) + 'Z' (Default character) + 1 checksum char (alphanumeric).
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Validates the 15th character checksum of an Indian GSTIN using ISO/IEC 7064 Mod 36,36 algorithm.
 */
export function isValidGstinChecksum(gstin: string | null | undefined): boolean {
  if (!gstin) return false;
  const upper = gstin.trim().toUpperCase();
  if (upper.length !== 15) return false;
  let factor = 1;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = GST_CHARS.indexOf(upper[i]);
    if (codePoint === -1) return false;
    let digit = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    digit = Math.floor(digit / 36) + (digit % 36);
    sum += digit;
  }
  const remainder = sum % 36;
  const checkCodePoint = (36 - remainder) % 36;
  return GST_CHARS[checkCodePoint] === upper[14];
}

/**
 * Validates a 15-character Indian GSTIN.
 * Checks format, valid state code (01-38), and ISO/IEC 7064 Mod 36,36 checksum.
 */
export function isValidGstin(gstin: string | null | undefined, enforceChecksum = false): boolean {
  if (!gstin) return false;
  const upper = gstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(upper)) return false;
  const stateCode = upper.substring(0, 2);
  if (!VALID_GST_STATE_CODES.has(stateCode)) return false;
  if (enforceChecksum && !isValidGstinChecksum(upper)) return false;
  return true;
}

/**
 * Returns a specific error message if GSTIN is invalid, or null if valid.
 */
export function getGstinValidationError(gstin: string | null | undefined): string | null {
  if (!gstin || !gstin.trim()) return 'GSTIN is required.';
  const upper = gstin.trim().toUpperCase();
  if (upper.length !== 15 || !GSTIN_REGEX.test(upper)) {
    return 'GSTIN must be 15 chars in valid format (e.g. 27AABCA1234B1Z5)';
  }
  const stateCode = upper.substring(0, 2);
  if (!VALID_GST_STATE_CODES.has(stateCode)) {
    return 'Unknown GST state code: First 2 digits must be between 01 and 38';
  }
  if (!isValidGstinChecksum(upper)) {
    return 'Invalid GSTIN checksum: Checksum character does not match ISO 7064 algorithm';
  }
  return null;
}

/**
 * Validates 2-digit GST State Code (01 to 38).
 */
export function isValidGstStateCode(code: string | null | undefined): boolean {
  if (!code) return false;
  const trimmed = code.trim();
  const formatted = trimmed.length === 1 ? `0${trimmed}` : trimmed;
  return VALID_GST_STATE_CODES.has(formatted);
}

/**
 * Indian Permanent Account Number (PAN) Regex:
 * 5 uppercase letters + 4 digits + 1 uppercase letter (Total 10 chars).
 */
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

/**
 * Validates Indian PAN format.
 */
export function isValidPan(pan: string | null | undefined): boolean {
  if (!pan) return false;
  return PAN_REGEX.test(pan.trim().toUpperCase());
}

/**
 * Valid Indian Vehicle State/UT RTO Registration Prefixes.
 */
export const VALID_VEHICLE_PREFIXES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CH', 'CG', 'DD', 'DL', 'DN',
  'GA', 'GJ', 'HR', 'HP', 'JK', 'JH', 'KA', 'KL', 'LA', 'LD',
  'MP', 'MH', 'MN', 'ML', 'MZ', 'NL', 'OD', 'PB', 'PY', 'RJ',
  'SK', 'TN', 'TS', 'TR', 'UP', 'UK', 'WB'
]);

/**
 * Validates 2-letter Vehicle Registration Prefix.
 */
export function isValidVehiclePrefix(prefix: string | null | undefined): boolean {
  if (!prefix) return false;
  const clean = prefix.trim().toUpperCase();
  return VALID_VEHICLE_PREFIXES.has(clean);
}

/**
 * Indian Motor Vehicle License Plate Regex:
 * Standard RTO: e.g. MH-04-AB-1234, DL 1C 9999, KA01M1000
 * Or Bharat Series (BH): e.g. 22BH1234AA
 */
export const VEHICLE_PLATE_REGEX = /^(?:[A-Z]{2}[ -]?[0-9]{1,2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$/i;

/**
 * Validates Motor Vehicle / Truck License Plate.
 */
export function isValidVehiclePlate(plate: string | null | undefined): boolean {
  if (!plate) return false;
  const clean = plate.trim().toUpperCase();
  if (!VEHICLE_PLATE_REGEX.test(clean)) return false;
  const prefix = clean.substring(0, 2);
  // If not BH series, check state prefix
  if (!/^\d{2}$/.test(prefix) && !VALID_VEHICLE_PREFIXES.has(prefix)) {
    return false;
  }
  return true;
}

/**
 * Harmonized System of Nomenclature (HSN) Code Regex:
 * Valid for 4, 6, or 8 numeric digits.
 */
export const HSN_CODE_REGEX = /^\d{4}(\d{2}(\d{2})?)?$/;

/**
 * Validates HSN / SAC Code.
 */
export function isValidHsnCode(hsn: string | null | undefined): boolean {
  if (!hsn) return false;
  return HSN_CODE_REGEX.test(hsn.trim());
}

/**
 * Indian 6-Digit Postal PIN Code Regex.
 * First digit cannot be 0 (1 to 9 followed by 5 digits).
 */
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

/**
 * Validates Indian Postal PIN Code.
 */
export function isValidPinCode(pin: string | null | undefined): boolean {
  if (!pin) return false;
  return PINCODE_REGEX.test(pin.trim());
}


// -------------------------------------------------------------
// 3. Physical, Thermal & Warehouse Environmental Bounds
// -------------------------------------------------------------

/**
 * Standard Indian GST Rate Slabs: 0%, 0.25%, 3%, 5%, 12%, 18%, 28%.
 */
export const VALID_GST_RATE_SLABS = new Set([0, 0.25, 3, 5, 12, 18, 28]);

/**
 * Validates GST Percentage against official statutory tax slabs.
 */
export function isValidGstRate(rate: number | string | null | undefined): boolean {
  if (rate === null || rate === undefined || rate === '') return false;
  const num = Number(rate);
  if (isNaN(num)) return false;
  return VALID_GST_RATE_SLABS.has(num);
}

/**
 * Validates Relative Humidity (% RH Max): 0.0% to 100.0%.
 * If null/undefined/empty string, returns true if optional.
 */
export function isValidRelativeHumidity(rh: number | string | null | undefined, isRequired = false): boolean {
  if (rh === null || rh === undefined || rh === '') return !isRequired;
  const num = Number(rh);
  if (isNaN(num)) return false;
  return num >= 0.0 && num <= 100.0;
}

/**
 * Validates Remaining Shelf Life (RSL) percentage: 0% to 100%.
 */
export function isValidRslPercentage(pct: number | string | null | undefined, isRequired = false): boolean {
  if (pct === null || pct === undefined || pct === '') return !isRequired;
  const num = Number(pct);
  if (isNaN(num)) return false;
  return num >= 0.0 && num <= 100.0;
}

/**
 * Validates Shelf Life Days: Must be a positive integer >= 1.
 */
export function isValidShelfLifeDays(days: number | string | null | undefined, isRequired = false): boolean {
  if (days === null || days === undefined || days === '') return !isRequired;
  const num = Number(days);
  if (isNaN(num)) return false;
  return Number.isInteger(num) && num >= 1;
}

// -------------------------------------------------------------
// 4. Logistics, Carrier & Barcode Validation Standards
// -------------------------------------------------------------

/**
 * Indian Driving Licence Regex:
 * 2 uppercase state letters (e.g. MH, DL, UP) + 2 digits RTO code + optional space/hyphen +
 * 4 digits issuance year (e.g. 2018-2026) or 11 digits number (total 15-16 chars).
 * Valid examples: MH0420240098765, MH1220220055432, UP1420180076543
 */
export const DRIVER_LICENSE_REGEX = /^[A-Z]{2}[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}$/;

/**
 * Validates Indian Driving Licence format.
 */
export function isValidDriverLicense(dl: string | null | undefined): boolean {
  if (!dl) return false;
  const clean = dl.trim().toUpperCase();
  if (!DRIVER_LICENSE_REGEX.test(clean)) return false;
  const stateCode = clean.substring(0, 2);
  return VALID_VEHICLE_PREFIXES.has(stateCode);
}

/**
 * Validates GS1 EAN-13 Barcode using Modulo-10 checksum algorithm.
 */
export function isValidEan13(ean: string | null | undefined): boolean {
  if (!ean) return false;
  const clean = ean.trim().replace(/[\s\-]/g, '');
  if (!/^\d{13}$/.test(clean)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = parseInt(clean[i], 10);
    sum += (i % 2 === 0) ? digit * 1 : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === parseInt(clean[12], 10);
}

/**
 * Validates GS1 SSCC-18 (Serial Shipping Container Code) using Modulo-10 check digit.
 * Accepts with or without Application Identifier (00).
 */
export function isValidSscc18(sscc: string | null | undefined): boolean {
  if (!sscc) return false;
  let clean = sscc.trim().replace(/^\(00\)/, '').replace(/[\s\(\)\-]/g, '');
  if (clean.length === 20 && clean.startsWith('00')) {
    clean = clean.substring(2);
  }
  if (!/^\d{18}$/.test(clean)) return false;
  let sum = 0;
  let weight = 3;
  for (let i = 16; i >= 0; i--) {
    sum += parseInt(clean[i], 10) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === parseInt(clean[17], 10);
}

/**
 * Validates Pack Units per Case (> 0).
 */
export function isValidPackUnits(units: number | string | null | undefined): boolean {
  if (units === null || units === undefined || units === '') return false;
  const num = Number(units);
  return !isNaN(num) && num > 0;
}

