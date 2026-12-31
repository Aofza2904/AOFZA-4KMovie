
import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import Billboard from './components/Billboard';
import MovieRow from './components/MovieRow';
const MovieDetailModal = lazy(() => import('./components/MovieDetailModal'));
const VideoPlayer = lazy(() => import('./components/VideoPlayer'));
const SettingsModal = lazy(() => import('./components/SettingsModal'));
import { CURATED_MOVIES, CATEGORIES } from './data/movies';
import { fetchFullNetflixCatalog, fetchReferenceCatalog } from './services/tmdb';
import {
  DEFAULT_JELLYFIN_CONFIG,
  SAMPLE_PERSONAL_LIBRARY,
  fetchJellyfinLibrary
} from './services/jellyfin';
import { Play, Plus, Check, HardDrive } from 'lucide-react';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModalMovie, setSelectedModalMovie] = useState(null);
  const [activePlayingMovie, setActivePlayingMovie] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [myList, setMyList] = useState(() => {
    try {
      const saved = localStorage.getItem('netflix_my_list');
      return saved ? JSON.parse(saved) : [CURATED_MOVIES[0], CURATED_MOVIES[1]];
    } catch {
      return [CURATED_MOVIES[0]];
    }
  });

  const [likedMovies, setLikedMovies] = useState(() => {
    try {
      const saved = localStorage.getItem('netflix_liked');
      return saved ? JSON.parse(saved) : ['stranger-realms', 'cyber-neon-2099'];
    } catch {
      return [];
    }
  });

  const [tmdbApiKey, setTmdbApiKey] = useState(() => {
    return localStorage.getItem('netflix_tmdb_key') || '';
  });

  const [jellyfinConfig, setJellyfinConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('netflix_jellyfin_config');
      return saved ? JSON.parse(saved) : DEFAULT_JELLYFIN_CONFIG;
    } catch {
      return DEFAULT_JELLYFIN_CONFIG;
    }
  });

  const [moviesList, setMoviesList] = useState(CURATED_MOVIES);
  const [personalLibrary, setPersonalLibrary] = useState(SAMPLE_PERSONAL_LIBRARY);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  useEffect(() => {
    localStorage.setItem('netflix_my_list', JSON.stringify(myList));
  }, [myList]);

  useEffect(() => {
    localStorage.setItem('netflix_liked', JSON.stringify(likedMovies));
  }, [likedMovies]);

  useEffect(() => {
    localStorage.setItem('netflix_jellyfin_config', JSON.stringify(jellyfinConfig));
  }, [jellyfinConfig]);

  useEffect(() => {
    if (!tmdbApiKey) {
      setMoviesList(CURATED_MOVIES);
      return;
    }

    async function loadTmdbNetflix() {
      setIsLoadingCatalog(true);
      try {
        const [catalog, referenceCatalog] = await Promise.all([
          fetchFullNetflixCatalog(tmdbApiKey),
          fetchReferenceCatalog(tmdbApiKey)
        ]);
        const combined = [
          ...(catalog?.all || []),
          ...referenceCatalog,
          ...CURATED_MOVIES
        ];
        const unique = combined.filter((movie, index, all) =>
          all.findIndex(item => item.id === movie.id) === index
        );
        if (unique.length > 0) setMoviesList(unique);
      } catch (err) {
        console.warn('ไม่สามารถโหลดรายการหนังจาก TMDB ได้:', err);
      } finally {
        setIsLoadingCatalog(false);
      }
    }
    loadTmdbNetflix();
  }, [tmdbApiKey]);

  useEffect(() => {
    if (!jellyfinConfig?.apiKey || !jellyfinConfig?.serverUrl) {
      setPersonalLibrary(SAMPLE_PERSONAL_LIBRARY);
      return;
    }

    async function loadJellyfin() {
      const items = await fetchJellyfinLibrary(jellyfinConfig.serverUrl, jellyfinConfig.apiKey);
      if (items && items.length > 0) {
        setPersonalLibrary(items);
      } else {
        setPersonalLibrary(SAMPLE_PERSONAL_LIBRARY);
      }
    }
    loadJellyfin();
  }, [jellyfinConfig]);

  const featuredMovie = useMemo(() => {
    return moviesList.find((m) => m.id === 'stranger-realms') || moviesList[0];
  }, [moviesList]);

  const handleToggleMyList = (movie) => {
    setMyList((prev) => {
      const exists = prev.some((m) => m.id === movie.id);
      if (exists) {
        return prev.filter((m) => m.id !== movie.id);
      } else {
        return [...prev, movie];
      }
    });
  };

  const handleToggleLike = (movieId) => {
    setLikedMovies((prev) => {
      if (prev.includes(movieId)) {
        return prev.filter((id) => id !== movieId);
      } else {
        return [...prev, movieId];
      }
    });
  };

  const handleSaveTmdbKey = (key) => {
    setTmdbApiKey(key);
    localStorage.setItem('netflix_tmdb_key', key);
  };

  const handleSaveJellyfinConfig = (config) => {
    setJellyfinConfig(config);
    localStorage.setItem('netflix_jellyfin_config', JSON.stringify(config));
  };

  const handleResetData = () => {
    setMyList([]);
    setLikedMovies([]);
    setTmdbApiKey('');
    setJellyfinConfig(DEFAULT_JELLYFIN_CONFIG);
    localStorage.clear();
    setMoviesList(CURATED_MOVIES);
    setPersonalLibrary(SAMPLE_PERSONAL_LIBRARY);
    alert('รีเซ็ตรายการหนังและการตั้งค่าเรียบร้อยแล้ว');
  };

  const allSearchable = useMemo(() => {
    return [...personalLibrary, ...moviesList];
  }, [personalLibrary, moviesList]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return allSearchable.filter((m) => {
      const matchTitle = m.title.toLowerCase().includes(q);
      const matchOverview = m.overview?.toLowerCase().includes(q);
      const matchGenres = m.genres?.some((g) => g.toLowerCase().includes(q));
      const matchCast = m.cast?.some((c) => c.toLowerCase().includes(q));
      return matchTitle || matchOverview || matchGenres || matchCast;
    });
  }, [searchQuery, allSearchable]);

  return (
    <div className="app-root">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        myListCount={myList.length}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="main-content">
        {searchQuery.trim() ? (
          <div className="search-results-container">
            <h2 className="search-title">
              ผลการค้นหา <span className="highlight-query">"{searchQuery}"</span> ({searchResults.length} รายการ)
            </h2>
            {searchResults.length === 0 ? (
              <div className="no-results">
                <p>ไม่พบผลลัพธ์สำหรับ "{searchQuery}"</p>
                <span>คำแนะนำ:</span>
                <ul>
                  <li>ลองใช้คำค้นหาอื่น</li>
                  <li>ค้นหาชื่อหนัง ซีรีส์ หรือลองค้นหาจากหมวดหมู่</li>
                  <li>ตรวจสอบการสะกดคำ หรือทดลองค้นหาประเภทหนัง</li>
                </ul>
              </div>
            ) : (
              <div className="search-grid">
                {searchResults.map((movie) => {
                  const inList = myList.some((m) => m.id === movie.id);
                  return (
                    <div
                      key={movie.id}
                      className="search-card"
                      onClick={() => setSelectedModalMovie(movie)}
                    >
                      <img
                        src={movie.backdrop || movie.poster}
                        alt={movie.title}
                        className="search-thumbnail"
                      />
                      <div className="search-card-hover">
                        <div className="search-card-actions">
                          <button
                            className="action-btn play-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActivePlayingMovie(movie);
                            }}
                            title="เล่นหนัง"
                          >
                            <Play size={16} fill="currentColor" />
                          </button>
                          <button
                            className={`action-btn ${inList ? 'active' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMyList(movie);
                            }}
                            title={inList ? 'นำออกจากรายการของฉัน' : 'เพิ่มในรายการของฉัน'}
                          >
                            {inList ? <Check size={16} /> : <Plus size={16} />}
                          </button>
                        </div>
                        <h4 className="search-card-title">{movie.title}</h4>
                        <div className="search-card-meta">
                          <span className="match-tag">ตรงกับที่ค้นหา {movie.match}%</span>
                          <span className="rating-tag">{movie.rating}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'my-list' ? (
          <div className="my-list-container">
            <h1 className="tab-page-title">รายการของฉัน</h1>
            {myList.length === 0 ? (
              <div className="empty-list-message">
                <h3>คุณยังไม่มีหนังในรายการของฉัน</h3>
                <p>เลือกหนังจากหน้าแรก แล้วกดปุ่ม '+' เพื่อเพิ่มหนังลงในรายการ</p>
              </div>
            ) : (
              <div className="my-list-grid">
                {myList.map((movie) => (
                  <div
                    key={movie.id}
                    className="my-list-card"
                    onClick={() => setSelectedModalMovie(movie)}
                  >
                    <img
                      src={movie.backdrop || movie.poster}
                      alt={movie.title}
                      className="my-list-thumbnail"
                    />
                    <div className="my-list-card-overlay">
                      <h4>{movie.title}</h4>
                      <div className="my-list-actions">
                        <button
                          className="action-btn play-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePlayingMovie(movie);
                          }}
                          title="เล่นหนัง"
                        >
                          <Play size={16} fill="currentColor" />
                        </button>
                        <button
                          className="action-btn active"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleMyList(movie);
                          }}
                          title="นำออกจากรายการของฉัน"
                        >
                          <Check size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'jellyfin' ? (
          <div className="personal-library-container">
            <div className="library-header-banner">
              <div className="flex items-center gap-3 mb-2">
                <HardDrive size={28} className="text-red-500" />
                <h1 className="text-3xl font-bold">คลังหนังส่วนตัว</h1>
              </div>
              <p className="library-desc">
                เล่นไฟล์วิดีโอส่วนตัวและคลังหนัง Jellyfin ผ่านระบบเล่นวิดีโอโดยตรงและ HLS
              </p>
              <button
                className="btn btn-secondary mt-3 text-sm"
                onClick={() => setIsSettingsOpen(true)}
              >
                ตั้งค่าเซิร์ฟเวอร์ Jellyfin
              </button>
            </div>

            <div className="my-list-grid mt-6">
              {personalLibrary.map((movie) => (
                <div
                  key={movie.id}
                  className="my-list-card"
                  onClick={() => setSelectedModalMovie(movie)}
                >
                  <img
                    src={movie.backdrop || movie.poster}
                    alt={movie.title}
                    className="my-list-thumbnail"
                  />
                  <div className="my-list-card-overlay">
                    <span className="self-hosted-pill">คลังหนังส่วนตัว</span>
                    <h4>{movie.title}</h4>
                    <div className="my-list-actions">
                      <button
                        className="action-btn play-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePlayingMovie(movie);
                        }}
                        title="เล่นวิดีโอ"
                      >
                        <Play size={16} fill="currentColor" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'originals' ? (
          <div className="originals-page-container">
            <div className="originals-header">
              <span className="netflix-n-badge text-xl px-2 py-0.5">A</span>
              <h1 className="text-3xl font-bold">หนังและซีรีส์แนะนำ</h1>
            </div>
            <p className="text-gray-400 mb-6 text-sm">
              พบกับหนังและซีรีส์ที่คัดสรรมาให้รับชม เลือกเรื่องที่ต้องการเพื่อดูรายละเอียด
            </p>
            <div className="my-list-grid">
              {moviesList.filter((m) => m.isOriginal).map((movie) => (
                <div
                  key={movie.id}
                  className="my-list-card"
                  onClick={() => setSelectedModalMovie(movie)}
                >
                  <img
                    src={movie.backdrop || movie.poster}
                    alt={movie.title}
                    className="my-list-thumbnail"
                  />
                  <div className="my-list-card-overlay">
                    <span className="badge-n mb-1">A</span>
                    <h4>{movie.title}</h4>
                    <div className="my-list-actions">
                      <button
                        className="action-btn play-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActivePlayingMovie(movie);
                        }}
                        title="เล่นหนัง"
                      >
                        <Play size={16} fill="currentColor" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <Billboard
              movie={featuredMovie}
              onPlay={(m) => setActivePlayingMovie(m)}
              onOpenModal={(m) => setSelectedModalMovie(m)}
              isInMyList={myList.some((m) => m.id === featuredMovie?.id)}
              onToggleMyList={handleToggleMyList}
            />

            <div className="rows-container">
              {moviesList.some((movie) => movie.sourceLabel === 'รายการอ้างอิง 123-HDR') && (
                <MovieRow
                  title="รายการจาก 123-HDR · โปสเตอร์จาก TMDB"
                  movies={moviesList.filter((movie) => movie.sourceLabel === 'รายการอ้างอิง 123-HDR')}
                  onPlay={(m) => setActivePlayingMovie(m)}
                  onOpenModal={(m) => setSelectedModalMovie(m)}
                  myList={myList}
                  onToggleMyList={handleToggleMyList}
                  likedMovies={likedMovies}
                  onToggleLike={handleToggleLike}
                />
              )}

              {activeTab === 'home' && personalLibrary.length > 0 && (
                <MovieRow
                  title="คลังหนังส่วนตัว (Jellyfin)"
                  movies={personalLibrary}
                  onPlay={(m) => setActivePlayingMovie(m)}
                  onOpenModal={(m) => setSelectedModalMovie(m)}
                  myList={myList}
                  onToggleMyList={handleToggleMyList}
                  likedMovies={likedMovies}
                  onToggleLike={handleToggleLike}
                />
              )}

              {CATEGORIES.map((category) => {
                if (activeTab === 'tv' && category.id === 'movies') return null;
                if (activeTab === 'movies' && category.id === 'tvshows') return null;

                const filtered = category.filter();
                return (
                  <MovieRow
                    key={category.id}
                    title={category.title}
                    movies={filtered}
                    isTop10={category.isTop10}
                    isOriginal={category.isOriginal}
                    onPlay={(m) => setActivePlayingMovie(m)}
                    onOpenModal={(m) => setSelectedModalMovie(m)}
                    myList={myList}
                    onToggleMyList={handleToggleMyList}
                    likedMovies={likedMovies}
                    onToggleLike={handleToggleLike}
                  />
                );
              })}
            </div>
          </>
        )}
      </main>

      <footer className="netflix-footer">
        <div className="footer-links-grid">
          <div>
            <a href="#faq">คำบรรยายเสียง</a>
            <a href="#investor">ข้อมูลสำหรับนักลงทุน</a>
            <a href="#privacy">นโยบายความเป็นส่วนตัว</a>
            <a href="#contact">ติดต่อเรา</a>
          </div>
          <div>
            <a href="#help">ศูนย์ช่วยเหลือ</a>
            <a href="#jobs">ร่วมงานกับเรา</a>
            <a href="#legal">ประกาศทางกฎหมาย</a>
          </div>
          <div>
            <a href="#gift">บัตรของขวัญ</a>
            <a href="#terms">ข้อกำหนดการใช้งาน</a>
            <a href="#cookies">การตั้งค่าคุกกี้</a>
          </div>
          <div>
            <a href="#media">ข่าวสาร</a>
            <a href="#corporate">ข้อมูลบริษัท</a>
          </div>
        </div>
        <div className="service-code-btn">รหัสบริการ</div>
        <p className="copyright-text">
          © 2026 AOFZA 4K • เว็บไซต์รับชมหนังและซีรีส์
        </p>
      </footer>

      {selectedModalMovie && (
        <Suspense fallback={<div className="modal-backdrop"><div className="loading-message">กำลังโหลดรายละเอียดภาพยนตร์...</div></div>}>
        <MovieDetailModal
          movie={selectedModalMovie}
          onClose={() => setSelectedModalMovie(null)}
          onPlay={(m) => {
            setSelectedModalMovie(null);
            setActivePlayingMovie(m);
          }}
          isInMyList={myList.some((m) => m.id === selectedModalMovie.id)}
          onToggleMyList={handleToggleMyList}
          isLiked={likedMovies.includes(selectedModalMovie.id)}
          onToggleLike={handleToggleLike}
          similarMovies={moviesList.filter((m) => m.id !== selectedModalMovie.id)}
        />
        </Suspense>
      )}

      {activePlayingMovie && (
        <Suspense fallback={<div className="video-player-container"><p>กำลังเตรียมเครื่องเล่นวิดีโอ...</p></div>}>
          <VideoPlayer
            movie={activePlayingMovie}
            onClose={() => setActivePlayingMovie(null)}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        tmdbApiKey={tmdbApiKey}
        onSaveTmdbKey={handleSaveTmdbKey}
        jellyfinConfig={jellyfinConfig}
        onSaveJellyfinConfig={handleSaveJellyfinConfig}
        onResetData={handleResetData}
      />
      </Suspense>
    </div>
  );
}
