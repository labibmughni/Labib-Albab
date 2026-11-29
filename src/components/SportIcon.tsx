import React from 'react';
import {Bike, Footprints, PersonStanding} from 'lucide-react';
import type {SportType} from '../types/activity';

interface SportIconProps {
  sport: SportType;
  className?: string;
}

export const SportIcon: React.FC<SportIconProps> = ({
  sport,
  className = 'w-5 h-5',
}) => {
  switch (sport) {
    case 'running':
      return <PersonStanding className={className} aria-hidden="true" />;
    case 'walking':
      return <Footprints className={className} aria-hidden="true" />;
    case 'cycling':
      return <Bike className={className} aria-hidden="true" />;
  }
};
