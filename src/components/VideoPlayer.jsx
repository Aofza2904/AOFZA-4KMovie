import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ArrowLeft,
  Activity,
  Layers,
  Gauge
} from 'lucide-react';

export default function VideoPlayer({ movie, onClose }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // ระดับความละเอียดของวิดีโอ HLS
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1);

  const [streamStats, setStreamStats] = useState({
    bitrate: 0,
    resolution: 'อัตโนมัติ',
    bufferLength: 0
  });

  // ตั้งค่าระบบเล่นวิดีโอ
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const streamUrl = movie.hlsUrl || movie.fallbackMp4;

    // Some catalogue entries contain metadata only and have no licensed stream URL.
    // Avoid crashing the player when such an item is selected.
    if (typeof streamUrl !== 'string' || !streamUrl.trim()) {
      setIsPlaying(false);
      return undefined;
    }

    if (Hls.isSupported() && streamUrl.endsWith('.m3u8')) {
      const hls = new Hls({
        capLevelToPlayerSize: true,
        autoStartLoad: true
      });

      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setLevels(data.levels || []);
        video.play().catch(() => setIsPlaying(false));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
        const lvl = hls.levels[data.level];

        if (lvl) {
          setStreamStats((prev) => ({
            ...prev,
            bitrate: Math.round(lvl.bitrate / 1000),
            resolution: `${lvl.width}x${lvl.height}`
          }));
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          console.warn('เกิดข้อผิดพลาดในการเล่น HLS กำลังเปลี่ยนไปใช้ MP4:', data);

          if (movie.fallbackMp4) {
            video.src = movie.fallbackMp4;
            video.play().catch(() => {});
          }
        }
      });
    } else {
      // รองรับ MP4 และ HLS ผ่าน Safari
      video.src = movie.fallbackMp4 || streamUrl;
      video.play().catch(() => setIsPlaying(false));
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [movie]);

  // ควบคุมเครื่องเล่นด้วยคีย์บอร์ด
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT') return;

      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        skipTime(-10);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        skipTime(10);
      } else if (e.key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'Escape') {
        if (!document.fullscreenElement) {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isFullscreen]);

  // ซ่อนแถบควบคุมเมื่อไม่มีการใช้งาน
  const handleMouseMove = () => {
    setShowControls(true);

    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }

    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
        setShowSpeedMenu(false);
        setShowQualityMenu(false);
      }
    }, 3000);
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // เลื่อนเวลาเล่น
  const skipTime = (seconds) => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(
        0,
        Math.min(
          videoRef.current.duration,
          videoRef.current.currentTime + seconds
        )
      );
    }
  };

  // อัปเดตเวลาและสถานะบัฟเฟอร์
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);

      if (videoRef.current.buffered.length > 0) {
        const bufferedEnd = videoRef.current.buffered.end(
          videoRef.current.buffered.length - 1
        );

        setBuffered(bufferedEnd);

        setStreamStats((prev) => ({
          ...prev,
          bufferLength: Math.max(
            0,
            Math.round(bufferedEnd - videoRef.current.currentTime)
          )
        }));
      }
    }
  };

  // เลือกตำแหน่งเวลา
  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;

    if (videoRef.current && duration > 0) {
      videoRef.current.currentTime = pos * duration;
    }
  };

  // ปรับระดับเสียง
  const handleVolumeChange = (e) => {
    const newVol = parseFloat(e.target.value);

    setVolume(newVol);

    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = newVol === 0;
      setIsMuted(newVol === 0);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const willMute = !isMuted;

      videoRef.current.muted = willMute;
      setIsMuted(willMute);

      if (!willMute && volume === 0) {
        setVolume(0.5);
        videoRef.current.volume = 0.5;
      }
    }
  };

  // ปรับความเร็วการเล่น
  const setSpeed = (speed) => {
    setPlaybackSpeed(speed);

    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }

    setShowSpeedMenu(false);
  };

  // เปลี่ยนความละเอียด
  const setQuality = (lvlIndex) => {
    setCurrentLevel(lvlIndex);

    if (hlsRef.current) {
      hlsRef.current.currentLevel = lvlIndex;
    }

    setShowQualityMenu(false);
  };

  // เปิดและปิดโหมดเต็มหน้าจอ
  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // แปลงเวลาเป็นรูปแบบ ชั่วโมง:นาที:วินาที
  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '00:00';

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }

    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const timeRemaining = duration - currentTime;

  return (
    <div
      ref={containerRef}
      className={`video-player-container ${showControls ? 'show-controls' : 'hide-controls'}`}
      onMouseMove={handleMouseMove}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        className="video-element"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
        playsInline
      />

      {/* แถบด้านบน */}
      <div
        className="player-top-bar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="player-back-btn"
          onClick={onClose}
          title="กลับไปหน้าหลัก"
        >
          <ArrowLeft size={28} />
        </button>

        <div className="player-title-info">
          <h3 className="player-movie-title">{movie.title}</h3>

          {movie.type === 'tv' && (
            <span className="player-episode-sub">
              ซีซัน 1 : ตอนที่ 1 บทแรก
            </span>
          )}
        </div>

        <button
          className={`player-stats-btn ${showStats ? 'active' : ''}`}
          onClick={() => setShowStats(!showStats)}
          title="ข้อมูลการสตรีม"
        >
          <Activity size={20} />
        </button>
      </div>

      {/* หน้าต่างแสดงข้อมูลการสตรีม */}
      {showStats && (
        <div
          className="player-stats-overlay"
          onClick={(e) => e.stopPropagation()}
        >
          <h4>ข้อมูลการสตรีมวิดีโอ</h4>

          <div className="stat-row">
            <span>รูปแบบการเล่น:</span>
            <strong>
              {movie.hlsUrl ? 'HLS (RFC 8216)' : 'Progressive MP4'}
            </strong>
          </div>

          <div className="stat-row">
            <span>ความละเอียดปัจจุบัน:</span>
            <strong>{streamStats.resolution}</strong>
          </div>

          <div className="stat-row">
            <span>อัตราบิต:</span>
            <strong>
              {streamStats.bitrate
                ? `${streamStats.bitrate} kbps`
                : 'ปรับเปลี่ยนอัตโนมัติ'}
            </strong>
          </div>

          <div className="stat-row">
            <span>วิดีโอที่โหลดล่วงหน้า:</span>
            <strong>{streamStats.bufferLength} วินาที</strong>
          </div>

          <div className="stat-row">
            <span>โหมดความละเอียด:</span>
            <strong>
              {currentLevel === -1
                ? 'อัตโนมัติ'
                : 'กำหนดด้วยตนเอง'}
            </strong>
          </div>
        </div>
      )}

      {/* ปุ่มเล่นเมื่อหยุดวิดีโอ */}
      {!isPlaying && (
        <div className="center-play-badge">
          <Play size={48} fill="white" />
        </div>
      )}

      {/* แถบควบคุมด้านล่าง */}
      <div
        className="player-bottom-controls"
        onClick={(e) => e.stopPropagation()}
      >

        {/* แถบความคืบหน้าของวิดีโอ */}
        <div className="progress-container" onClick={handleSeek}>
          <div
            className="progress-buffered"
            style={{
              width: `${duration ? (buffered / duration) * 100 : 0}%`
            }}
          />

          <div
            className="progress-played"
            style={{
              width: `${duration ? (currentTime / duration) * 100 : 0}%`
            }}
          >
            <div className="scrubber-thumb" />
          </div>
        </div>

        {/* แถวปุ่มควบคุม */}
        <div className="controls-row">

          <div className="left-controls">

            {/* เล่นและหยุด */}
            <button
              className="ctrl-btn"
              onClick={togglePlay}
              title={isPlaying ? 'หยุดชั่วคราว' : 'เล่นต่อ'}
            >
              {isPlaying
                ? <Pause size={26} fill="white" />
                : <Play size={26} fill="white" />}
            </button>

            {/* ย้อนหลัง 10 วินาที */}
            <button
              className="ctrl-btn"
              onClick={() => skipTime(-10)}
              title="ย้อนกลับ 10 วินาที"
            >
              <RotateCcw size={24} />
              <span className="skip-badge">10</span>
            </button>

            {/* เดินหน้า 10 วินาที */}
            <button
              className="ctrl-btn"
              onClick={() => skipTime(10)}
              title="ข้ามไปข้างหน้า 10 วินาที"
            >
              <RotateCw size={24} />
              <span className="skip-badge">10</span>
            </button>

            {/* ปรับเสียง */}
            <div className="volume-control-group">
              <button
                className="ctrl-btn"
                onClick={toggleMute}
                title={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
              >
                {isMuted || volume === 0
                  ? <VolumeX size={24} />
                  : <Volume2 size={24} />}
              </button>

              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="volume-slider"
                aria-label="ระดับเสียง"
              />
            </div>

            {/* แสดงเวลา */}
            <div className="time-display">
              <span>{formatTime(currentTime)}</span>
              <span className="time-divider">/</span>
              <span>{formatTime(duration)}</span>
              <span className="time-remaining">
                (เหลือ {formatTime(timeRemaining)})
              </span>
            </div>
          </div>

          <div className="right-controls">

            {/* เลือกความเร็ว */}
            <div className="relative">
              <button
                className="ctrl-btn text-label-btn"
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowQualityMenu(false);
                }}
                title="ปรับความเร็วการเล่น"
              >
                <Gauge size={20} />
                <span>{playbackSpeed}x</span>
              </button>

              {showSpeedMenu && (
                <div className="player-popup-menu">
                  <div className="popup-header">
                    ความเร็วในการเล่น
                  </div>

                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      className={`popup-item ${playbackSpeed === s ? 'selected' : ''}`}
                      onClick={() => setSpeed(s)}
                    >
                      {s}x {s === 1 ? '(ปกติ)' : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* เลือกความละเอียด */}
            {levels.length > 0 && (
              <div className="relative">
                <button
                  className="ctrl-btn text-label-btn"
                  onClick={() => {
                    setShowQualityMenu(!showQualityMenu);
                    setShowSpeedMenu(false);
                  }}
                  title="เลือกความละเอียดวิดีโอ"
                >
                  <Layers size={20} />
                  <span>
                    {currentLevel === -1
                      ? 'อัตโนมัติ'
                      : `${levels[currentLevel]?.height}p`}
                  </span>
                </button>

                {showQualityMenu && (
                  <div className="player-popup-menu">
                    <div className="popup-header">
                      เลือกความละเอียด
                    </div>

                    <button
                      className={`popup-item ${currentLevel === -1 ? 'selected' : ''}`}
                      onClick={() => setQuality(-1)}
                    >
                      อัตโนมัติ (ปรับตามความเร็วอินเทอร์เน็ต)
                    </button>

                    {levels.map((lvl, idx) => (
                      <button
                        key={idx}
                        className={`popup-item ${currentLevel === idx ? 'selected' : ''}`}
                        onClick={() => setQuality(idx)}
                      >
                        {lvl.height}p ({Math.round(lvl.bitrate / 1000)} kbps)
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* เต็มหน้าจอ */}
            <button
              className="ctrl-btn"
              onClick={toggleFullscreen}
              title="เต็มหน้าจอ (กด F)"
            >
              {isFullscreen
                ? <Minimize size={24} />
                : <Maximize size={24} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
