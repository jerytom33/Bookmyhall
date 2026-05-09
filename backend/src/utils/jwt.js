import { randomUUID } from 'crypto';

/**
 * Generate a new UUID
 * @returns {string} - UUID v4
 */
export function generateId() {
  return randomUUID();
}

/**
 * Get current Unix timestamp in seconds
 * @returns {number} - Current timestamp
 */
export function now() {
  return Math.floor(Date.now() / 1000);
}

/**
 * Get expiry timestamp
 * @param {string} expiresIn - Expiry duration (e.g., '15m', '7d')
 * @returns {number} - Expiry timestamp in seconds
 */
export function getExpiry(expiresIn) {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) throw new Error(`Invalid expiry format: ${expiresIn}`);
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  const multipliers = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400
  };
  
  return now() + (value * multipliers[unit]);
}

export default { generateId, now, getExpiry };
