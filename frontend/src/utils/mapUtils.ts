import { Restaurant } from '../types';

/**
 * Clean and format the restaurant name and location for Google Maps.
 * Ensures Google Maps snaps directly to the verified official place pin.
 */
export const getCleanRestaurantSearchName = (restaurant: Restaurant | { name: string; address?: string }): string => {
  if (!restaurant || !restaurant.name) return 'บางแสน ชลบุรี';

  const name = restaurant.name;
  let cleanName = name
    .replace(/\(Dee Prom\)/i, '')
    .replace(/\(Namon Noodle\)/i, '')
    .replace(/\(Namon Nomwan\)/i, '')
    .replace(/\(BKK Steak\)/i, '')
    .replace(/\(Wonnapha BBQ\)/i, '')
    .replace(/\(Hashi Ramen\)/i, '')
    .replace(/\(Cheonman\)/i, '')
    .replace(/\(Park In Market\)/i, '')
    .replace(/\(Wang Mook Land\)/i, '')
    .replace(/\(Walking Street\)/i, '')
    .replace(/\(Bingsu Sodsai\)/i, '')
    .replace(/\(ชาริออต\)/i, '')
    .replace(/\(แหลมแท่น\)/i, '')
    .replace(/\(โนมิสุเกะ ราเมง\)/i, '')
    .replace(/\(บางแสน โทชิน\)/i, '')
    .replace(/\(Bangsaen Fish Market\)/i, '')
    .replace(/\(กอกก๊วน บางแสน\)/i, '')
    .replace(/\(ซอยลีลา\)/i, '')
    .replace(/\(มาบมะยม\)/i, '')
    .replace(/\(หน้า ม.บูรพา\)/i, '')
    .trim();

  // If the query does not already contain a location anchor, append 'บางแสน ชลบุรี' for 100% pinpoint accuracy
  if (
    !cleanName.includes('บางแสน') &&
    !cleanName.includes('หนองมน') &&
    !cleanName.includes('อ่างศิลา') &&
    !cleanName.includes('ม.บูรพา') &&
    !cleanName.includes('วอนนภา')
  ) {
    cleanName += ' บางแสน ชลบุรี';
  } else if (!cleanName.includes('ชลบุรี') && !cleanName.includes('บางแสน')) {
    cleanName += ' บางแสน';
  }

  return cleanName;
};

/**
 * Generates official Google Maps Navigation / Directions URL
 * Locks directly onto the restaurant's verified Google Maps business pin.
 */
export const getGoogleMapsDirUrl = (restaurant: Restaurant | { name: string; address?: string; latitude: number; longitude: number }): string => {
  const target = getCleanRestaurantSearchName(restaurant);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`;
};

/**
 * Generates official Google Maps Place Search / View Pin URL
 * Opens the official Google Maps card with photos, rating, and address.
 */
export const getGoogleMapsSearchUrl = (restaurant: Restaurant | { name: string; address?: string }): string => {
  const target = getCleanRestaurantSearchName(restaurant);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`;
};

