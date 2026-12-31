import React, { useEffect, useState } from 'react';
import {
  X,
  Key,
  HardDrive,
  ExternalLink,
  RefreshCw,
  Cpu
} from 'lucide-react';
import { testJellyfinConnection } from '../services/jellyfin';

export default function SettingsModal({
  isOpen,
  onClose,
  tmdbApiKey,
  onSaveTmdbKey,
  jellyfinConfig,
  onSaveJellyfinConfig,
  onResetData
}) {
  const [activeTab, setActiveTab] = useState('tmdb');

  // สถานะ TMDB
  const [tmdbInput, setTmdbInput] = useState(tmdbApiKey || '');
  const [tmdbStatus, setTmdbStatus] = useState('');
  const [testingTmdb, setTestingTmdb] = useState(false);

  // สถานะ Jellyfin
  const [jfUrl, setJfUrl] = useState(
    jellyfinConfig?.serverUrl || 'http://localhost:8096'
  );
  const [jfApiKey, setJfApiKey] = useState(
    jellyfinConfig?.apiKey || ''
  );
  const [jfStatus, setJfStatus] = useState('');
  const [testingJf, setTestingJf] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTmdbInput(tmdbApiKey || '');
    setTmdbStatus('');
    setJfUrl(jellyfinConfig?.serverUrl || 'http://localhost:8096');
    setJfApiKey(jellyfinConfig?.apiKey || '');
    setJfStatus('');
  }, [isOpen, tmdbApiKey, jellyfinConfig]);

  if (!isOpen) return null;

  // บันทึก TMDB API Key
  const handleSaveTmdb = async () => {
    if (!tmdbInput.trim()) {
      onSaveTmdbKey('');
      setTmdbStatus('กลับไปใช้ข้อมูลภาพยนตร์ตัวอย่างของระบบแล้ว');
      return;
    }

    setTestingTmdb(true);
    setTmdbStatus('');

    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/authentication?api_key=${tmdbInput.trim()}`
      );

      const data = await res.json();

      if (data.success) {
        onSaveTmdbKey(tmdbInput.trim());
        setTmdbStatus('เชื่อมต่อสำเร็จ! กำลังเรียกข้อมูลภาพยนตร์จาก TMDB');
      } else {
        setTmdbStatus(
          `API Key ไม่ถูกต้อง: ${data.status_message || 'ตรวจสอบไม่ผ่าน'}`
        );
      }
    } catch {
      setTmdbStatus('เชื่อมต่อ TMDB ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง');
    } finally {
      setTestingTmdb(false);
    }
  };

  // ทดสอบและบันทึก Jellyfin
  const handleTestAndSaveJellyfin = async () => {
    setTestingJf(true);
    setJfStatus('');

    const result = await testJellyfinConnection(jfUrl);

    if (result.success) {
      setJfStatus(
        `เชื่อมต่อกับ ${result.serverName || 'Jellyfin'} สำเร็จ (v${result.version || 'Server'})`
      );

      onSaveJellyfinConfig({
        serverUrl: jfUrl,
        apiKey: jfApiKey,
        enabled: true
      });
    } else {
      setJfStatus(
        `ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้: ${jfUrl} (${result.error}) บันทึกการตั้งค่าแล้ว`
      );

      onSaveJellyfinConfig({
        serverUrl: jfUrl,
        apiKey: jfApiKey,
        enabled: true
      });
    }

    setTestingJf(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="settings-modal-container"
        onClick={(e) => e.stopPropagation()}
      >

        {/* ส่วนหัว */}
        <div className="settings-header">
          <div className="flex items-center gap-2">
            <Cpu size={22} className="text-red-500" />
            <h2>ตั้งค่าระบบ AOFZA 4K</h2>
          </div>

          <button
            className="modal-close-btn"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
          >
            <X size={20} />
          </button>
        </div>

        {/* เมนูตั้งค่า */}
        <div className="settings-tabs-header">

          <button
            className={`settings-tab-btn ${activeTab === 'tmdb' ? 'active' : ''}`}
            onClick={() => setActiveTab('tmdb')}
          >
            <Key size={16} />
            <span>TMDB (ข้อมูลภาพยนตร์)</span>
          </button>

          <button
            className={`settings-tab-btn ${activeTab === 'jellyfin' ? 'active' : ''}`}
            onClick={() => setActiveTab('jellyfin')}
          >
            <HardDrive size={16} />
            <span>Jellyfin (คลังหนังส่วนตัว)</span>
          </button>

          <button
            className={`settings-tab-btn ${activeTab === 'deeplink' ? 'active' : ''}`}
            onClick={() => setActiveTab('deeplink')}
          >
            <ExternalLink size={16} />
            <span>ลิงก์ Netflix</span>
          </button>

        </div>

        <div className="settings-body">

          {/* แท็บ TMDB */}
          {activeTab === 'tmdb' && (
            <div className="settings-section">

              <label className="section-title">
                <Key size={18} />
                <span>เชื่อมต่อฐานข้อมูลภาพยนตร์ TMDB</span>
              </label>

              <p className="section-desc">
                ใส่ TMDB API Key เพื่อให้เว็บไซต์เรียกข้อมูลภาพยนตร์
                ซีรีส์ โปสเตอร์ และข้อมูลที่กำลังได้รับความนิยม
                จากฐานข้อมูล TMDB โดยอัตโนมัติ
              </p>

              <div className="settings-input-row">
                <input
                  type="password"
                  autoComplete="off"
                  aria-label="TMDB API Key"
                  placeholder="กรอก TMDB v3 API Key (ไม่บังคับ)"
                  value={tmdbInput}
                  onChange={(e) => setTmdbInput(e.target.value)}
                  className="settings-input"
                />

                <button
                  className="btn btn-primary"
                  onClick={handleSaveTmdb}
                  disabled={testingTmdb}
                >
                  {testingTmdb ? 'กำลังเชื่อมต่อ...' : 'บันทึกและโหลดข้อมูล'}
                </button>
              </div>

              {tmdbStatus && (
                <p
                  className={`status-msg ${
                    tmdbStatus.includes('สำเร็จ') ||
                    tmdbStatus.includes('บันทึก')
                      ? 'success'
                      : 'warn'
                  }`}
                >
                  {tmdbStatus}
                </p>
              )}

            </div>
          )}

          {/* แท็บ Jellyfin */}
          {activeTab === 'jellyfin' && (
            <div className="settings-section">

              <label className="section-title">
                <HardDrive size={18} />
                <span>เชื่อมต่อคลังหนังส่วนตัว Jellyfin</span>
              </label>

              <p className="section-desc">
                เชื่อมต่อเซิร์ฟเวอร์ Jellyfin ของคุณ
                เพื่อรับชมภาพยนตร์และซีรีส์จากคลังสื่อส่วนตัว
                ภายในเว็บไซต์ AOFZA 4K
              </p>

              <div className="flex flex-col gap-3">

                <input
                  type="text"
                  placeholder="ที่อยู่เซิร์ฟเวอร์ เช่น http://localhost:8096"
                  value={jfUrl}
                  onChange={(e) => setJfUrl(e.target.value)}
                  className="settings-input"
                />

                <input
                  type="password"
                  autoComplete="off"
                  aria-label="Jellyfin API Key"
                  placeholder="Jellyfin API Key (Dashboard > API Keys)"
                  value={jfApiKey}
                  onChange={(e) => setJfApiKey(e.target.value)}
                  className="settings-input"
                />

                <button
                  className="btn btn-primary w-fit"
                  onClick={handleTestAndSaveJellyfin}
                  disabled={testingJf}
                >
                  {testingJf ? 'กำลังตรวจสอบ...' : 'เชื่อมต่อ Jellyfin'}
                </button>

              </div>

              {jfStatus && (
                <p
                  className={`status-msg ${
                    jfStatus.includes('สำเร็จ') ? 'success' : 'warn'
                  }`}
                >
                  {jfStatus}
                </p>
              )}

            </div>
          )}

          {/* แท็บลิงก์ Netflix */}
          {activeTab === 'deeplink' && (
            <div className="settings-section">

              <label className="section-title">
                <ExternalLink size={18} />
                <span>การเชื่อมโยงไปยัง Netflix</span>
              </label>

              <p className="section-desc">
                เมื่อเลือกภาพยนตร์และกดปุ่ม
                <strong> "รับชมบน Netflix" </strong>
                ระบบจะเปิดหน้าค้นหาภาพยนตร์บนเว็บไซต์ Netflix
                หรือเปิดแอป Netflix หากอุปกรณ์รองรับ
              </p>

              <div className="arch-insights-list">

                <div>
                  <strong>ลิงก์สำหรับเว็บไซต์:</strong>
                  <code>
                    https://www.netflix.com/search?q=[Title]
                  </code>
                </div>

                <div className="mt-2">
                  <strong>ลิงก์สำหรับ Smart TV / มือถือ:</strong>
                  <code>
                    nflx://www.netflix.com/title/[ID]
                  </code>
                </div>

                <div className="mt-2">
                  <strong>การเล่นภายในเว็บไซต์:</strong>
                  <span>
                    เล่นวิดีโอจากแหล่งสตรีมที่ระบบกำหนด
                    หรือไฟล์จากเซิร์ฟเวอร์ส่วนตัว
                  </span>
                </div>

              </div>
            </div>
          )}

          {/* รีเซ็ตข้อมูล */}
          <div className="settings-section border-t border-gray-800 pt-4">

            <label className="section-title">
              <RefreshCw size={18} />
              <span>รีเซ็ตข้อมูลและพื้นที่จัดเก็บ</span>
            </label>

            <p className="section-desc">
              ล้างรายการหนังที่บันทึกไว้ในรายการของฉัน
              และรีเซ็ต API Key ที่บันทึกไว้ในระบบ
            </p>

            <button
              className="btn btn-secondary w-fit"
              onClick={onResetData}
            >
              ล้างรายการโปรดและข้อมูลที่บันทึกไว้
            </button>

          </div>

        </div>
      </div>
    </div>
  );
}
