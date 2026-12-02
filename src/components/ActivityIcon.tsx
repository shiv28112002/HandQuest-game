import React from 'react';
import { MiniGameId } from '../types/handquest';

interface ActivityIconProps {
  activityId: MiniGameId;
  className?: string;
}

export const ActivityIcon: React.FC<ActivityIconProps> = ({
  activityId,
  className = 'w-5 h-5',
}) => {
  switch (activityId) {
    case 'magic_flower':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 13V8" stroke="#1E2922" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 13V8" stroke="#34A853" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="12" cy="5.4" r="2.2" fill="#FF7EA5" stroke="#1E2922" strokeWidth="1.1" />
          <circle cx="9.2" cy="7.2" r="2" fill="#FF5D8F" stroke="#1E2922" strokeWidth="1.1" />
          <circle cx="14.8" cy="7.2" r="2" fill="#FF5D8F" stroke="#1E2922" strokeWidth="1.1" />
          <circle cx="12" cy="7.2" r="1.5" fill="#FDE047" stroke="#1E2922" strokeWidth="1" />
          <path d="M7.5 13.5H16.5L15.2 20H8.8L7.5 13.5Z" fill="#EA6A3B" stroke="#1E2922" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="6.5" y="12" width="11" height="2.4" rx="1.1" fill="#F9845B" stroke="#1E2922" strokeWidth="1.1" />
        </svg>
      );
    case 'collect_stars':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12 3L14.6 8.3L20.4 9.1L16.2 13.2L17.2 19L12 16.2L6.8 19L7.8 13.2L3.6 9.1L9.4 8.3L12 3Z"
            fill="#FACC15"
            stroke="#1E2922"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="10.2" cy="9.5" r="1" fill="#FEF08A" />
        </svg>
      );
    case 'fruit_collector':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 6.5C12 4.8 13 3.5 14.2 3" stroke="#1E2922" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="15" cy="5.5" rx="2.4" ry="1.3" transform="rotate(-25 15 5.5)" fill="#34D399" stroke="#1E2922" strokeWidth="1" />
          <path
            d="M12 7.5C9.5 6.8 6.5 8.2 6.5 12.2C6.5 16.5 9.2 20 11.4 20C11.9 20 12.1 19.6 12.5 19.6C12.9 19.6 13.1 20 13.6 20C15.8 20 17.5 16.5 17.5 12.2C17.5 8.2 14.5 6.8 12 7.5Z"
            fill="#EF4444"
            stroke="#1E2922"
            strokeWidth="1.2"
          />
          <circle cx="9.6" cy="11" r="1.3" fill="#FEF08A" fillOpacity="0.85" />
        </svg>
      );
    case 'seed_plantation':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="12" cy="17.5" rx="7" ry="2.6" stroke="#FACC15" strokeWidth="1.8" fill="#5C3A21" />
          <path
            d="M12 4.5C12 4.5 8.3 9.2 8.3 12C8.3 14.1 10 15.6 12 15.6C14 15.6 15.7 14.1 15.7 12C15.7 9.2 12 4.5 12 4.5Z"
            fill="#FBBF24"
            stroke="#1E2922"
            strokeWidth="1.3"
          />
        </svg>
      );
    case 'water_garden':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M8 10C6 10 5 11.5 5 13C5 14.5 6 16 8 16" stroke="#1E2922" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="10" width="8.5" height="7" rx="2" fill="#38BDF8" stroke="#1E2922" strokeWidth="1.3" />
          <path d="M16.5 14.5L20.5 10.5" stroke="#0284C7" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20.5" cy="14.5" r="1.2" fill="#38BDF8" stroke="#1E2922" strokeWidth="0.8" />
          <circle cx="21" cy="18" r="1.2" fill="#38BDF8" stroke="#1E2922" strokeWidth="0.8" />
        </svg>
      );
    case 'musical_fingers':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4.5" width="16" height="2.6" rx="1.2" fill="#D97706" stroke="#1E2922" strokeWidth="1.1" />
          <rect x="6.5" y="8" width="2.8" height="11" rx="1.2" fill="#FB7185" stroke="#1E2922" strokeWidth="1" />
          <rect x="10.6" y="8" width="2.8" height="9.2" rx="1.2" fill="#FACC15" stroke="#1E2922" strokeWidth="1" />
          <rect x="14.7" y="8" width="2.8" height="7.5" rx="1.2" fill="#38BDF8" stroke="#1E2922" strokeWidth="1" />
        </svg>
      );
    case 'turn_garden_tap':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 10H14C15.5 10 16.5 11 16.5 12.5V14.5" stroke="#1E2922" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M5 10H14C15.5 10 16.5 11 16.5 12.5V14.5" stroke="#C79A3B" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M10.5 10V6.5M7 6.5H14" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16.5" cy="17.5" r="1.6" fill="#38BDF8" stroke="#1E2922" strokeWidth="0.9" />
          <circle cx="16.5" cy="20.6" r="1.2" fill="#7DD3FC" stroke="#1E2922" strokeWidth="0.8" />
        </svg>
      );
    case 'unlock_garden_door':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="8" cy="11" r="3.4" fill="#FBBF24" stroke="#1E2922" strokeWidth="1.3" />
          <circle cx="8" cy="11" r="1.2" fill="#FAF7F0" />
          <path d="M11.4 11H20V14M16.8 11V13.6" stroke="#1E2922" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11.4 11H20V14M16.8 11V13.6" stroke="#FBBF24" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'rake_garden_path':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M5 5L14 14" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M11.5 16.5L16.5 11.5M14 14L19 19M12.5 15.5L16.5 19.5M15.5 12.5L19.5 16.5" stroke="#C79A3B" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="18" cy="19" rx="2.2" ry="1.3" transform="rotate(-25 18 19)" fill="#D97706" stroke="#1E2922" strokeWidth="0.9" />
        </svg>
      );
    case 'windmill_garden':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9.5 20L11 10.5H13L14.5 20H9.5Z" fill="#B45309" stroke="#1E2922" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M12 10L6 4.5M12 10L17.5 4M12 10L17.5 15.5M12 10L6.5 15.5" stroke="#1E2922" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 10L6 4.5M12 10L17.5 4M12 10L17.5 15.5M12 10L6.5 15.5" stroke="#FDE68A" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="12" cy="10" r="2.2" fill="#D97706" stroke="#1E2922" strokeWidth="1.2" />
          <path d="M16.5 18.5C18.5 18.5 20 19.3 20 20H15C15 19.3 15.5 18.5 16.5 18.5Z" fill="#38BDF8" stroke="#1E2922" strokeWidth="1" />
        </svg>
      );
    case 'catch_fireflies':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="10" cy="10" rx="5.5" ry="4.5" fill="#E0F2FE" fillOpacity="0.45" stroke="#1E2922" strokeWidth="1.4" />
          <path d="M14 13.5L20 20" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="10" cy="10" r="2.4" fill="#FDE047" stroke="#1E2922" strokeWidth="1" />
          <circle cx="16.5" cy="6.5" r="1.3" fill="#FEF08A" />
        </svg>
      );
    case 'dragon_egg_rescue':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3.5C9.3 3.5 7.5 7.2 7.5 10.5C7.5 13.4 9.5 15.2 12 15.2C14.5 15.2 16.5 13.4 16.5 10.5C16.5 7.2 14.7 3.5 12 3.5Z" fill="#10B981" stroke="#1E2922" strokeWidth="1.3" />
          <path d="M10 8.5L12 7L14 9L11.8 11.2" stroke="#A7F3D0" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 17.2C7.8 19.2 16.2 19.2 18 17.2" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 18.5L9.5 21H14.5L16.5 18.5" stroke="#1E2922" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
  }
};
