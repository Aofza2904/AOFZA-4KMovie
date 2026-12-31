// TMDB API service with full Netflix catalog querying & deep linking
import { CURATED_MOVIES } from '../data/movies';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const getImageUrl = (path, size = 'original') => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
};

export async function fetchFromTmdb(endpoint, apiKey) {
  if (!apiKey) return null;
  try {
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${TMDB_BASE_URL}${endpoint}${separator}api_key=${apiKey}&language=en-US`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TMDB error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Failed to fetch from TMDB, using fallback:', err);
    return null;
  }
}

export function formatTmdbItem(item, isOriginalOverride = false) {
  const isTv = !!item.first_air_date || item.media_type === 'tv';
  const title = item.title || item.name || 'Untitled';
  
  return {
    id: `tmdb-${item.id}`,
    tmdbId: item.id,
    title,
    originalTitle: item.original_title || item.original_name,
    overview: item.overview || 'No synopsis available for this title.',
    backdrop: getImageUrl(item.backdrop_path, 'original') || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1920&auto=format&fit=crop',
    poster: getImageUrl(item.poster_path, 'w500') || 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
    type: isTv ? 'tv' : 'movie',
    rating: item.adult ? 'R' : (item.vote_average > 7.5 ? 'TV-MA' : 'PG-13'),
    match: Math.min(99, Math.max(68, Math.round((item.vote_average || 7.2) * 10) + 3)),
    year: parseInt((item.release_date || item.first_air_date || '2024').substring(0, 4), 10),
    duration: isTv ? 'Series' : '2h 05m',
    quality: '4K Ultra HD',
    audio: 'Spatial Audio 5.1',
    genres: ['Netflix', isTv ? 'TV Series' : 'Blockbuster Movie'],
    cast: ['Hollywood Cast'],
    isOriginal: isOriginalOverride || (isTv && (item.vote_average > 7.5 || item.popularity > 50)),
    // Deep link to official Netflix watch page or search
    netflixDeepLink: `https://www.netflix.com/search?q=${encodeURIComponent(title)}`,
    // TMDB provides catalogue metadata and artwork, not licensed playback streams.
    hlsUrl: null,
    fallbackMp4: null
  };
}

/**
 * Fetches actual Netflix Original series and Netflix catalog movies from TMDB
 */
export async function fetchFullNetflixCatalog(apiKey) {
  if (!apiKey) return null;

  try {
    // 1. Netflix Original TV Series (Network 213 is Netflix)
    const tvPromise = fetchFromTmdb('/discover/tv?with_networks=213&sort_by=popularity.desc', apiKey);
    
    // 2. Movies streaming on Netflix (Watch Provider 8 is Netflix in US/Global)
    const moviePromise = fetchFromTmdb('/discover/movie?with_watch_providers=8&watch_region=US&sort_by=popularity.desc', apiKey);
    
    // 3. Weekly Trending Titles
    const trendingPromise = fetchFromTmdb('/trending/all/week', apiKey);

    const [tvData, movieData, trendingData] = await Promise.all([tvPromise, moviePromise, trendingPromise]);

    const netflixOriginals = (tvData?.results || []).map(item => formatTmdbItem(item, true));
    const netflixMovies = (movieData?.results || []).map(item => formatTmdbItem(item, false));
    const trending = (trendingData?.results || []).map(item => formatTmdbItem(item, false));

    return {
      netflixOriginals,
      netflixMovies,
      trending,
      all: [...netflixOriginals, ...netflixMovies, ...trending]
    };
  } catch (err) {
    console.error('Error fetching Netflix catalog from TMDB:', err);
    return null;
  }
}


// Titles visible in the public 123-HDR homepage catalogue. Only titles are
// imported; artwork is resolved through TMDB rather than copied from that site.
export const REFERENCE_CATALOG_TITLES = [
  'My Secret Boyfriends', 'Buy My Boss', 'Shinji: Double Shuffle',
  'Love on a Leash', 'The Kingmakers', 'Liao Zhai', 'Us in Wonderland',
  'TINGYIN', "Park Hanhoo's Manager", 'One of a Kind Romance', 'Oh My Guard',
  'Signal 2', 'Love on the Menu', 'Sacred Jewel', 'Gift', 'On Your Ground',
  'Good Partner 2', 'Family Matters Season 2', 'Tantara', 'Wintertime',
  'Become A Phoenix', 'Their Convicted Crime', 'What the Heart Wants',
  'Golden Tide', 'Gravity of Her', 'Purple Dahlia',
  "Harry Potter and the Philosopher's Stone", 'Wonder Man',
  'The Gilded Age Season 4', 'Grifters', 'The Riot',
  'Percy Jackson and the Olympians 3', 'Percy Jackson and the Olympians 2',
  'Trinity', 'The Lord of the Rings: The Rings of Power 3', 'Mobland Season 2',
  'War', 'The Body', 'Extraordinary Attorney Minami', "It's Just Business",
  'kiDnap GAME', 'Quiztopia', "Strange: Junji Ito's Tales of the Macabre",
  'Merry Berry Love', 'Shadows of the Ten Ninja',
  'Did Someone Happen to Mention Me', 'Your Sky Hare No Chi Koi',
  'Plastic Beauty', 'S&X', 'The Rope Curse 4: Kuntilanak', 'Ebenezer',
  'The Furious', 'Chelot', 'Wicker', 'Breeder', 'Omega',
  'Mission Cross 2', 'What If...? Season 3', 'The Cat in the Hat',
  'Detective Conan: The Crimson Closing Day', 'Hexed',
  'Battle Through the Heavens: The Battle of Two Emperors',
  'Detective Conan the Movie 29', 'Steps', 'Nobody',
  'The Cat in the Hat', 'Your Mother Your Mother Your Mother', 'Out of the Past',
  'Pati Patni Aur Woh Do', 'Ip Man Kung Fu Legend', 'Sword & Silence',
  'What a Boss Wants', 'Nine to Six', 'Live in This Moment',
  'Destiny in My Hands', 'The Enchanting Night', 'Blazing Him',
  "Yunchu's Vengeance", 'The Story Untold', 'VISIONQUEST',
  'Black Doves Season 2', 'The Substitute', 'God Skin', 'Revenge',
  'The Further Mis-Adventures of Cliff Booth', 'Dune 3', 'Dirty Confexxions',
  'Toy Story 5', 'Lego Star Wars The Mandalorian', 'All Wishes Come True!',
  'Avatar Aang: The Last Airbender', 'Mobile Suit Gundam Hathaway',
  'LEGO Disney Princess Magical Mayhem', 'PAW Patrol The Dino Movie',
  'Minions & Monsters', 'Avengers Doomsday', 'Blue', 'The Good Lawyer',
  'Dead Howling', 'The Mongoose', 'Mandaadi', 'Udta Teer', 'The Influencer',
  'Hungry', 'Perumahan Laddalan', 'Chor Nikal Ke Bhaga 2', 'Kung Fu',
  'Deadful Melody', 'Hershey', 'Demon Slayer: Kimetsu no Yaiba Infinity Castle',
  '100 Meters', 'Jujutsu Kaisen Execution', 'Chainsaw Man The Movie Reze Arc',
  'The First Snow of Fraggle Rock', 'Memoir of a Snail', 'In Your Dreams',
  'The Bad Guys', 'Midnight Incense', 'Kamen Rider Zeztz Final Stage',
  'March of the Jaguars', "A Father's Miracle", 'Yours, Mine & Ours',
  'The Mosquito Bowl', 'Way of the Warrior Kid', 'Chiara Ferragni: Front Facing',
  'Rob Lowe: The Outsider', 'The Legend of the Condor Heroes: The Dragon Tamer',
  'One Last Order', 'Another Disaster Holiday',
  'The Only Living Pickpocket in New York', 'The Grim Lover',
  'My Boss I Love You', 'Oxytoxin', 'I Will Always Save You',
  'Under Her Rules', 'Scarlet Heart Ullavee', 'The Chemistry',
  'LUST', 'The Crow Club', 'Lovers & Gangsters', 'The Perfect Lie',
  'Love Me to Hurt Me', 'The Hidden Shadows', 'Love on Hire',
  'Rough Ride with My F1 Rival', "The Mermaid's Tear",
  'Blackthorn Heir Unleashed', 'Dating Death Asylum to Horror High',
  "The Phantom's Reckoning", 'Big Mistake',
  'The Cripple Mechanic Is the Shadow Sovereign',
  'The Mafia Boss and His Hacker Bride', 'Rejected Sorcerer Yet a God',
  'F-Rank Tamer S-Rank Monster',
  'The Hollow Hamlet', 'Emily in Paris Season 6',
  'The Best Pares on the Face of the Earth', 'The Champs',
  'Prahaar: The Untold Story of Ujjwal Nikam', 'Sense and Sensibility',
  'Last Meal', 'The Odyssey', "How to Rob a Bank", 'Phenomena', 'Yoroi',
  'Justice League: Crisis on Infinite Earths Part Two', 'Dragonkeeper',
  'Piece by Piece', 'The Day the Earth Blew Up: A Looney Tunes Movie',
  'The Rose of Versailles', "My Hero Academia: You're Next",
  'Solo Leveling Season 2', 'Mufasa: The Lion King',
  'Attack on Titan: The Last Attack', 'Moana 2', 'Moana',
  'The Bad Guys 2', 'Elio', 'Me & Roboco: The Movie',
  'Lego Disney Princess: Villains Unite', 'Ne Zha', 'Ne Zha 2',
  'Soul Land: Sword Master', 'Pui Pui Molcar the Movie: Molmax',
  'Lulu Is a Rhinoceros', 'Out of the Nest', 'Craig Before the Creek',
  'Mononoke the Movie: The Phantom in the Rain', 'Spellbound',
  'Look Back', 'Scooby-Doo! and Krypto, Too!',
  'The Bad Guys: Haunted Heist', 'Detective Conan: The Million-Dollar Pentagram',
  'Permafrost', 'Violent Night 2', 'The Kings Warden',
  'Vakeel Saab', 'Curse of the Sin Eater', 'Drawn Together',
  'Klara and the Sun', 'V', 'One Dollar Buys the World'
];

export async function fetchReferenceCatalog(apiKey) {
  if (!apiKey) return [];
  const titles = REFERENCE_CATALOG_TITLES;
  const results = [];
  let cursor = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (cursor < titles.length) {
      const title = titles[cursor++];
      const data = await fetchFromTmdb(`/search/multi?query=${encodeURIComponent(title)}&include_adult=false`, apiKey);
      const candidates = (data?.results || []).filter(item =>
        (item.media_type === 'movie' || item.media_type === 'tv') && item.poster_path
      );
      if (candidates.length) {
        const normalized = value => (value || '').toLowerCase().replace(/[^a-z0-9ก-๙]/g, '');
        const exact = candidates.find(item =>
          normalized(item.title || item.name) === normalized(title)
        );
        const picked = exact || candidates[0];
        results.push({
          ...formatTmdbItem(picked),
          id: `123hdr-tmdb-${picked.id}`,
          sourceLabel: 'รายการอ้างอิง 123-HDR',
          hlsUrl: null,
          fallbackMp4: null
        });
      }
    }
  });
  await Promise.all(workers);
  return results;
}
