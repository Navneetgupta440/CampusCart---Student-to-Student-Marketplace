// Client-side Vite asset map for studio photography generated via generate_image
import heroCampusStudy from '../assets/images/hero_campus_study_1796294530447.jpg';
import textbooksBundle from '../assets/images/item_textbooks_bundle_1796294529026.jpg';
import scientificCalc from '../assets/images/item_scientific_calc_1796294532891.jpg';
import laptopStand from '../assets/images/item_laptop_stand_1796294533050.jpg';
import studyLamp from '../assets/images/item_study_lamp_1796294564420.jpg';
import csBooksStack from '../assets/images/item_cs_books_1796304020730.jpg';
import arduinoStarterKit from '../assets/images/item_arduino_kit_1796304018833.jpg';
import hostelKettleDesk from '../assets/images/item_hostel_kettle_1796304019925.jpg';
import studyHeadphones from '../assets/images/item_study_headphones_1796304071094.jpg';
import { sanitizeDisplayUrl } from './marketplaceUtils.js';

export const HERO_STUDY_IMAGE = heroCampusStudy;

// Upgrade seed image paths to studio photography automatically on the client
const PHOTO_UPGRADES = {
  '/images/items/data_structures.svg': textbooksBundle,
  '/images/items/engg_maths.svg': textbooksBundle,
  '/images/items/cs_books.svg': csBooksStack,
  '/images/items/computer_networks.svg': csBooksStack,
  '/images/items/c_programming.svg': textbooksBundle,
  '/images/items/calculator_casio.svg': scientificCalc,
  '/images/items/laptop_stand.svg': laptopStand,
  '/images/items/study_lamp.svg': studyLamp,
  '/images/items/arduino_kit.svg': arduinoStarterKit,
  '/images/items/hostel_kettle.svg': hostelKettleDesk,
  '/images/items/study_headphones.svg': studyHeadphones,
};

export function resolveListingImage(url) {
  const safe = sanitizeDisplayUrl(url);
  return PHOTO_UPGRADES[safe] || safe;
}

