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

/**
 * Validates a 15-character Indian GSTIN.
 * Also checks that the first 2 digits correspond to an official state code (01-38).
 */
export function isValidGstin(gstin: string | null | undefined): boolean {
  if (!gstin) return false;
  const upper = gstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(upper)) return false;
  const stateCode = upper.substring(0, 2);
  return VALID_GST_STATE_CODES.has(stateCode);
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
