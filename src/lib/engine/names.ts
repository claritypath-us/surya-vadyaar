/** Sanskrit and Tamil names used across the engine. */
export const TITHIS: readonly string[] = ['Pratipada','Dwitiya','Tritiya','Chaturthi','Panchami','Shashthi','Saptami','Ashtami','Navami','Dashami','Ekadasi','Dwadasi','Trayodasi','Chaturdasi'];
export const NAKSHATRAS: readonly string[] = ['Ashwini','Bharani','Krittika','Rohini','Mrigashirsha','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
export const NAKSHATRAS_TAMIL: readonly string[] = ['Ashwini','Bharani','Karthigai','Rohini','Mrigashirisham','Thiruvathirai','Punarpoosam','Poosam','Ayilyam','Magam','Pooram','Uthiram','Hastham','Chithirai','Swathi','Vishakam','Anusham','Kettai','Moolam','Pooradam','Uthiradam','Thiruvonam','Avittam','Sadayam','Poorattathi','Uthirattathi','Revathi'];
export const RASHIS: readonly string[] = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'];
export const TAMIL_MONTHS: readonly string[] = ['Chithirai','Vaikasi','Aani','Aadi','Avani','Purattasi','Aippasi','Karthigai','Margazhi','Thai','Maasi','Panguni'];
export const LUNAR_MONTHS: readonly string[] = ['Chaitra','Vaisakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashwina','Kartika','Margashirsha','Pausha','Magha','Phalguna'];
export const WEEKDAYS: readonly string[] = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
export const YOGAS: readonly string[] = ['Vishkambha','Priti','Ayushman','Saubhagya','Shobhana','Atiganda','Sukarma','Dhriti','Shula','Ganda','Vriddhi','Dhruva','Vyaghata','Harshana','Vajra','Siddhi','Vyatipata','Variyana','Parigha','Shiva','Siddha','Sadhya','Shubha','Shukla','Brahma','Indra','Vaidhriti'];
const MOVABLE_KARANAS: readonly string[] = ['Bava','Balava','Kaulava','Taitila','Gara','Vanija','Vishti'];
/** Samvatsara names; index 0 (Prabhava) began in April 1987. */
export const SAMVATSARAS: readonly string[] = ['Prabhava','Vibhava','Shukla','Pramoduta','Prajotpatti','Angirasa','Shrimukha','Bhava','Yuva','Dhatu','Ishvara','Bahudhanya','Pramathi','Vikrama','Vishu','Chitrabhanu','Svabhanu','Tarana','Parthiva','Vyaya','Sarvajit','Sarvadhari','Virodhi','Vikriti','Khara','Nandana','Vijaya','Jaya','Manmatha','Durmukhi','Hevilambi','Vilambi','Vikari','Sharvari','Plava','Shubhakrit','Shobhakrit','Krodhi','Vishvavasu','Parabhava','Plavanga','Kilaka','Saumya','Sadharana','Virodhikrit','Paritapi','Pramadicha','Ananda','Rakshasa','Nala','Pingala','Kalayukti','Siddharthi','Raudri','Durmati','Dundubhi','Rudhirodgari','Raktakshi','Krodhana','Akshaya'];

/**
 * Human label for a tithi.
 * @param index Tithi number, 1 to 30.
 * @returns e.g. "Sukla Panchami", "Purnima" or "Amavasya".
 */
export function tithiName(index: number): string {
  if (index === 15) return 'Purnima';
  if (index === 30) return 'Amavasya';
  return `${index < 15 ? 'Sukla' : 'Krishna'} ${TITHIS[(index - 1) % 15]}`;
}

/**
 * Name of a karana (half tithi).
 * @param index Karana number, 1 to 60.
 */
export function karanaName(index: number): string {
  if (index === 1) return 'Kimstughna';
  if (index >= 58) return ['Shakuni', 'Chatushpada', 'Naga'][index - 58] as string;
  return MOVABLE_KARANAS[(index - 2) % 7] as string;
}
