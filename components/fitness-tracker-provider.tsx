import { createContext, ReactNode, useContext } from 'react';

import { useFitnessTracker, type FitnessSnapshot } from '@/hooks/use-fitness-tracker';

type FitnessTrackerContextValue = FitnessSnapshot;

const FitnessTrackerContext = createContext<FitnessTrackerContextValue | null>(null);

export function FitnessTrackerProvider({ children }: { children: ReactNode }) {
  const snapshot = useFitnessTracker();
  return <FitnessTrackerContext.Provider value={snapshot}>{children}</FitnessTrackerContext.Provider>;
}

export function useFitnessTrackerContext() {
  const context = useContext(FitnessTrackerContext);
  if (!context) {
    throw new Error('useFitnessTrackerContext must be used inside FitnessTrackerProvider');
  }

  return context;
}
