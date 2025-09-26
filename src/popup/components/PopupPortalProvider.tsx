import React, { createContext, useContext, useRef, ReactNode } from 'react';

interface PopupPortalContextType {
  portalContainer: HTMLElement | null;
}

const PopupPortalContext = createContext<PopupPortalContextType>({ portalContainer: null });

export const usePopupPortal = () => useContext(PopupPortalContext);

interface PopupPortalProviderProps {
  children: ReactNode;
}

export function PopupPortalProvider({ children }: PopupPortalProviderProps) {
  const portalRef = useRef<HTMLDivElement>(null);

  return (
    <PopupPortalContext.Provider value={{ portalContainer: portalRef.current }}>
      {children}
      {/* Portal container positioned to cover the popup */}
      <div 
        ref={portalRef} 
        className="fixed inset-0 z-[100]"
        style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'none'
        }}
      />
    </PopupPortalContext.Provider>
  );
}