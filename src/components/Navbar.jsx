
import React, { useState, useEffect } from 'react';
import { Search, Bell, Settings, X, ChevronDown } from 'lucide-react';

export default function Navbar({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  myListCount,
  onOpenSettings
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'home', label: 'หน้าแรก' },
    { id: 'originals', label: 'หนังแนะนำ' },
    { id: 'tv', label: 'ซีรีส์' },
    { id: 'movies', label: 'ภาพยนตร์' },
    { id: 'jellyfin', label: 'คลังหนังส่วนตัว' },
    { id: 'my-list', label: `รายการของฉัน ${myListCount > 0 ? `(${myListCount})` : ''}` }
  ];

  return (
    <nav className={`navbar ${isScrolled ? 'navbar-scrolled' : ''}`}>
      <div className="navbar-left">
        <div className="netflix-logo" onClick={() => onSelectTab('home')}>
          AOFZA 4K
        </div>

        <ul className="nav-links">
          {navItems.map((item) => (
            <li
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="navbar-right">
        <div className={`search-container ${showSearch || searchQuery ? 'open' : ''}`}>
          <Search
            className="nav-icon search-trigger"
            size={20}
            onClick={() => setShowSearch(!showSearch)}
          />

          <input
            type="text"
            placeholder="ค้นหาชื่อหนัง นักแสดง หรือหมวดหมู่..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="search-input"
          />

          {searchQuery && (
            <X
              className="search-clear-icon"
              size={16}
              onClick={() => onSearchChange('')}
            />
          )}
        </div>

        <div className="relative">
          <button
            className="icon-button"
            onClick={() => setShowNotifications(!showNotifications)}
            title="การแจ้งเตือน"
          >
            <Bell size={20} className="nav-icon" />
            <span className="notification-badge">3</span>
          </button>

          {showNotifications && (
            <div className="dropdown-menu notifications-menu">
              <div className="dropdown-header">ข่าวสารและหนังใหม่</div>

              <div className="notification-item">
                <span className="dot"></span>
                <div>
                  <p className="notif-title">หนังใหม่เข้าชม: Neon Odyssey 2099</p>
                  <p className="notif-time">2 ชั่วโมงที่แล้ว</p>
                </div>
              </div>

              <div className="notification-item">
                <span className="dot"></span>
                <div>
                  <p className="notif-title">Stranger Realms ซีซัน 4 พร้อมรับชมแล้ว</p>
                  <p className="notif-time">เมื่อวานนี้</p>
                </div>
              </div>

              <div className="notification-item">
                <span className="dot"></span>
                <div>
                  <p className="notif-title">อัปเดตหนังยอดนิยม 10 อันดับ</p>
                  <p className="notif-time">3 วันที่แล้ว</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <div
            className="profile-container"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png"
              alt="โปรไฟล์"
              className="profile-avatar"
            />

            <ChevronDown
              size={14}
              className={`profile-chevron ${showProfileMenu ? 'rotated' : ''}`}
            />
          </div>

          {showProfileMenu && (
            <div className="dropdown-menu profile-menu">
              <div className="profile-header">
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png"
                  alt="โปรไฟล์"
                  className="profile-avatar-small"
                />

                <span className="profile-name">ผู้ใช้งาน AOFZA</span>
              </div>

              <hr className="menu-divider" />

              <button
                className="menu-action"
                onClick={() => {
                  setShowProfileMenu(false);
                  onOpenSettings();
                }}
              >
                <Settings size={16} />
                <span>ตั้งค่าระบบและ API</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
